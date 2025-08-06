
import React, { useState, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { CodeInput } from './components/CodeInput';
import { ReviewOutput } from './components/ReviewOutput';
import { Spinner } from './components/Spinner';
import { ErrorMessage } from './components/ErrorMessage';
import { SparklesIcon } from './components/icons/SparklesIcon';
import { reviewCode } from './services/geminiService';
import type { ReviewFeedback } from './types';
import { ExampleSnippets } from './components/ExampleSnippets';

const App: React.FC = () => {
  const [code, setCode] = useState<string>('');
  const [review, setReview] = useState<ReviewFeedback[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);

  useEffect(() => {
    // Stop loading indicator when streaming is finished
    if (!isStreaming && isLoading) {
      setIsLoading(false);
    }
  }, [isStreaming, isLoading]);

  const handleReview = useCallback(async () => {
    if (!code.trim()) {
      setError("Please enter some code to review.");
      return;
    }
    setIsLoading(true);
    setIsStreaming(true);
    setError(null);
    setReview([]); // Reset review for streaming

    try {
      const stream = reviewCode(code);
      for await (const feedbackItem of stream) {
        setReview(prev => [...(prev || []), feedbackItem]);
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unknown error occurred. Please check the console.");
    } finally {
      setIsStreaming(false);
    }
  }, [code]);
  
  const handleCodeChange = (newCode: string) => {
    setCode(newCode);
    if(error) {
        setError(null);
    }
  };
  
  const handleSelectExample = (exampleCode: string) => {
    setCode(exampleCode);
    setReview(null);
    setError(null);
  };

  return (
    <>
      <Header />
      <main className="flex-grow flex flex-col lg:flex-row gap-4 p-4 lg:gap-6 lg:p-6">
        <div className="flex flex-col gap-4 lg:w-1/2">
          <ExampleSnippets onSelect={handleSelectExample} />
          <CodeInput value={code} onChange={handleCodeChange} />
          <button
            onClick={handleReview}
            disabled={isLoading || !code.trim()}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-brand-secondary to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold rounded-lg shadow-lg transition-all duration-300 disabled:bg-surface-border disabled:from-surface-border disabled:to-gray-600 disabled:cursor-not-allowed disabled:text-text-placeholder focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-surface-main focus:ring-brand-secondary"
          >
            {isLoading ? (
              <>
                <Spinner />
                Analyzing...
              </>
            ) : (
              <>
                <SparklesIcon />
                Review Code
              </>
            )}
          </button>
        </div>

        <div className="bg-surface-secondary rounded-lg shadow-2xl flex flex-col p-4 md:p-6 lg:w-1/2 min-h-[400px] lg:min-h-0">
          <h2 className="text-xl font-bold mb-4 text-text-primary border-b border-surface-border pb-3">Review Feedback</h2>
          <div className="flex-grow overflow-y-auto pr-2 -mr-4 custom-scrollbar">
            {(isLoading && (!review || review.length === 0)) && (
              <div className="flex justify-center items-center h-full">
                <div className="text-center">
                  <Spinner size="lg" />
                  <p className="mt-4 text-text-secondary">Gemini is thinking...</p>
                </div>
              </div>
            )}
            {error && <ErrorMessage message={error} />}
            {review && <ReviewOutput feedback={review} />}
            
            {!isLoading && !error && !review && (
                <div className="flex flex-col items-center justify-center h-full text-center text-text-placeholder p-4">
                    <SparklesIcon className="w-16 h-16 mb-4" />
                    <h3 className="text-lg font-semibold text-text-secondary">Ready for your code</h3>
                    <p>Paste your code on the left and click "Review Code" to get started.</p>
                </div>
            )}
             {!isLoading && !error && review?.length === 0 && (
                 <div className="flex flex-col items-center justify-center h-full text-center text-text-placeholder p-4">
                    <h3 className="text-lg font-semibold text-text-secondary">No issues found!</h3>
                    <p>Gemini reviewed the code and found no specific issues to report.</p>
                </div>
             )}
          </div>
        </div>
      </main>
    </>
  );
};

export default App;
