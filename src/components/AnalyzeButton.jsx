import useStore from '../lib/store';
import { analyzeRecords } from '../lib/analyzeRecords';

export default function AnalyzeButton() {
  const apiKey = useStore((s) => s.apiKey);
  const extractedDocuments = useStore((s) => s.extractedDocuments);
  const selectedDbqType = useStore((s) => s.selectedDbqType);
  const analysisStatus = useStore((s) => s.analysisStatus);
  const analysisProgress = useStore((s) => s.analysisProgress);
  const setAnalysisStatus = useStore((s) => s.setAnalysisStatus);
  const setAnalysisProgress = useStore((s) => s.setAnalysisProgress);
  const setAnalysisError = useStore((s) => s.setAnalysisError);
  const setFilledFields = useStore((s) => s.setFilledFields);
  const setGapAnalysis = useStore((s) => s.setGapAnalysis);

  const canAnalyze =
    apiKey &&
    extractedDocuments.length > 0 &&
    selectedDbqType &&
    analysisStatus !== 'analyzing';

  const missingItems = [];
  if (!apiKey) missingItems.push('API key');
  if (extractedDocuments.length === 0) missingItems.push('uploaded documents');
  if (!selectedDbqType) missingItems.push('DBQ type');

  async function handleAnalyze() {
    setAnalysisStatus('analyzing');
    setAnalysisError(null);

    try {
      const result = await analyzeRecords({
        apiKey,
        documents: extractedDocuments,
        dbqType: selectedDbqType,
        onProgress: setAnalysisProgress,
      });

      setFilledFields(result.filledFields || {});
      setGapAnalysis(result.gapAnalysis || []);
      setAnalysisStatus('complete');
      setAnalysisProgress('');
    } catch (err) {
      setAnalysisStatus('error');
      setAnalysisError(err.message);
      setAnalysisProgress('');
    }
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <button
        onClick={handleAnalyze}
        disabled={!canAnalyze}
        className={`w-full py-3 px-4 rounded-lg font-medium text-sm transition-all
          ${
            canAnalyze
              ? 'bg-primary text-white hover:bg-primary-light shadow-sm hover:shadow'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
      >
        {analysisStatus === 'analyzing' ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Analyzing Records...
          </span>
        ) : (
          'Analyze Records & Fill DBQ'
        )}
      </button>

      {analysisStatus === 'analyzing' && analysisProgress && (
        <p className="text-xs text-blue-600 mt-2 text-center">{analysisProgress}</p>
      )}

      {missingItems.length > 0 && analysisStatus !== 'analyzing' && (
        <p className="text-xs text-gray-400 mt-2 text-center">
          Still needed: {missingItems.join(', ')}
        </p>
      )}

      {analysisStatus === 'error' && (
        <p className="text-xs text-red-600 mt-2 bg-red-50 p-2 rounded text-center">
          {useStore.getState().analysisError}
        </p>
      )}
    </div>
  );
}
