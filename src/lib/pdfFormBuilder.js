import {
  PDFDocument,
  StandardFonts,
  rgb,
} from 'pdf-lib';
import { getSchema } from '../schemas/index.js';

// Layout constants (all in PDF points; 1 point = 1/72 inch)
const PAGE_W = 612; // Letter width
const PAGE_H = 792; // Letter height
const MARGIN = 40;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_H = 30;
const BOTTOM_LIMIT = MARGIN + FOOTER_H;

// Colors
const C = {
  primary: rgb(0.102, 0.212, 0.369),
  primaryLight: rgb(0.165, 0.290, 0.498),
  white: rgb(1, 1, 1),
  black: rgb(0, 0, 0),
  gray: rgb(0.4, 0.4, 0.4),
  lightGray: rgb(0.85, 0.85, 0.85),
  veryLightGray: rgb(0.95, 0.95, 0.95),
  fieldBorder: rgb(0.6, 0.6, 0.6),
  fieldBg: rgb(0.98, 0.98, 1),
  red: rgb(0.77, 0.19, 0.19),
  green: rgb(0.15, 0.41, 0.29),
  orange: rgb(0.75, 0.34, 0.13),
};

/**
 * Build a fillable DBQ form PDF.
 * @returns {Promise<Uint8Array>}
 */
export async function buildFormPdf({ dbqType, filledFields, schema }) {
  if (!schema) schema = getSchema(dbqType);
  if (!schema) throw new Error(`Unknown DBQ type: ${dbqType}`);

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const form = doc.getForm();

  // ctx.page is the ONLY source of truth for the current page.
  // Always use ctx.page — never destructure page from ctx and use after ensureSpace.
  const ctx = { doc, font, bold, form, page: null, y: 0, pageNum: 0, fieldIndex: 0 };

  newPage(ctx);
  drawHeader(ctx, schema);

  for (const section of schema.sections) {
    drawSection(ctx, section, filledFields);
  }

  drawCitationsPage(ctx, schema, filledFields);

  // Add footer to every page
  const pages = doc.getPages();
  for (let i = 0; i < pages.length; i++) {
    drawPageFooter(pages[i], ctx, i + 1, pages.length);
  }

  return await doc.save();
}

// ── Page management ──────────────────────────────────────────

function newPage(ctx) {
  ctx.page = ctx.doc.addPage([PAGE_W, PAGE_H]);
  ctx.y = PAGE_H - MARGIN;
  ctx.pageNum++;
}

function ensureSpace(ctx, needed) {
  if (ctx.y - needed < BOTTOM_LIMIT) {
    newPage(ctx);
  }
}

// ── Header (only called once on the first page, no ensureSpace needed) ───

