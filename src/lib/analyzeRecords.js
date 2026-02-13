import { getSchema } from '../schemas/index.js';

/**
 * Send extracted document text to the backend for Claude analysis.
 */
export async function analyzeRecords({ apiKey, documents, dbqType, onProgress }) {
  const schema = getSchema(dbqType);
  if (!schema) throw new Error(`Unknown DBQ type: ${dbqType}`);

  onProgress?.('Preparing documents for analysis...');

  // Combine all document text with page markers
  const combinedText = documents
    .map((doc) =>
      doc.pages
        .map((p) => `[Page ${p.pageNumber} — ${doc.fileName}]\n${p.text}`)
        .join('\n\n')
    )
    .join('\n\n---\n\n');

  // Build page reference for citation
  const documentPages = documents.flatMap((doc) =>
    doc.pages.map((p) => ({
      pageNumber: p.pageNumber,
      fileName: doc.fileName,
    }))
  );

  onProgress?.('Sending to AI — writing clinical narratives (this takes 1-2 minutes)...');

  // Start a timer to update progress while waiting
  let elapsed = 0;
  const timer = setInterval(() => {
    elapsed += 10;
    if (elapsed < 30) {
      onProgress?.('AI is reading the medical records...');
    } else if (elapsed < 60) {
      onProgress?.('AI is writing clinical narratives and checking symptoms...');
    } else if (elapsed < 90) {
      onProgress?.('AI is drafting the nexus opinion and remarks — almost done...');
    } else {
      onProgress?.(`Still working — detailed narratives take time (${elapsed}s)...`);
    }
  }, 10000);

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey,
        documentText: combinedText,
        schema,
        documentPages,
      }),
    });

    clearInterval(timer);

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || `Server error: ${response.status}`);
    }

    onProgress?.('Processing results...');

    return await response.json();
  } catch (err) {
    clearInterval(timer);
    throw err;
  }
}
