import React from 'react';
import {
  Menu,
  MessageSquare,
  Clock,
  Settings,
  Trash2,
  ArrowLeft,
  Grid3X3
} from 'lucide-react';
import { Prompt } from '../lib/api/services/openai.service';
import AIServiceSelect from './AIServiceSelect';

interface ChatHeaderProps {
  selectedPrompt: Prompt | null;
  onToggleSidebar: () => void;
  aiServiceType: number;
  onAIServiceChange: (type: number) => void;
  onClearChat: () => void;
  onBackToModules?: () => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  selectedPrompt,
  onToggleSidebar,
  aiServiceType,
  onAIServiceChange,
  onClearChat,
  onBackToModules
}) => {
  return (
    <div className="bg-white shadow-sm border-b border-slate-200 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={onToggleSidebar}
              className="p-2 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            
            {onBackToModules && (
              <button
                onClick={onBackToModules}
                className="p-2 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors flex items-center space-x-2"
                title="Back to modules"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="text-sm hidden sm:inline">Back to Modules</span>
              </button>
            )}
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-xl text-slate-900">
                {selectedPrompt ? selectedPrompt.title : 'Select a Module'}
              </h1>
              <p className="text-sm text-slate-500">
                {selectedPrompt ? `${selectedPrompt.category} • AI-powered assistant ready` : 'Choose from the sidebar to begin'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {/* AI Service Selector */}
          <div className="w-64">
            <AIServiceSelect
              value={aiServiceType}
              onChange={onAIServiceChange}
              disabled={!selectedPrompt}
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={onClearChat}
              className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
              title="Clear chat history"
            >
              <Trash2 className="w-5 h-5" />
            </button>
            <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
              <Clock className="w-5 h-5" />
            </button>
            <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatHeader;