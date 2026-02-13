import { useState } from 'react';
import useStore from '../lib/store';
import { getSchema } from '../schemas/index.js';
import ConfidenceBadge from './ConfidenceBadge';
import { exportDbqPdf } from '../lib/pdfExport';

export default function FilledFormView() {
  const selectedDbqType = useStore((s) => s.selectedDbqType);
  const filledFields = useStore((s) => s.filledFields);
  const gapAnalysis = useStore((s) => s.gapAnalysis);
  const updateFieldValue = useStore((s) => s.updateFieldValue);
  const [expandedSources, setExpandedSources] = useState({});
  const [activeTab, setActiveTab] = useState('form');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  const schema = getSchema(selectedDbqType);
  if (!schema) return null;

  function toggleSource(fieldId) {
    setExpandedSources((prev) => ({ ...prev, [fieldId]: !prev[fieldId] }));
  }

  async function handleExport() {
    setExporting(true);
    setExportError(null);
    try {
      const pdfBytes = await exportDbqPdf({ dbqType: selectedDbqType, filledFields });
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DBQ_${schema.id}_${new Date().toISOString().split('T')[0]}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF export failed:', err);
      setExportError(err.message);
    } finally {
      setExporting(false);
    }
  }

  const totalFields = schema.sections.flatMap((s) => s.fields).length;
  const filledCount = Object.values(filledFields).filter(
    (f) => f.value !== null && f.value !== undefined
  ).length;
  const highConfidence = Object.values(filledFields).filter(
    (f) => f.confidence === 'high'
  ).length;
  const physicianFields = schema.sections
    .flatMap((s) => s.fields)
    .filter((f) => f.requiresPhysicianReview).length;

  return (
    <div className="space-y-4">
      {/* Stats bar */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-gray-800">{schema.title}</h2>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="bg-primary text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-primary-light transition-colors shadow-sm disabled:opacity-50"
          >
            {exporting ? (
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Generating...
              </span>
            ) : (
              'Export Fillable PDF'
            )}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-3 text-center">
          <div className="bg-gray-50 rounded-lg p-2">
            <div className="text-lg font-bold text-gray-800">{filledCount}</div>
            <div className="text-[10px] text-gray-500">Fields Filled</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-2">
            <div className="text-lg font-bold text-gray-800">{totalFields}</div>
            <div className="text-[10px] text-gray-500">Total Fields</div>
          </div>
          <div className="bg-green-50 rounded-lg p-2">
            <div className="text-lg font-bold text-green-700">{highConfidence}</div>
            <div className="text-[10px] text-green-600">High Confidence</div>
          </div>
          <div className="bg-amber-50 rounded-lg p-2">
            <div className="text-lg font-bold text-amber-700">{physicianFields}</div>
            <div className="text-[10px] text-amber-600">Need Physician</div>
          </div>
        </div>
        {exportError && (
          <p className="text-xs text-red-600 mt-2 bg-red-50 p-2 rounded">
            Export failed: {exportError}
          </p>
        )}
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
        <button
          onClick={() => setActiveTab('form')}
          className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
            activeTab === 'form'
              ? 'bg-white text-gray-800 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Filled Form
        </button>
        <button
          onClick={() => setActiveTab('gaps')}
          className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
            activeTab === 'gaps'
              ? 'bg-white text-gray-800 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Gap Analysis ({gapAnalysis.length})
        </button>
      </div>

      {activeTab === 'form' && (
        <div className="space-y-4">
          {schema.sections.map((section) => (
            <div
              key={section.id}
              className="bg-white rounded-lg border border-gray-200 overflow-hidden"
            >
              <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
                <h3 className="text-xs font-bold text-primary uppercase tracking-wide">
                  {section.title}
                </h3>
              </div>
              <div className="divide-y divide-gray-100">
                {section.fields.map((field) => {
                  const data = filledFields[field.id] || {};
                  const showSources = expandedSources[field.id];

                  return (
                    <div key={field.id} className="px-4 py-3">
                      {/* Field header */}
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <label className="text-xs font-medium text-gray-600 leading-snug flex-1">
                          {field.label}
                        </label>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <ConfidenceBadge confidence={data.confidence} />
                          {field.requiresPhysicianReview && (
                            <span className="text-[10px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded border border-red-200 font-medium">
                              Physician
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Field value */}
                      <div className="mt-1">
                        {field.requiresPhysicianReview ? (
                          <div className="text-xs text-gray-400 italic bg-gray-50 rounded px-3 py-2 border border-dashed border-gray-300">
                            To be completed by examining physician
                          </div>
                        ) : field.type === 'checklist' ? (
                          <div className="space-y-1">
                            {field.options.map((option) => {
                              const checked =
                                Array.isArray(data.value) &&
                                data.value.includes(option);
                              return (
                                <label
                                  key={option}
                                  className={`flex items-start gap-2 text-xs rounded px-2 py-1 ${
                                    checked ? 'bg-blue-50 text-gray-800' : 'text-gray-400'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => {
                                      const current = Array.isArray(data.value)
                                        ? [...data.value]
                                        : [];
                                      const updated = checked
                                        ? current.filter((v) => v !== option)
                                        : [...current, option];
                                      updateFieldValue(field.id, updated);
                                    }}
                                    className="mt-0.5 rounded"
                                  />
                                  <span>{option}</span>
                                </label>
                              );
                            })}
                          </div>
                        ) : field.type === 'radio' ? (
                          <div className="space-y-1">
                            {field.options.map((option) => (
                              <label
                                key={option}
                                className={`flex items-start gap-2 text-xs rounded px-2 py-1 cursor-pointer ${
                                  data.value === option
                                    ? 'bg-blue-50 text-gray-800 font-medium'
                                    : 'text-gray-500 hover:bg-gray-50'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={field.id}
                                  checked={data.value === option}
                                  onChange={() => updateFieldValue(field.id, option)}
                                  className="mt-0.5"
                                />
                                <span>{option}</span>
                              </label>
                            ))}
                          </div>
                        ) : field.type === 'textarea' ? (
                          <textarea
                            value={data.value || ''}
                            onChange={(e) =>
                              updateFieldValue(field.id, e.target.value)
                            }
                            rows={3}
                            className="w-full text-xs border border-gray-200 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                          />
                        ) : (
                          <input
                            type={field.type === 'number' ? 'number' : 'text'}
                            value={data.value ?? ''}
                            onChange={(e) =>
                              updateFieldValue(
                                field.id,
                                field.type === 'number'
                                  ? e.target.value === ''
                                    ? null
                                    : Number(e.target.value)
                                  : e.target.value
                              )
                            }
                            className="w-full text-xs border border-gray-200 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                          />
                        )}
                      </div>

                      {/* Source citations */}
                      {data.sources?.length > 0 && (
                        <div className="mt-2">
                          <button
                            onClick={() => toggleSource(field.id)}
                            className="text-[10px] text-blue-600 hover:text-blue-800 font-medium"
                          >
                            {showSources
                              ? 'Hide sources'
                              : `View ${data.sources.length} source${data.sources.length > 1 ? 's' : ''}`}
                          </button>
                          {showSources && (
                            <div className="mt-1 space-y-1">
                              {data.sources.map((src, i) => (
                                <div
                                  key={i}
                                  className="bg-blue-50 border border-blue-100 rounded px-2 py-1.5 text-[10px] text-gray-600"
                                >
                                  {src.page && (
                                    <span className="font-semibold text-blue-700 mr-1">
                                      Page {src.page}:
                                    </span>
                                  )}
                                  <span className="italic">
                                    &ldquo;{src.excerpt}&rdquo;
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Reasoning */}
                      {data.reasoning && (
                        <p className="text-[10px] text-gray-400 mt-1">
                          {data.reasoning}
                        </p>
                      )}

                      {data.manuallyEdited && (
                        <span className="text-[10px] text-amber-600 mt-1 inline-block">
                          Manually edited
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'gaps' && (
        <div className="space-y-3">
          {gapAnalysis.length === 0 ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-800 text-center">
              No significant evidence gaps identified.
            </div>
          ) : (
            gapAnalysis.map((gap, i) => (
              <div
                key={i}
                className="bg-white rounded-lg border border-amber-200 p-4"
              >
                <div className="flex items-start gap-2">
                  <span className="text-amber-500 text-lg leading-none mt-0.5">!</span>
                  <div>
                    <h4 className="text-xs font-semibold text-gray-800">
                      {gap.fieldLabel}
                    </h4>
                    <p className="text-xs text-gray-600 mt-1">
                      <span className="font-medium">Missing:</span>{' '}
                      {gap.missingEvidence}
                    </p>
                    {gap.recommendation && (
                      <p className="text-xs text-blue-700 mt-1 bg-blue-50 rounded px-2 py-1">
                        <span className="font-medium">Recommendation:</span>{' '}
                        {gap.recommendation}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Bottom disclaimer */}
      <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
        <p className="text-xs text-red-700 font-medium">
          This output requires review and signature by a licensed physician before
          submission to the VA. AI-extracted values may contain errors.
        </p>
      </div>
    </div>
  );
}
