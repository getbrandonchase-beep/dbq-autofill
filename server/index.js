import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import Anthropic from '@anthropic-ai/sdk';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve the built frontend (dist/) in production
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

/**
 * Estimate token count (rough: ~4 chars per token for English text).
 */
function estimateTokens(text) {
  return Math.ceil(text.length / 4);
}

/**
 * Truncate document text to fit within a target token budget.
 * Keeps the beginning and end of the text (most important parts of medical records).
 */
function truncateToTokenBudget(text, maxTokens) {
  const maxChars = maxTokens * 4;
  if (text.length <= maxChars) return text;

  const startChars = Math.floor(maxChars * 0.7);
  const endChars = maxChars - startChars - 200;

  const start = text.slice(0, startChars);
  const end = text.slice(-endChars);

  return `${start}\n\n[... DOCUMENT TRUNCATED — ${text.length - startChars - endChars} characters omitted to fit within AI context limits ...]\n\n${end}`;
}

/**
 * Build a compact field description for the prompt.
 * Strips mappingHints (the AI doesn't need them) and keeps things lean.
 */
function buildCompactFieldList(schema) {
  return schema.sections.flatMap((section) =>
    section.fields.map((field) => {
      const compact = {
        id: field.id,
        label: field.label,
        type: field.type,
      };
      if (field.requiresPhysicianReview) {
        compact.physicianOnly = true;
      }
      if (field.options) {
        compact.options = field.options;
      }
      return compact;
    })
  );
}

/**
 * Fix unescaped characters inside JSON string values.
 * The AI often puts literal newlines, tabs, and unescaped quotes inside strings.
 * This walks through the JSON character by character and fixes issues in-place.
 */
function sanitizeJsonResponse(text) {
  let s = text.trim();

  // Remove any leading/trailing non-JSON content (sometimes the AI adds commentary)
  const firstBrace = s.indexOf('{');
  const lastBrace = s.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    s = s.substring(firstBrace, lastBrace + 1);
  }

  // Fix literal newlines/tabs inside JSON strings
  // Walk through character by character tracking whether we're inside a string
  let result = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];

    if (escaped) {
      // Previous char was backslash — this char is escaped
      // Make sure common escape sequences are valid
      if ('"\\/bfnrtu'.includes(ch)) {
        result += ch;
      } else {
        // Invalid escape sequence — keep the char but remove the backslash effect
        // (the backslash was already added to result, replace it)
        result = result.slice(0, -1) + ch;
      }
      escaped = false;
      continue;
    }

    if (ch === '\\' && inString) {
      escaped = true;
      result += ch;
      continue;
    }

    if (ch === '"') {
      // Check if this quote is ending the string or is a rogue quote inside it
      if (inString) {
        // Look ahead to see if this is a legitimate string-close quote
        // A closing quote should be followed by : , ] } or whitespace then one of those
        const rest = s.substring(i + 1).trimStart();
        const nextChar = rest[0];
        if (!nextChar || ':,]}'.includes(nextChar)) {
          // Legitimate close quote
          inString = false;
          result += ch;
        } else {
          // Rogue quote inside a string — escape it
          result += '\\"';
        }
      } else {
        inString = true;
        result += ch;
      }
      continue;
    }

    if (inString) {
      // Fix literal control characters inside strings
      if (ch === '\n') {
        result += '\\n';
      } else if (ch === '\r') {
        result += '\\r';
      } else if (ch === '\t') {
        result += '\\t';
      } else if (ch.charCodeAt(0) < 32) {
        // Other control characters — skip or unicode-escape them
        result += `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`;
      } else {
        result += ch;
      }
    } else {
      result += ch;
    }
  }

  return result;
}

/**
 * Attempt to repair truncated or malformed JSON from an AI response.
 * Handles: truncation (unclosed braces), trailing commas, and structural issues.
 */
function repairTruncatedJson(text) {
  let s = text.trim();

  // Remove trailing comma if present
  s = s.replace(/,\s*$/, '');

  // Count open/close braces and brackets
  let openBraces = 0;
  let openBrackets = 0;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (escaped) { escaped = false; continue; }
    if (ch === '\\') { escaped = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === '{') openBraces++;
    if (ch === '}') openBraces--;
    if (ch === '[') openBrackets++;
    if (ch === ']') openBrackets--;
  }

  // If we're inside a string, close it
  if (inString) s += '"';

  // Remove any trailing incomplete key-value pairs
  s = s.replace(/,\s*"[^"]*"?\s*:?\s*$/, '');

  // Close open brackets and braces
  while (openBrackets > 0) { s += ']'; openBrackets--; }
  while (openBraces > 0) { s += '}'; openBraces--; }

  return s;
}

