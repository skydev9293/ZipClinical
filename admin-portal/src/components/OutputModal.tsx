import React, { useEffect } from 'react';
import { X, FileText, Calendar, Clock, DollarSign, BarChart3, Cpu } from 'lucide-react';
import SimpleMarkdownRenderer from './SimpleMarkdownRenderer';

interface UserUsageHistory {
  id: string;
  promptId: string;
  promptTitle: string;
  category: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost: number;
  responseTime: number;
  createdAt: string;
  model: string;
  outputContet: string; // Note: keeping the typo from API
  prompt: {
    title: string;
    category: string;
  };
}

interface OutputModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: UserUsageHistory | null;
}

const OutputModal: React.FC<OutputModalProps> = ({ isOpen, onClose, item }) => {
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !item) return null;

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'SOAP_NOTES': return 'bg-blue-100 text-blue-800';
      case 'BILLING_CODING': return 'bg-green-100 text-green-800';
      case 'DIAGNOSTIC_ASSISTANT': return 'bg-purple-100 text-purple-800';
      case 'TELEMEDICINE': return 'bg-orange-100 text-orange-800';
      case 'URGENT_CARE': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getModelColor = (model: string) => {
    switch (model.toLowerCase()) {
      case 'gpt-4o': return 'bg-blue-100 text-blue-800';
      case 'gpt-4': return 'bg-indigo-100 text-indigo-800';
      case 'gpt-3.5-turbo': return 'bg-cyan-100 text-cyan-800';
      case 'deepseek-reasoner': return 'bg-purple-100 text-purple-800';
      case 'claude-3': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div 
        className="flex items-center justify-center min-h-full p-4 text-center"
        onClick={handleBackdropClick}
      >
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
        
        <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <FileText className="h-6 w-6 text-gray-400" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {item.prompt.title}
                </h3>
                <p className="text-sm text-gray-500">Output Content</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors duration-150"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Metadata */}
          <div className="p-6 bg-gray-50 border-b border-gray-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center space-x-2">
                <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(item.prompt.category)}`}>
                  {item.prompt.category.replace('_', ' ')}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Cpu className="h-4 w-4 text-gray-400" />
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getModelColor(item.model)}`}>
                  {item.model}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <BarChart3 className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600">
                  {item.totalTokens.toLocaleString()} tokens
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <DollarSign className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600">
                  ${item.cost.toFixed(4)}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-3">
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600">
                  {(item.responseTime / 1000).toFixed(1)}s
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600">
                  {new Date(item.createdAt).toLocaleDateString()} {new Date(item.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <div className="text-sm text-gray-600">
                In: {item.inputTokens.toLocaleString()} | Out: {item.outputTokens.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[60vh]">
            <SimpleMarkdownRenderer content={item.outputContet} />
          </div>

          {/* Footer */}
          <div className="flex justify-end p-6 border-t border-gray-200 bg-gray-50">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors duration-150"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OutputModal;