import { useState } from 'react';
import useStore from '../lib/store';

export default function ApiKeyInput() {
  const apiKey = useStore((s) => s.apiKey);
  const setApiKey = useStore((s) => s.setApiKey);
  const [visible, setVisible] = useState(false);

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Anthropic API Key
      </label>
      <p className="text-xs text-gray-500 mb-2">
        Required for AI analysis. Your key is used only in-memory and never stored.
      </p>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type={visible ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-ant-..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary pr-16"
          />
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-700"
          >
            {visible ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>
      {apiKey && (
        <p className="text-xs text-green-600 mt-1">Key provided</p>
      )}
    </div>
  );
}