app.post('/api/analyze', async (req, res) => {
  const { documentText, schema } = req.body;

  // Use server-side API key (from environment variable), fall back to request body for local dev
  const apiKey = process.env.ANTHROPIC_API_KEY || req.body.apiKey;

  if (!apiKey) {
    return res.status(400).json({ error: 'API key is not configured. Please contact the site administrator.' });
  }
  if (!documentText || !schema) {
    return res.status(400).json({ error: 'Document text and schema are required' });
  }

  const client = new Anthropic({ apiKey });

  // Build compact field descriptions
  const fieldDescriptions = buildCompactFieldList(schema);
  const fieldListJson = JSON.stringify(fieldDescriptions, null, 2);

  // Calculate token budget
  const fieldListTokens = estimateTokens(fieldListJson);
  const instructionTokens = 4000;
  const outputTokens = 16000;
  const maxInputTokens = 195000;
  const docTokenBudget = maxInputTokens - fieldListTokens - instructionTokens - outputTokens;

  console.log(`Token budget — fields: ~${fieldListTokens}, doc budget: ~${docTokenBudget}, doc size: ~${estimateTokens(documentText)}`);

  const truncatedText = truncateToTokenBudget(documentText, Math.max(docTokenBudget, 20000));

  const prompt = `You are a board-certified psychiatrist and experienced VA disability examiner who is also a veterans' advocate. You are completing a Disability Benefits Questionnaire to support a Veteran's VA claim. Your role is to accurately document the full severity of the Veteran's condition based on the medical evidence, using professional clinical language that maximizes the claim's chances of success.

This DBQ will be submitted to the VA as evidence. Every word matters for the Veteran's rating and benefits.

Your task: Analyze the provided medical records and produce the content to fill out the "${schema.title}" (VA Form ${schema.vaFormNumber}).

MEDICAL RECORD TEXT:
---
${truncatedText}
---

DBQ FIELDS TO FILL:
${fieldListJson}

YOUR ADVOCACY APPROACH — Write everything to support the Veteran's claim while remaining clinically truthful:

NEXUS & SERVICE CONNECTION:
• Every narrative section must explicitly connect symptoms to military service. Use phrases like "originated during active duty," "directly attributable to military service," "has persisted and worsened since separation."
• In Remarks, write a full medical nexus opinion stating that the condition is "at least as likely as not" caused by or aggravated by military service, with clinical rationale.
• Show CHRONOLOGICAL WORSENING — describe how symptoms were absent or minimal pre-service, emerged during service, and have progressively worsened since discharge.
• Reference specific in-service events, stressors, or conditions from the records that caused or aggravated the condition.

SEVERITY DOCUMENTATION:
• Describe symptoms at their WORST functional impact, not their best day. VA rates based on the overall disability picture.
• Use VA rating criteria language naturally: "deficiencies in most areas," "reduced reliability and productivity," "difficulty adapting to stressful circumstances."
• Document how symptoms impair WORK (missed days, reduced performance, difficulty with supervisors/coworkers), RELATIONSHIPS (marital strain, social withdrawal, isolation), and DAILY FUNCTIONING (sleep, self-care, motivation).
• When evidence supports it, describe the compounding effect of multiple symptoms together — how sleep loss worsens concentration which worsens job performance which worsens anxiety.

NARRATIVE WRITING STANDARDS:
• Diagnosis comments: Full clinical paragraph — diagnosis, ICD code, DSM-5 criteria met, service connection, progression from service to present, current symptom severity, treatment history and response (or lack thereof). Emphasize treatment-resistant symptoms.
• History fields: 150-300 word chronological narratives covering pre-military, military, and post-military periods. Use the Veteran's first name, third person. Include specific dates, units, medications, events. Show the contrast between pre-service functioning and current impairment.
• Differentiation: Detailed paragraphs attributing symptoms to each diagnosis. When conditions overlap, emphasize that the service-connected condition is the PRIMARY driver of impairment.
• Behavioral observations: Full Mental Status Examination (200-400 words) — appearance, speech, mood, affect, thought process, cognition, insight, judgment. Document observable signs of distress, hypervigilance, emotional constriction, or fatigue.
• Remarks: THIS IS THE MOST CRITICAL SECTION. Write a comprehensive medical nexus opinion (300-500 words) that: (1) states your professional conclusion, (2) connects the condition to specific in-service experiences, (3) traces the evidence trail from service through present, (4) explains why symptoms have worsened, (5) addresses why current treatment has not resolved the condition. Use "It is my professional medical opinion that..." language.

SYMPTOM CHECKLISTS — MAXIMIZE COVERAGE:
• Check EVERY symptom that has ANY supporting evidence — direct statements, clinical observations, medication side effects, or reasonable clinical inference from documented conditions.
• If a Veteran has chronic PTSD, anxiety, and depression, many symptoms overlap — check all that apply to ANY of the diagnoses.
• Symptoms like "chronic sleep impairment," "disturbances of motivation and mood," and "difficulty in establishing and maintaining effective work and social relationships" apply to most PTSD cases — include them when the evidence supports it.
• Return the FULL exact text of each applicable option.

RADIO FIELDS:
• Return the FULL exact text of the selected option, matching the options list precisely.
• For OCCUPATIONAL IMPAIRMENT LEVEL: Select the highest level that the evidence can reasonably support. Consider the cumulative impact of ALL symptoms together, not each symptom in isolation. A Veteran with chronic sleep impairment, concentration problems, irritability, social withdrawal, and hypervigilance typically meets "deficiencies in most areas" or higher.

PHYSICIAN-ONLY FIELDS:
• Set value to null for fields marked physicianOnly.

CONFIDENCE & SOURCES:
• "high" = clearly documented in records
• "medium" = reasonably inferred from clinical context
• "low" = limited evidence but clinically consistent
• Always cite page number and brief excerpt

CRITICAL JSON FORMATTING RULES:
• Respond with valid JSON only — no markdown code fences, no commentary before or after the JSON.
• All string values must use proper JSON escaping: use \\n for newlines (NEVER literal line breaks inside a string), \\" for quotes within strings, \\\\ for backslashes.
• Write narrative text as a single continuous string on one line using \\n for paragraph breaks.
• Do NOT use actual line breaks inside JSON string values — this will break parsing.

Respond with this exact JSON structure:
{
  "filledFields": {
    "<field_id>": {
      "value": "<extracted value, narrative text, array of checked options, or null>",
      "confidence": "high" | "medium" | "low" | "none",
      "sources": [{ "page": <number or null>, "excerpt": "<brief quote>" }],
      "reasoning": "<why this value was chosen>"
    }
  },
  "gapAnalysis": [
    {
      "fieldId": "<field_id>",
      "fieldLabel": "<label>",
      "missingEvidence": "<what documentation is needed>",
      "recommendation": "<specific action to strengthen this part of the claim>"
    }
  ],
  "summary": "<2-3 sentence clinical summary emphasizing service connection and severity>"
}`;

  const totalEstimatedTokens = estimateTokens(prompt);
  console.log(`Total prompt estimated tokens: ~${totalEstimatedTokens}`);

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 16000,
      messages: [{ role: 'user', content: prompt }],
    });

    console.log(`Response stop_reason: ${response.stop_reason}, output tokens: ${response.usage?.output_tokens}`);

    const text = response.content[0].text;

    // Extract JSON from the response (handle possible markdown code blocks)
    let jsonStr = text;
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim();
    }

    // Try parsing the JSON with multiple repair strategies
    let result;
    try {
      result = JSON.parse(jsonStr);
    } catch (parseErr) {
      console.warn(`JSON parse attempt 1 failed (stop_reason: ${response.stop_reason}): ${parseErr.message}`);
      console.warn(`Response length: ${text.length} chars`);

      // Strategy 2: Sanitize the JSON (fix unescaped newlines, quotes, control chars)
      try {
        const sanitized = sanitizeJsonResponse(jsonStr);
        result = JSON.parse(sanitized);
        console.log('JSON parse succeeded after sanitization');
      } catch (sanitizeErr) {
        console.warn(`JSON parse attempt 2 (sanitized) failed: ${sanitizeErr.message}`);

        // Strategy 3: Sanitize + repair truncation
        try {
          const sanitized = sanitizeJsonResponse(jsonStr);
          const repaired = repairTruncatedJson(sanitized);
          result = JSON.parse(repaired);
          console.log('JSON parse succeeded after sanitize + repair');
        } catch (repairErr) {
          console.warn(`JSON parse attempt 3 (sanitize + repair) failed: ${repairErr.message}`);

          // Strategy 4: Try just truncation repair on original
          try {
            const repaired = repairTruncatedJson(jsonStr);
            result = JSON.parse(repaired);
            console.log('JSON parse succeeded after truncation repair only');
          } catch (finalErr) {
            console.error('All JSON parse strategies failed');
            console.error('Raw response start:', text.substring(0, 500));
            console.error('Raw response end:', text.substring(text.length - 500));

            const errorMsg = response.stop_reason === 'max_tokens'
              ? 'The AI response was too long and got cut off. Please try with a shorter document.'
              : `Failed to parse AI response after multiple repair attempts. Please try again.`;

            return res.status(500).json({ error: errorMsg });
          }
        }
      }
    }

    // Ensure required structure exists
    if (!result.filledFields) result.filledFields = {};
    if (!result.gapAnalysis) result.gapAnalysis = [];
    if (!result.summary) result.summary = 'Analysis completed with partial results.';

    res.json(result);
  } catch (err) {
    console.error('Analysis error:', err.message || err);

    if (err.status === 401) {
      return res.status(401).json({ error: 'Invalid API key. Please check your Anthropic API key and try again.' });
    }
    if (err.status === 400 && err.message?.includes('too long')) {
      return res.status(400).json({
        error: 'The uploaded document is too large for analysis even after truncation. Please try uploading a shorter document or fewer files.',
      });
    }
    if (err.status === 429) {
      return res.status(429).json({
        error: 'Rate limit exceeded. Please wait a minute and try again.',
      });
    }
    if (err.status === 529 || err.status === 503) {
      return res.status(503).json({
        error: 'The AI service is temporarily overloaded. Please wait a moment and try again.',
      });
    }
    res.status(500).json({ error: err.message || 'Analysis failed. Please try again.' });
  }
});

// SPA fallback — serve index.html for any non-API route (Express 5 syntax)
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`DBQ API server running on port ${PORT}`);
});
