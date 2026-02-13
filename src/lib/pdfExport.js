import { getSchema } from '../schemas/index.js';
import { buildFormPdf } from './pdfFormBuilder.js';
import { fillPtsdTemplate } from './ptsdTemplateFiller.js';

/**
 * Generate a filled DBQ as a downloadable PDF.
 * Returns a Uint8Array of the PDF bytes.
 *
 * For PTSD: loads the actual VA PTSD Review DBQ PDF template and fills its fields.
 * For other types: generates a programmatic form-layout PDF with fillable fields.
 */
export async function exportDbqPdf({ dbqType, filledFields }) {
  const schema = getSchema(dbqType);
  if (!schema) throw new Error(`Unknown DBQ type: ${dbqType}`);

  // If the schema specifies a template PDF, use template-based filling
  if (schema.templatePdf) {
    return await fillFromTemplate({ schema, filledFields });
  }

  // Fallback: generate programmatic form PDF
  return await buildFormPdf({ dbqType, filledFields, schema });
}

/**
 * Load a VA PDF template from /public/templates/ and fill it with extracted data.
 */
async function fillFromTemplate({ schema, filledFields }) {
  // Fetch the template PDF from the public directory
  const response = await fetch(schema.templatePdf);
  if (!response.ok) {
    throw new Error(`Failed to load PDF template: ${schema.templatePdf} (${response.status})`);
  }
  const templateBytes = await response.arrayBuffer();

  // Use the PTSD-specific filler
  if (schema.id === 'ptsd') {
    return await fillPtsdTemplate({ templateBytes, filledFields });
  }

  // For future templates, add similar fillers here
  throw new Error(`No template filler implemented for: ${schema.id}`);
}
