
import React, { useMemo, useState } from 'react';
import type { ReviewFeedback, Severity } from '../types';
import { CopyIcon } from './icons/CopyIcon';

const CriticalIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
    </svg>
);

const WarningIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.22 3.008-1.742 3.008H4.42c-1.522 0-2.492-1.674-1.742-3.008l5.58-9.92zM10 13a1 1 0 110-2 1 1 0 010 2zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
    </svg>
);

const SuggestionIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
    </svg>
);


const severityConfig = {
    'Critical': {
      icon: <CriticalIcon />,
      bgColor: 'bg-feedback-critical/10',
      borderColor: 'border-feedback-critical/30',
      textColor: 'text-feedback-critical',
      title: 'Critical'
    },
    'Warning': {
      icon: <WarningIcon />,
      bgColor: 'bg-feedback-warning/10',
      borderColor: 'border-feedback-warning/30',
      textColor: 'text-feedback-warning',
      title: 'Warning'
    },
    'Suggestion': {
      icon: <SuggestionIcon />,
      bgColor: 'bg-feedback-suggestion/10',
      borderColor: 'border-feedback-suggestion/30',
      textColor: 'text-feedback-suggestion',
      title: 'Suggestion'
    },
};

const FeedbackItem: React.FC<{ item: ReviewFeedback }> = ({ item }) => {
    const config = severityConfig[item.severity] || severityConfig.Suggestion;
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(item.comment);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className={`border ${config.borderColor} ${config.bgColor} rounded-lg p-4 flex gap-4 transition-all hover:bg-white/10`}>
            <div className={`mt-1 ${config.textColor}`} aria-hidden="true">
                {config.icon}
            </div>
            <div className="flex-1">
                <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className={`font-semibold ${config.textColor}`}>{config.title}</span>
                    {item.lineNumber > 0 && 
                        <span className="text-xs font-mono bg-surface-main text-text-secondary px-2 py-1 rounded">
                            Line: {item.lineNumber}
                        </span>
                    }
                </div>
                <p className="text-text-secondary mt-1 text-sm">{item.comment}</p>
                <div className="mt-3">
                    <button onClick={handleCopy} className="flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary transition-colors">
                        <CopyIcon className="w-3.5 h-3.5" />
                        {copied ? 'Copied!' : 'Copy Comment'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export const ReviewOutput: React.FC<{ feedback: ReviewFeedback[] }> = ({ feedback }) => {
    const summary = useMemo(() => {
        return feedback.reduce((acc, item) => {
            acc[item.severity] = (acc[item.severity] || 0) + 1;
            return acc;
        }, {} as Record<Severity, number>);
    }, [feedback]);

  if (feedback.length === 0) {
    return null; // Don't render anything if there's no feedback yet (during initial load/streaming)
  }

  return (
    <div className="space-y-4 animate-fade-in">
        <div className="flex flex-wrap gap-4 text-sm border border-surface-border bg-black/10 p-3 rounded-lg">
            {(['Critical', 'Warning', 'Suggestion'] as Severity[]).map(severity => {
                 const count = summary[severity];
                 if (!count) return null;
                 const config = severityConfig[severity];
                 return (
                    <div key={severity} className="flex items-center gap-2">
                        <span className={config.textColor}>{config.icon}</span>
                        <span className="text-text-primary font-medium">{count} {severity}</span>
                    </div>
                );
            })}
        </div>
        <div className="space-y-3">
          {feedback.map((item, index) => (
            <FeedbackItem key={index} item={item} />
          ))}
        </div>
    </div>
  );
};

// Add a simple fade-in animation for when content appears
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
    }
    .animate-fade-in {
        animation: fadeIn 0.5s ease-out forwards;
    }
`;
document.head.append(style);
