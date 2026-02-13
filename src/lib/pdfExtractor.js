import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
import mammoth from 'mammoth';

// Use the Vite-resolved worker URL
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

/** Accepted file types */
const PDF_TYPES = ['application/pdf'];
const DOCX_TYPES = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
];

/**
 * Check whether a file is a supported type.
 */
export function isSupportedFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf')) return true;
  if (name.endsWith('.docx') || name.endsWith('.doc')) return true;
  if (PDF_TYPES.includes(file.type)) return true;
  if (DOCX_TYPES.includes(file.type)) return true;
  return false;
}

/**
 * Extract text from any supported file (PDF or Word).
 * Returns { fileName, totalPages, pages: [{ pageNumber, text }], fullText }.
 */
export async function extractTextFromFile(file) {
  const name = file.name.toLowerCase();

  if (name.endsWith('.docx') || name.endsWith('.doc') || DOCX_TYPES.includes(file.type)) {
    return await extractTextFromDocx(file);
  }

  // Default: treat as PDF
  return await extractTextFromPdf(file);
}

/**
 * Extract text from a PDF file, page by page.
 * Handles problematic pages gracefully — skips pages that error out.
 */
export async function extractTextFromPdf(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({
    data: arrayBuffer,
    useSystemFonts: true,
    isEvalSupported: false,
  }).promise;
  const pages = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    try {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const text = content.items.map((item) => item.str).join(' ');
      pages.push({ pageNumber: i, text });
    } catch (pageErr) {
      console.warn(`Could not extract page ${i} of "${file.name}":`, pageErr.message);
      pages.push({ pageNumber: i, text: `[Page ${i}: could not extract text]` });
    }
  }

  return {
    fileName: file.name,
    totalPages: pdf.numPages,
    pages,
    fullText: pages.map((p) => p.text).join('\n\n'),
  };
}

/**
 * Extract text from a Word document (.docx / .doc).
 * mammoth extracts raw text; we split into ~3000-char "pages" for consistency
 * with the PDF page-based format the rest of the app expects.
 */
async function extractTextFromDocx(file) {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const fullText = result.value || '';

  // Split into synthetic "pages" of roughly 3000 chars at paragraph boundaries
  const paragraphs = fullText.split(/\n\n+/);
  const pages = [];
  let currentPage = '';
  let pageNum = 1;

  for (const para of paragraphs) {
    if (currentPage.length + para.length > 3000 && currentPage.length > 0) {
      pages.push({ pageNumber: pageNum, text: currentPage.trim() });
      pageNum++;
      currentPage = '';
    }
    currentPage += para + '\n\n';
  }
  if (currentPage.trim()) {
    pages.push({ pageNumber: pageNum, text: currentPage.trim() });
  }

  // Ensure at least one page
  if (pages.length === 0) {
    pages.push({ pageNumber: 1, text: fullText || '' });
  }

  return {
    fileName: file.name,
    totalPages: pages.length,
    pages,
    fullText,
  };
}

/**
 * Chunk the full text into segments suitable for analysis.
 * Each chunk targets ~3000 chars with overlap for context continuity.
 */
export function chunkText(fullText, chunkSize = 3000, overlap = 500) {
  if (fullText.length <= chunkSize) {
    return [{ index: 0, text: fullText, startChar: 0, endChar: fullText.length }];
  }

  const chunks = [];
  let start = 0;
  let index = 0;

  while (start < fullText.length) {
    const end = Math.min(start + chunkSize, fullText.length);
    chunks.push({
      index,
      text: fullText.slice(start, end),
      startChar: start,
      endChar: end,
    });
    start = end - overlap;
    index++;
  }

  return chunks;
}
