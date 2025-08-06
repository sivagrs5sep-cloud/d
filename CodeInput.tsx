
import React, { useState } from 'react';
import { CopyIcon } from './icons/CopyIcon';

interface CodeInputProps {
  value: string;
  onChange: (value: string) => void;
}

export const CodeInput: React.FC<CodeInputProps> = ({ value, onChange }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-surface-secondary rounded-lg shadow-2xl flex-grow flex flex-col">
       <div className="flex-shrink-0 p-3 bg-black/20 rounded-t-lg border-b border-surface-border flex justify-between items-center">
          <h2 className="text-lg font-semibold text-text-primary">Your Code</h2>
           <button
            onClick={handleCopy}
            disabled={!value}
            className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-md bg-surface-main hover:bg-surface-border disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
            <CopyIcon className="w-4 h-4" />
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste your code here, or select an example above."
        className="w-full flex-grow p-4 bg-transparent text-text-secondary font-mono text-sm resize-none focus:outline-none placeholder-text-placeholder"
        spellCheck="false"
        aria-label="Code Input Area"
      />
    </div>
  );
};
