import React from 'react';
import {
  Menu,
  MessageSquare,
  Clock,
  Settings,
  Trash2
} from 'lucide-react';
import { Prompt } from '../lib/api/services/openai.service';
import AIServiceSelect from './AIServiceSelect';

interface ChatHeaderProps {
  selectedPrompt: Prompt | null;
  onToggleSidebar: () => void;
  aiServiceType: number;
  onAIServiceChange: (type: number) => void;
  onClearChat: () => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  selectedPrompt,
  onToggleSidebar,
  aiServiceType,
  onAIServiceChange,
  onClearChat
}) => {
  return (
    <div className="bg-white shadow-sm border-b border-slate-200 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={onToggleSidebar}
            className="p-2 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-xl flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-semibold text-slate-900">
                {selectedPrompt ? selectedPrompt.title : 'Select a Module'}
              </h1>
              <p className="text-sm text-slate-500">
                {selectedPrompt ? 'AI-powered assistant ready' : 'Choose from the sidebar to begin'}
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