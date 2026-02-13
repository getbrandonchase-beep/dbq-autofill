import useStore from './lib/store';
import Header from './components/Header';
import ApiKeyInput from './components/ApiKeyInput';
import FileUpload from './components/FileUpload';
import DbqSelector from './components/DbqSelector';
import AnalyzeButton from './components/AnalyzeButton';
import FilledFormView from './components/FilledFormView';

function App() {
  const analysisStatus = useStore((s) => s.analysisStatus);
  const apiKey = useStore((s) => s.apiKey);
  const extractedDocuments = useStore((s) => s.extractedDocuments);
  const selectedDbqType = useStore((s) => s.selectedDbqType);

  const showResults = analysisStatus === 'complete';

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        {/* Disclaimer banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-6">
          <p className="text-xs text-amber-800 text-center">
            <strong>Prototype Disclaimer:</strong> This tool is a demonstration
            of AI-assisted DBQ completion. All output must be reviewed, verified,
            and signed by a licensed physician. Do not submit auto-filled forms
            without professional medical review. No patient data is stored.
          </p>
        </div>

        {showResults ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <FilledFormView />
            </div>
            <div className="space-y-4">
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">
                  Uploaded Records
                </h3>
                <UploadedFilesSummary />
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">
                  How It Works
                </h3>
                <ol className="text-xs text-gray-600 space-y-1.5 list-decimal list-inside">
                  <li>PDF text was extracted from your medical records</li>
                  <li>AI analyzed the text against DBQ field requirements</li>
                  <li>Fields were filled with confidence-rated values</li>
                  <li>Source citations link each value to the record</li>
                  <li>Gaps were identified where evidence is insufficient</li>
                </ol>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-gray-800">
                Auto-Fill a VA Disability Benefits Questionnaire
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Upload medical records, select a DBQ type, and let AI extract
                the relevant information.
              </p>
            </div>

            <div className="flex items-center justify-center gap-8 mb-4">
              <StepIndicator step={1} label="API Key" done={!!apiKey} />
              <StepIndicator step={2} label="Upload" done={extractedDocuments.length > 0} />
              <StepIndicator step={3} label="Select DBQ" done={!!selectedDbqType} />
              <StepIndicator step={4} label="Analyze" done={false} />
            </div>

            <ApiKeyInput />
            <FileUpload />
            <DbqSelector />
            <AnalyzeButton />
          </div>
        )}
      </main>

      <footer className="border-t border-gray-200 py-3 text-center">
        <p className="text-xs text-gray-400">
          DBQ Auto-Fill Prototype &middot; Not for clinical use &middot;
          Requires licensed physician review
        </p>
      </footer>
    </div>
  );
}

function StepIndicator({ step, label, done }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
          ${done ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'}`}
      >
        {done ? '\u2713' : step}
      </div>
      <span className={`text-xs ${done ? 'text-green-700 font-medium' : 'text-gray-500'}`}>
        {label}
      </span>
    </div>
  );
}

function UploadedFilesSummary() {
  const extractedDocuments = useStore((s) => s.extractedDocuments);
  return (
    <div className="space-y-1.5">
      {extractedDocuments.map((doc) => (
        <div key={doc.fileName} className="text-xs text-gray-600 bg-gray-50 rounded px-2 py-1.5">
          <span className="font-medium">{doc.fileName}</span>
          <span className="text-gray-400 ml-1">
            ({doc.totalPages} pages)
          </span>
        </div>
      ))}
    </div>
  );
}

export default App;
