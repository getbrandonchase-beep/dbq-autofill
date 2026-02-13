import { create } from 'zustand';

const useStore = create((set, get) => ({
  // Upload state
  uploadedFiles: [],
  extractedDocuments: [],

  // DBQ selection
  selectedDbqType: null,

  // Analysis state
  analysisStatus: 'idle', // idle | extracting | analyzing | complete | error
  analysisProgress: '',
  analysisError: null,

  // Results
  filledFields: {},     // { fieldId: { value, confidence, sources: [{ page, excerpt }] } }
  gapAnalysis: [],      // fields with insufficient evidence

  // API key
  apiKey: '',

  // Actions
  setApiKey: (key) => set({ apiKey: key }),

  addUploadedFile: (file) =>
    set((s) => ({ uploadedFiles: [...s.uploadedFiles, file] })),

  removeUploadedFile: (fileName) =>
    set((s) => ({
      uploadedFiles: s.uploadedFiles.filter((f) => f.name !== fileName),
      extractedDocuments: s.extractedDocuments.filter((d) => d.fileName !== fileName),
    })),

  addExtractedDocument: (doc) =>
    set((s) => ({ extractedDocuments: [...s.extractedDocuments, doc] })),

  setSelectedDbqType: (type) => set({ selectedDbqType: type }),

  setAnalysisStatus: (status) => set({ analysisStatus: status }),
  setAnalysisProgress: (msg) => set({ analysisProgress: msg }),
  setAnalysisError: (err) => set({ analysisError: err }),

  setFilledFields: (fields) => set({ filledFields: fields }),
  setGapAnalysis: (gaps) => set({ gapAnalysis: gaps }),

  updateFieldValue: (fieldId, value) =>
    set((s) => ({
      filledFields: {
        ...s.filledFields,
        [fieldId]: { ...s.filledFields[fieldId], value, manuallyEdited: true },
      },
    })),

  reset: () =>
    set({
      uploadedFiles: [],
      extractedDocuments: [],
      selectedDbqType: null,
      analysisStatus: 'idle',
      analysisProgress: '',
      analysisError: null,
      filledFields: {},
      gapAnalysis: [],
    }),
}));

export default useStore;
