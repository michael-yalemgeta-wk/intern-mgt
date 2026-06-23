'use client';

import { useState } from 'react';

interface ErrorAlertProps {
  error: string;
  technicalError?: string;
}

export default function ErrorAlert({ error, technicalError }: ErrorAlertProps) {
  const [showTechnical, setShowTechnical] = useState(false);

  return (
    <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl mb-4 text-xs animate-fade-in">
      <div className="font-semibold text-red-400 leading-relaxed">{error}</div>
      
      {technicalError && (
        <div className="mt-2.5 pt-2 border-t border-red-500/10">
          <button
            type="button"
            onClick={() => setShowTechnical(!showTechnical)}
            className="text-[9px] text-red-400/80 hover:text-red-300 underline font-bold tracking-wider uppercase cursor-pointer transition duration-150"
          >
            {showTechnical ? 'Hide Technical Details ▲' : 'Show Technical Details ▼'}
          </button>
          
          {showTechnical && (
            <pre className="mt-2 p-2 bg-[#09090e] border border-white/5 text-[9.5px] text-gray-400 rounded-lg overflow-x-auto font-mono max-h-36 leading-relaxed custom-scrollbar whitespace-pre-wrap break-all">
              {technicalError}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
