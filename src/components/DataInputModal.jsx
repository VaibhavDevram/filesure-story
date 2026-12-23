import React, { useState } from 'react';
import { X, Upload, Sparkles, AlertCircle, Database } from 'lucide-react';
import defaultData from '../data/filings.json';
import { generateLongDataset } from '../utils/analyzeFilings';

export default function DataInputModal({ isOpen, onClose, onApply }) {
  const [text, setText] = useState(JSON.stringify(defaultData, null, 2));

  if (!isOpen) return null;

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const applyPreset = (value) => {
    onApply(value);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-fade-in-up">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink-900">Load or test filing data</h3>
              <p className="text-xs text-ink-500">
                Paste JSON, upload a file, or try edge-case presets.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-500 hover:bg-slate-100 hover:text-ink-900"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Quick edge-case presets */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500 mb-2">
              Quick test presets
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => applyPreset(defaultData)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Tarangini (Default)
              </button>
              <button
                onClick={() => applyPreset('')}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50"
              >
                Empty input
              </button>
              <button
                onClick={() => applyPreset('{ "company": "Broken Ltd", filings: [bad json')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <AlertCircle className="h-3.5 w-3.5" />
                Wrong / invalid JSON
              </button>
              <button
                onClick={() => applyPreset(generateLongDataset())}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50"
              >
                Very long (18 yrs / 60+ filings)
              </button>
            </div>
          </div>

          {/* Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-ink-700">Raw JSON</label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700">
                <Upload className="h-3.5 w-3.5" />
                Upload .json file
                <input type="file" accept=".json,application/json" onChange={handleFile} className="hidden" />
              </label>
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={9}
              spellCheck={false}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-ink-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
              placeholder='{"company": "...", "filings": [...]}'
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              onClick={onClose}
              className="btn-soft rounded-full px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={() => applyPreset(text)}
              className="btn-electric rounded-full px-5 py-2 text-xs font-semibold"
            >
              Analyze JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