function drawHeader(ctx, schema) {
  const p = ctx.page;
  const { bold, font } = ctx;
  const boxH = 65;

  p.drawRectangle({
    x: MARGIN, y: ctx.y - boxH, width: CONTENT_W, height: boxH,
    borderColor: C.primary, borderWidth: 2, color: C.white,
  });

  p.drawRectangle({
    x: MARGIN, y: ctx.y - 18, width: CONTENT_W, height: 18, color: C.primary,
  });

  p.drawText('DEPARTMENT OF VETERANS AFFAIRS', {
    x: MARGIN + 8, y: ctx.y - 13, size: 9, font: bold, color: C.white,
  });
  p.drawText('DISABILITY BENEFITS QUESTIONNAIRE', {
    x: MARGIN + CONTENT_W - 195, y: ctx.y - 13, size: 8, font: bold, color: C.white,
  });

  const titleSize = schema.title.length > 60 ? 9 : 11;
  p.drawText(schema.title, {
    x: MARGIN + 8, y: ctx.y - 34, size: titleSize, font: bold, color: C.primary,
  });

  p.drawText(`VA Form ${schema.vaFormNumber}`, {
    x: MARGIN + 8, y: ctx.y - 48, size: 8, font, color: C.gray,
  });
  p.drawText(`Generated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, {
    x: MARGIN + CONTENT_W - 170, y: ctx.y - 48, size: 8, font, color: C.gray,
  });

  // Prototype banner
  p.drawRectangle({
    x: MARGIN, y: ctx.y - boxH, width: CONTENT_W, height: 14,
    color: rgb(1, 0.95, 0.9), borderColor: C.red, borderWidth: 0.5,
  });
  p.drawText('AI-ASSISTED PROTOTYPE \u2014 ALL FIELDS REQUIRE PHYSICIAN REVIEW BEFORE SUBMISSION', {
    x: MARGIN + 8, y: ctx.y - boxH + 3.5, size: 7, font: bold, color: C.red,
  });

  ctx.y -= boxH + 12;
}

// ── Sections ─────────────────────────────────────────────────

function drawSection(ctx, section, filledFields) {
  ensureSpace(ctx, 30);
  drawSectionHeader(ctx, section.title);
  for (const field of section.fields) {
    drawField(ctx, field, filledFields[field.id] || {});
  }
  ctx.y -= 6;
}

function drawSectionHeader(ctx, title) {
  // ensureSpace was already called in drawSection
  const h = 18;
  ctx.page.drawRectangle({
    x: MARGIN, y: ctx.y - h, width: CONTENT_W, height: h, color: C.primaryLight,
  });
  ctx.page.drawText(title.toUpperCase(), {
    x: MARGIN + 8, y: ctx.y - h + 5, size: 8, font: ctx.bold, color: C.white,
  });
  ctx.y -= h + 6;
}

// ── Field rendering ──────────────────────────────────────────

function drawField(ctx, field, data) {
  if (field.requiresPhysicianReview) {
    drawPhysicianField(ctx, field);
    return;
  }
  switch (field.type) {
    case 'text': case 'number': case 'date':
      drawTextField(ctx, field, data); break;
    case 'textarea':
      drawTextareaField(ctx, field, data); break;
    case 'radio':
      drawRadioField(ctx, field, data); break;
    case 'checklist':
      drawChecklistField(ctx, field, data); break;
    default:
      drawTextField(ctx, field, data);
  }
}

function drawFieldLabel(ctx, label, confidence) {
  const maxLabelW = CONTENT_W - 80;
  const lines = wrapText(label, ctx.bold, 8, maxLabelW);
  const lineH = 10;

  ensureSpace(ctx, lines.length * lineH + 25);
  // After ensureSpace, ctx.page may be a new page — always use ctx.page

  for (let i = 0; i < lines.length; i++) {
    ctx.page.drawText(lines[i], {
      x: MARGIN + 4, y: ctx.y - i * lineH, size: 8, font: ctx.bold, color: C.black,
    });
  }

  if (confidence && confidence !== 'none') {
    const badgeColors = { high: C.green, medium: C.orange, low: C.red };
    ctx.page.drawText(`[${confidence.toUpperCase()}]`, {
      x: MARGIN + CONTENT_W - 55, y: ctx.y, size: 6, font: ctx.bold,
      color: badgeColors[confidence] || C.gray,
    });
  }

  ctx.y -= lines.length * lineH + 2;
}

function drawTextField(ctx, field, data) {
  drawFieldLabel(ctx, field.label, data.confidence);

  const fieldH = 18;
  const fieldW = field.type === 'number' ? 100 : field.type === 'date' ? 120 : CONTENT_W - 8;

  ensureSpace(ctx, fieldH + 8);

  ctx.page.drawRectangle({
    x: MARGIN + 4, y: ctx.y - fieldH, width: fieldW, height: fieldH,
    borderColor: C.fieldBorder, borderWidth: 0.75, color: C.fieldBg,
  });

  const uniqueName = `${field.id}_${ctx.fieldIndex++}`;
  const textField = ctx.form.createTextField(uniqueName);
  textField.addToPage(ctx.page, {
    x: MARGIN + 5, y: ctx.y - fieldH + 1, width: fieldW - 2, height: fieldH - 2, borderWidth: 0,
  });
  if (data.value !== null && data.value !== undefined) {
    textField.setText(String(data.value));
  }
  textField.setFontSize(9);

  if (field.unit && field.type === 'number') {
    ctx.page.drawText(field.unit, {
      x: MARGIN + 4 + fieldW + 5, y: ctx.y - fieldH + 5, size: 8, font: ctx.font, color: C.gray,
    });
  }
  if (field.normalRange) {
    ctx.page.drawText(`Normal: ${field.normalRange}`, {
      x: MARGIN + 4 + fieldW + (field.unit ? 50 : 5), y: ctx.y - fieldH + 5,
      size: 7, font: ctx.font, color: C.gray,
    });
  }

  ctx.y -= fieldH + 8;
}

function drawTextareaField(ctx, field, data) {
  drawFieldLabel(ctx, field.label, data.confidence);

  const fieldH = 50;
  ensureSpace(ctx, fieldH + 8);

  ctx.page.drawRectangle({
    x: MARGIN + 4, y: ctx.y - fieldH, width: CONTENT_W - 8, height: fieldH,
    borderColor: C.fieldBorder, borderWidth: 0.75, color: C.fieldBg,
  });

  const uniqueName = `${field.id}_${ctx.fieldIndex++}`;
  const textField = ctx.form.createTextField(uniqueName);
  textField.enableMultiline();
  textField.addToPage(ctx.page, {
    x: MARGIN + 5, y: ctx.y - fieldH + 1, width: CONTENT_W - 10, height: fieldH - 2, borderWidth: 0,
  });
  if (data.value !== null && data.value !== undefined) {
    textField.setText(String(data.value));
  }
  textField.setFontSize(8);

  ctx.y -= fieldH + 8;
}

function drawRadioField(ctx, field, data) {
  drawFieldLabel(ctx, field.label, data.confidence);

  const options = field.options || [];
  const lineH = 14;

  // Draw options one at a time with ensureSpace per option
  for (let i = 0; i < options.length; i++) {
    ensureSpace(ctx, lineH + 4);

    // Background strip for this option
    ctx.page.drawRectangle({
      x: MARGIN + 4, y: ctx.y - lineH, width: CONTENT_W - 8, height: lineH,
      color: i % 2 === 0 ? C.veryLightGray : C.white,
    });

    const isSelected = data.value === options[i];
    const cbName = `${field.id}_opt${i}_${ctx.fieldIndex}`;
    const cb = ctx.form.createCheckBox(cbName);
    cb.addToPage(ctx.page, { x: MARGIN + 10, y: ctx.y - lineH + 2, width: 10, height: 10 });
    if (isSelected) cb.check();

    const optLines = wrapText(options[i], ctx.font, 8, CONTENT_W - 40);
    for (let j = 0; j < optLines.length; j++) {
      ctx.page.drawText(optLines[j], {
        x: MARGIN + 26, y: ctx.y - lineH + 3 - j * 9, size: 8,
        font: isSelected ? ctx.bold : ctx.font,
        color: isSelected ? C.primary : C.black,
      });
    }

    ctx.y -= lineH;
  }

  ctx.fieldIndex++;
  ctx.y -= 8;
}

function drawChecklistField(ctx, field, data) {
  drawFieldLabel(ctx, field.label, data.confidence);

  const options = field.options || [];
  const selectedValues = Array.isArray(data.value) ? data.value : [];
  const lineH = 14;

  for (let i = 0; i < options.length; i++) {
    ensureSpace(ctx, lineH + 4);

    ctx.page.drawRectangle({
      x: MARGIN + 4, y: ctx.y - lineH, width: CONTENT_W - 8, height: lineH,
      color: i % 2 === 0 ? C.veryLightGray : C.white,
    });

    const isChecked = selectedValues.includes(options[i]);
    const cbName = `${field.id}_chk${i}_${ctx.fieldIndex}`;
    const cb = ctx.form.createCheckBox(cbName);
    cb.addToPage(ctx.page, { x: MARGIN + 10, y: ctx.y - lineH + 2, width: 10, height: 10 });
    if (isChecked) cb.check();

    const optLines = wrapText(options[i], ctx.font, 8, CONTENT_W - 40);
    for (let j = 0; j < optLines.length; j++) {
      ctx.page.drawText(optLines[j], {
        x: MARGIN + 26, y: ctx.y - lineH + 3 - j * 9, size: 8,
        font: isChecked ? ctx.bold : ctx.font,
        color: isChecked ? C.primary : C.black,
      });
    }

    ctx.y -= lineH;
  }

  ctx.fieldIndex++;
  ctx.y -= 8;
}

function drawPhysicianField(ctx, field) {
  ensureSpace(ctx, 45);

  ctx.page.drawText(field.label, {
    x: MARGIN + 4, y: ctx.y, size: 8, font: ctx.bold, color: C.black,
  });
  ctx.y -= 12;

  if (field.type === 'signature') {
    ctx.page.drawLine({
      start: { x: MARGIN + 4, y: ctx.y - 2 },
      end: { x: MARGIN + 250, y: ctx.y - 2 },
      thickness: 0.75, color: C.black,
    });
    ctx.page.drawText('Signature', {
      x: MARGIN + 4, y: ctx.y - 12, size: 6, font: ctx.font, color: C.gray,
    });
    ctx.y -= 20;
  } else {
    const fieldH = 18;
    const fieldW = field.type === 'date' ? 120 : 250;

    ctx.page.drawRectangle({
      x: MARGIN + 4, y: ctx.y - fieldH, width: fieldW, height: fieldH,
      borderColor: C.red, borderWidth: 0.75, color: rgb(1, 0.97, 0.97),
    });
    ctx.page.drawText('TO BE COMPLETED BY EXAMINING PHYSICIAN', {
      x: MARGIN + 8, y: ctx.y - fieldH + 5, size: 6, font: ctx.bold, color: C.red,
    });

    const uniqueName = `physician_${field.id}_${ctx.fieldIndex++}`;
    const textField = ctx.form.createTextField(uniqueName);
    textField.addToPage(ctx.page, {
      x: MARGIN + 5, y: ctx.y - fieldH + 1, width: fieldW - 2, height: fieldH - 2, borderWidth: 0,
    });
    textField.setFontSize(9);

    ctx.y -= fieldH + 8;
  }

  ctx.y -= 4;
}

// ── Citations supplemental page ──────────────────────────────

function drawCitationsPage(ctx, schema, filledFields) {
  newPage(ctx);

  ctx.page.drawText('SUPPLEMENTAL: SOURCE CITATIONS & CONFIDENCE REPORT', {
    x: MARGIN, y: ctx.y, size: 11, font: ctx.bold, color: C.primary,
  });
  ctx.y -= 6;

  ctx.page.drawLine({
    start: { x: MARGIN, y: ctx.y }, end: { x: MARGIN + CONTENT_W, y: ctx.y },
    thickness: 1, color: C.primary,
  });
  ctx.y -= 14;

  ctx.page.drawText(
    'This page documents the AI extraction sources and confidence levels for each auto-filled field.',
    { x: MARGIN, y: ctx.y, size: 7, font: ctx.font, color: C.gray }
  );
  ctx.y -= 6;
  ctx.page.drawText(
    'This information is for physician reference only and is not part of the official DBQ form.',
    { x: MARGIN, y: ctx.y, size: 7, font: ctx.font, color: C.gray }
  );
  ctx.y -= 16;

  for (const section of schema.sections) {
    for (const field of section.fields) {
      const data = filledFields[field.id];
      if (!data || !data.sources?.length) continue;

      ensureSpace(ctx, 40);

      const labelLines = wrapText(field.label, ctx.bold, 7, CONTENT_W);
      for (const line of labelLines) {
        ctx.page.drawText(line, {
          x: MARGIN, y: ctx.y, size: 7, font: ctx.bold, color: C.black,
        });
        ctx.y -= 9;
      }

      const confColors = { high: C.green, medium: C.orange, low: C.red, none: C.gray };
      ctx.page.drawText(`Confidence: ${(data.confidence || 'none').toUpperCase()}`, {
        x: MARGIN + 4, y: ctx.y, size: 6, font: ctx.bold,
        color: confColors[data.confidence] || C.gray,
      });
      ctx.y -= 9;

      if (data.reasoning) {
        const reasonLines = wrapText(`Reasoning: ${data.reasoning}`, ctx.font, 6, CONTENT_W - 10);
        for (const line of reasonLines) {
          ensureSpace(ctx, 9);
          ctx.page.drawText(line, {
            x: MARGIN + 4, y: ctx.y, size: 6, font: ctx.font, color: C.gray,
          });
          ctx.y -= 8;
        }
      }

      for (const src of data.sources) {
        ensureSpace(ctx, 18);
        const srcText = `${src.page ? `Page ${src.page}: ` : ''}"${src.excerpt || ''}"`;
        const srcLines = wrapText(srcText, ctx.font, 6, CONTENT_W - 15);
        for (const line of srcLines) {
          ensureSpace(ctx, 8);
          ctx.page.drawText(line, {
            x: MARGIN + 8, y: ctx.y, size: 6, font: ctx.font, color: rgb(0.2, 0.3, 0.55),
          });
          ctx.y -= 8;
        }
      }

      ctx.y -= 6;
    }
  }
}

// ── Page footer / watermark ──────────────────────────────────

function drawPageFooter(page, ctx, pageNum, totalPages) {
  page.drawLine({
    start: { x: MARGIN, y: MARGIN + 15 }, end: { x: MARGIN + CONTENT_W, y: MARGIN + 15 },
    thickness: 0.5, color: C.lightGray,
  });
  page.drawText(`Page ${pageNum} of ${totalPages}`, {
    x: MARGIN + CONTENT_W - 60, y: MARGIN + 5, size: 7, font: ctx.font, color: C.gray,
  });
  page.drawText('PROTOTYPE \u2014 REQUIRES LICENSED PHYSICIAN REVIEW AND SIGNATURE', {
    x: MARGIN, y: MARGIN + 5, size: 6, font: ctx.bold, color: C.red,
  });
}

// ── Text wrapping utility ────────────────────────────────────

function wrapText(text, font, fontSize, maxWidth) {
  if (!text) return [''];
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    const width = font.widthOfTextAtSize(test, fontSize);
    if (width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}
