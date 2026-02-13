import useStore from '../lib/store';

export default function Header() {
  const reset = useStore((s) => s.reset);
  const analysisStatus = useStore((s) => s.analysisStatus);

  return (
    <header className="bg-primary text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center font-bold text-lg">
            DBQ
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">DBQ Auto-Fill</h1>
            <p className="text-xs text-blue-200">Veterans Benefits Prototype</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs bg-amber-600/80 px-2 py-1 rounded font-medium">
            PROTOTYPE — NOT FOR CLINICAL USE
          </span>
          {analysisStatus !== 'idle' && (
            <button
              onClick={reset}
              className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded transition-colors"
            >
              Start Over
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
