import { useCallback, useState } from 'react';
import useStore from '../lib/store';
import { extractTextFromFile, isSupportedFile } from '../lib/pdfExtractor';

/** Get a short badge label for a file type */
function fileTypeBadge(fileName) {
  const name = fileName.toLowerCase();
  if (name.endsWith('.docx') || name.endsWith('.doc')) return { label: 'DOC', color: 'text-blue-600' };
  return { label: 'PDF', color: 'text-red-500' };
}

export default function FileUpload() {
  const uploadedFiles = useStore((s) => s.uploadedFiles);
  const addUploadedFile = useStore((s) => s.addUploadedFile);
  const removeUploadedFile = useStore((s) => s.removeUploadedFile);
  const addExtractedDocument = useStore((s) => s.addExtractedDocument);
  const extractedDocuments = useStore((s) => s.extractedDocuments);

  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(null);
  const [error, setError] = useState(null);

  const processFile = useCallback(
    async (file) => {
      if (!isSupportedFile(file)) {
        setError('Only PDF and Word (.docx, .doc) files are supported.');
        return;
      }
      if (uploadedFiles.some((f) => f.name === file.name)) {
        setError(`"${file.name}" is already uploaded.`);
        return;
      }

      setError(null);
      setProcessing(file.name);
      addUploadedFile(file);

      try {
        const extracted = await extractTextFromFile(file);
        addExtractedDocument(extracted);

        if (!extracted.fullText.trim()) {
          setError(
            `Warning: No text could be extracted from "${file.name}". It may be a scanned document requiring OCR.`
          );
        }
      } catch (err) {
        setError(`Failed to process "${file.name}": ${err.message}`);
        removeUploadedFile(file.name);
      } finally {
        setProcessing(null);
      }
    },
    [uploadedFiles, addUploadedFile, removeUploadedFile, addExtractedDocument]
  );

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setIsDragging(false);
      const files = Array.from(e.dataTransfer.files);
      files.forEach(processFile);
    },
    [processFile]
  );

  const handleFileInput = useCallback(
    (e) => {
      const files = Array.from(e.target.files);
      files.forEach(processFile);
      e.target.value = '';
    },
    [processFile]
  );

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">
        Upload Medical Records
      </h3>

      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer
          ${isDragging ? 'border-primary bg-blue-50' : 'border-gray-300 hover:border-gray-400'}`}
        onClick={() => document.getElementById('file-input').click()}
      >
        <div className="text-3xl mb-2 text-gray-400">
          {processing ? '...' : '+'}
        </div>
        <p className="text-sm text-gray-600">
          {processing
            ? `Processing ${processing}...`
            : 'Drop files here or click to browse'}
        </p>
        <p className="text-xs text-gray-400 mt-1">
          PDF or Word (.docx) — progress notes, lab results, treatment summaries
        </p>
        <input
          id="file-input"
          type="file"
          accept=".pdf,.doc,.docx"
          multiple
          onChange={handleFileInput}
          className="hidden"
        />
      </div>

      {error && (
        <p className="text-xs text-red-600 mt-2 bg-red-50 p-2 rounded">{error}</p>
      )}

      {/* File list */}
      {uploadedFiles.length > 0 && (
        <div className="mt-3 space-y-2">
          {uploadedFiles.map((file) => {
            const extracted = extractedDocuments.find(
              (d) => d.fileName === file.name
            );
            const badge = fileTypeBadge(file.name);
            return (
              <div
                key={file.name}
                className="flex items-center justify-between bg-gray-50 rounded px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`${badge.color} font-medium text-xs`}>{badge.label}</span>
                  <span className="truncate">{file.name}</span>
                  {extracted && (
                    <span className="text-xs text-gray-400">
                      {extracted.totalPages} pg &middot;{' '}
                      {(extracted.fullText.length / 1000).toFixed(1)}k chars
                    </span>
                  )}
                  {!extracted && processing === file.name && (
                    <span className="text-xs text-blue-500">Extracting...</span>
                  )}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeUploadedFile(file.name);
                  }}
                  className="text-gray-400 hover:text-red-500 ml-2 text-lg leading-none"
                  title="Remove file"
                >
                  &times;
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
