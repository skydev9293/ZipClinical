import React from 'react';
import { Brain, Loader2 } from 'lucide-react';

const CodeExtractionLoader: React.FC = () => {
  return (
    <div className="mt-6 p-4 bg-blue-50 border-2 border-blue-200 rounded-xl shadow-sm">
      <div className="flex items-center justify-center space-x-3">
        <div className="relative">
          <Brain className="w-6 h-6 text-blue-600" />
          <Loader2 className="w-3 h-3 text-blue-400 absolute -top-1 -right-1 animate-spin" />
        </div>
        <div className="text-center">
          <h3 className="text-lg font-semibold text-blue-900 mb-1">
            Extracting Medical Codes
          </h3>
          <div className="flex items-center space-x-2 text-sm text-blue-700">
            <span>AI is analyzing content for ICD-10, CPT, and E/M codes</span>
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Progress bars showing different types being processed */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center space-x-3">
          <span className="text-xs font-medium text-blue-800 w-16">ICD-10</span>
          <div className="flex-1 bg-blue-200 rounded-full h-2">
            <div className="bg-blue-500 h-2 rounded-full animate-pulse" style={{ width: '60%' }}></div>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <span className="text-xs font-medium text-green-800 w-16">CPT</span>
          <div className="flex-1 bg-green-200 rounded-full h-2">
            <div className="bg-green-500 h-2 rounded-full animate-pulse" style={{ width: '40%', animationDelay: '0.5s' }}></div>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <span className="text-xs font-medium text-purple-800 w-16">E/M</span>
          <div className="flex-1 bg-purple-200 rounded-full h-2">
            <div className="bg-purple-500 h-2 rounded-full animate-pulse" style={{ width: '80%', animationDelay: '1s' }}></div>
          </div>
        </div>
      </div>
      
      <div className="mt-3 text-xs text-blue-600 text-center">
        This usually takes 2-3 seconds...
      </div>
    </div>
  );
};

export default CodeExtractionLoader; 