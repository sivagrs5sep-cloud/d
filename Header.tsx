
import React from 'react';
import { CodeIcon } from './icons/CodeIcon';

export const Header: React.FC = () => {
  return (
    <header className="bg-surface-secondary/50 backdrop-blur-sm border-b border-surface-border sticky top-0 z-10">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-4">
        <CodeIcon />
        <div>
            <h1 className="text-xl md:text-2xl font-bold text-text-primary tracking-tight">
            AI Code Reviewer
            </h1>
            <p className="text-xs text-text-secondary">Instant feedback powered by Google Gemini</p>
        </div>
      </div>
    </header>
  );
};
