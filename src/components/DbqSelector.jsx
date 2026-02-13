import useStore from '../lib/store';
import { schemaList } from '../schemas/index.js';

export default function DbqSelector() {
  const selectedDbqType = useStore((s) => s.selectedDbqType);
  const setSelectedDbqType = useStore((s) => s.setSelectedDbqType);

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">
        Select DBQ Type
      </h3>
      <div className="space-y-2">
        {schemaList.map((schema) => (
          <button
            key={schema.id}
            onClick={() => setSelectedDbqType(schema.id)}
            className={`w-full text-left px-4 py-3 rounded-lg border transition-all text-sm
              ${
                selectedDbqType === schema.id
                  ? 'border-primary bg-blue-50 text-primary font-medium shadow-sm'
                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-gray-700'
              }`}
          >
            <span className="font-medium">{schema.title}</span>
            <br />
            <span className="text-xs text-gray-500">{schema.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
