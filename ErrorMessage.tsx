
import React from 'react';

interface ErrorMessageProps {
  message: string;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({ message }) => {
  return (
    <div className="bg-feedback-critical/20 border border-feedback-critical/50 text-red-400 px-4 py-3 rounded-lg" role="alert">
      <strong className="font-bold">An error occurred:</strong>
      <span className="block sm:inline ml-2">{message}</span>
    </div>
  );
};
