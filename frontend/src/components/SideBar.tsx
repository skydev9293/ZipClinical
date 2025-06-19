import React, { useState } from 'react';
import {
  Sparkles,
  ChevronRight,
  ChevronDown,
  User,
  LogOut,
  Folder,
  FolderOpen,
  Crown,
  MessageCircle
} from 'lucide-react';
import { Prompt, PromptTreeNode } from '../lib/api/services/openai.service';
import { ConversationHistoryManager } from '../lib/utils/conversationHistory';

interface SidebarProps {
  sidebarOpen: boolean;
  selectedPrompt: Prompt | null;
  promptCategories: PromptTreeNode[];
  isLoading: boolean;
  onPromptSelection: (promptId: string) => Promise<void>;
}

const Sidebar: React.FC<SidebarProps> = ({
  sidebarOpen,
  selectedPrompt,
  promptCategories,
  isLoading,
  onPromptSelection
}) => {
  // Track which categories are expanded - only first category starts open
  const [expandedCategories, setExpandedCategories] = useState<Set<number>>(
    new Set([0]) // Only first category (index 0) starts expanded
  );

  const toggleCategory = (categoryIndex: number) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryIndex)) {
      newExpanded.delete(categoryIndex);
    } else {
      newExpanded.add(categoryIndex);
    }
    setExpandedCategories(newExpanded);
  };

  const getSortedPrompts = (prompts: Array<Pick<Prompt, 'id' | 'title' | 'description' | 'tags' | 'version' | 'usageCount'>>) => {
    return [...prompts].sort((a, b) => b.usageCount - a.usageCount);
  };

  return (
    <div className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 bg-white shadow-xl border-r border-slate-200 flex flex-col overflow-hidden`}>
      <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-blue-600 to-purple-600">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center bg-white">
            <img 
              src="/logo.jpeg" 
              alt="Company Logo" 
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">AI Assistant</h1>
            <p className="text-blue-100 text-sm">Choose your module</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="space-y-3">
            {promptCategories.map((category, categoryIndex) => {
              const isExpanded = expandedCategories.has(categoryIndex);
              const sortedPrompts = getSortedPrompts(category.prompts);
              const hasSelectedPrompt = sortedPrompts.some(prompt => selectedPrompt?.id === prompt.id);
              
              return (
                <div key={categoryIndex} className="bg-slate-50 rounded-xl overflow-hidden border border-slate-200">
                  {/* Category Header */}
                  <button
                    onClick={() => toggleCategory(categoryIndex)}
                    className={`w-full p-4 text-left transition-all duration-200 hover:bg-slate-100 ${
                      hasSelectedPrompt ? 'bg-blue-50 border-b border-blue-200' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                          hasSelectedPrompt 
                            ? 'bg-blue-500 text-white' 
                            : 'bg-slate-200 text-slate-600'
                        }`}>
                          {isExpanded ? (
                            <FolderOpen className="w-4 h-4" />
                          ) : (
                            <Folder className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <h3 className={`font-semibold text-sm ${
                            hasSelectedPrompt ? 'text-blue-900' : 'text-slate-700'
                          }`}>
                            {category.category}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {category.prompts.length} {category.prompts.length === 1 ? 'module' : 'modules'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {hasSelectedPrompt && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        )}
                        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`} />
                      </div>
                    </div>
                  </button>

                  {/* Category Content */}
                  <div className={`transition-all duration-300 ease-in-out ${
                    isExpanded ? 'max-h-screen opacity-100' : 'max-h-0 opacity-0'
                  } overflow-hidden`}>
                    <div className="p-2 space-y-1 bg-white">
                      {sortedPrompts.map((prompt, promptIndex) => {
                        const conversationSummary = ConversationHistoryManager.getConversationSummary(prompt.id);
                        const hasConversation = conversationSummary.messageCount > 0;
                        
                        return (
                        <button
                          key={prompt.id}
                          onClick={() => onPromptSelection(prompt.id)}
                          className={`w-full text-left p-3 rounded-lg transition-all duration-200 group ${
                            selectedPrompt?.id === prompt.id
                              ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-md scale-[1.02]'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 hover:shadow-sm'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2 mb-1">
                                <h4 className={`font-medium text-sm truncate ${
                                  selectedPrompt?.id === prompt.id ? 'text-white' : 'text-slate-900'
                                }`}>
                                  {prompt.title}
                                </h4>
                                {hasConversation && (
                                  <div title={`${conversationSummary.messageCount} messages`}>
                                    <MessageCircle className={`w-4 h-4 ${
                                      selectedPrompt?.id === prompt.id
                                        ? 'text-green-300'
                                        : 'text-green-500'
                                    }`} />
                                  </div>
                                )}
                                {promptIndex === 0 && prompt.usageCount > 0 && (
                                  <Crown className={`w-6 h-6 ${
                                    selectedPrompt?.id === prompt.id
                                      ? 'text-yellow-300'
                                      : 'text-yellow-500'
                                  }`} />
                                )}
                              </div>
                              {prompt.description && (
                                <p className={`text-xs line-clamp-2 mb-2 ${
                                  selectedPrompt?.id === prompt.id ? 'text-blue-100' : 'text-slate-500'
                                }`}>
                                  {prompt.description}
                                </p>
                              )}
                              <div className="flex items-center space-x-2">
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                                  selectedPrompt?.id === prompt.id
                                    ? 'bg-white/20 text-white'
                                    : 'bg-slate-200 text-slate-600'
                                }`}>
                                  v{prompt.version}
                                </span>
                                <span className={`text-xs font-medium ${
                                  selectedPrompt?.id === prompt.id ? 'text-blue-100' : 'text-slate-600'
                                }`}>
                                  {prompt.usageCount} uses
                                </span>
                              </div>
                            </div>
                            <ChevronRight className={`w-4 h-4 transition-all duration-200 ${
                              selectedPrompt?.id === prompt.id 
                                ? 'text-white rotate-90' 
                                : 'text-slate-400 group-hover:translate-x-1'
                            }`} />
                          </div>
                        </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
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