"use client"

import React from 'react';
import {
  X,
  ChevronRight,
  Sparkles,
  User,
  LogOut
} from 'lucide-react';
import { Prompt, PromptTreeNode } from '../lib/api/services/openai.service';

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  selectedPrompt: Prompt | null;
  promptCategories: PromptTreeNode[];
  isLoading: boolean;
  error: string | null;
  setError: (error: string | null) => void;
  onPromptSelection: (promptId: string) => Promise<void>;
}

const Sidebar: React.FC<SidebarProps> = ({
  sidebarOpen,
  setSidebarOpen,
  selectedPrompt,
  promptCategories,
  isLoading,
  error,
  setError,
  onPromptSelection
}) => {
  return (
    <div className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 bg-white shadow-xl border-r border-slate-200 flex flex-col overflow-hidden`}>
      <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-blue-600 to-purple-600">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">AI Assistant</h1>
            <p className="text-blue-100 text-sm">Choose your module</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          promptCategories.map((category, categoryIndex) => (
            <div key={categoryIndex} className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wider px-2">
                {category.category}
              </h3>
              <div className="space-y-1">
                {category.prompts.map((prompt) => (
                  <button
                    key={prompt.id}
                    onClick={() => onPromptSelection(prompt.id)}
                    className={`w-full text-left p-3 rounded-xl transition-all duration-200 group ${selectedPrompt?.id === prompt.id
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <h4 className={`font-medium text-sm mb-1 truncate ${selectedPrompt?.id === prompt.id ? 'text-white' : 'text-slate-900'
                          }`}>
                          {prompt.title}
                        </h4>
                        {prompt.description && (
                          <p className={`text-xs line-clamp-2 ${selectedPrompt?.id === prompt.id ? 'text-blue-100' : 'text-slate-500'
                            }`}>
                            {prompt.description}
                          </p>
                        )}
                        <div className="flex items-center mt-2 space-x-2">
                          <span className={`text-xs px-2 py-1 rounded-full ${selectedPrompt?.id === prompt.id
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-200 text-slate-600'
                            }`}>
                            v{prompt.version}
                          </span>
                          <span className={`text-xs ${selectedPrompt?.id === prompt.id ? 'text-blue-100' : 'text-slate-400'
                            }`}>
                            {prompt.usageCount} uses
                          </span>
                        </div>
                      </div>
                      <ChevronRight className={`w-4 h-4 transition-transform ${selectedPrompt?.id === prompt.id ? 'text-white rotate-90' : 'text-slate-400 group-hover:translate-x-1'
                        }`} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-slate-200 bg-slate-50">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-900">John Doe</p>
            <p className="text-xs text-slate-500">Premium Plan</p>
          </div>
          <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;