# DBQ Auto-Fill Prototype

A web-based prototype demonstrating AI-assisted extraction of medical information from veteran medical records to auto-populate VA Disability Benefits Questionnaire (DBQ) forms.

> **Disclaimer:** This is a demonstration prototype. All output requires review, verification, and signature by a licensed physician before submission to the VA. No patient data is stored persistently.

## What It Does

1. **Upload** veteran medical records (PDF format)
2. **Select** a DBQ type (PTSD, Back/Spine, or Tinnitus/Hearing Loss)
3. **Analyze** — AI extracts relevant clinical findings, diagnoses, severity indicators, and functional limitations
4. **Review** — Side-by-side view of auto-filled form fields with confidence ratings and source citations
5. **Export** — Download a filled PDF ready for physician validation

## Supported DBQ Types

- **PTSD** (VA Form 21-0781) — DSM-5 criteria, symptoms, stressor information, occupational impairment
- **Back / Thoracolumbar Spine** (VA Form 21-0960M-14) — Range of motion, neurological findings, imaging, functional loss
- **Tinnitus / Hearing Loss** (VA Form 21-0960N-1) — Audiometric data, tinnitus recurrence, etiology opinion

## Setup

### Prerequisites

- Node.js 18+
- An Anthropic API key (for Claude AI analysis)

### Install

```bash
npm install
```

### Run

Start both the API server and the frontend dev server:

```bash
npm run dev:all
```

Or run them separately in two terminals:

```bash
# Terminal 1: API server (port 3001)
npm run dev:server

# Terminal 2: Frontend (port 5173)
npm run dev
```

Then open http://localhost:5173 in your browser.

### Using the App

1. Enter your Anthropic API key (used in-memory only, never stored)
2. Upload one or more PDF medical record files
3. Select the appropriate DBQ type
4. Click "Analyze Records & Fill DBQ"
5. Review the auto-filled form — click "View sources" to see citations
6. Check the Gap Analysis tab for missing evidence
7. Export to PDF for physician review

## Architecture

```
src/
  schemas/          DBQ field definitions (JSON)
    ptsd.json
    back.json
    tinnitus.json
  lib/
    pdfExtractor.js PDF text extraction via pdf.js
    analyzeRecords.js Client-side API caller
    pdfExport.js    PDF generation via jsPDF
    store.js        Zustand state management
  components/
    Header.jsx
    ApiKeyInput.jsx
    FileUpload.jsx
    DbqSelector.jsx
    AnalyzeButton.jsx
    FilledFormView.jsx
    ConfidenceBadge.jsx
server/
  index.js          Express API server (Claude integration)
```

## Technical Stack

- **Frontend:** React 19 + Vite + Tailwind CSS v4
- **PDF Processing:** pdfjs-dist (extraction), jsPDF (generation)
- **AI/Extraction:** Claude API (via Anthropic SDK)
- **State Management:** Zustand
- **API Server:** Express

## Privacy & Security

- No patient data is stored to disk or database
- All processing happens in-memory
- API key is held in browser state only for the session
- PDF text is sent to Claude API for analysis and discarded after response
