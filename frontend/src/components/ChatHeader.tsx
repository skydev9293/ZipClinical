import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  MessageSquare,
  Clock,
  Settings,
  Trash2,
  ArrowLeft,
  Grid3X3,
  LogOut,
  User,
  ChevronDown,
  Eye,
  EyeOff,
  X,
  TrendingUp
} from 'lucide-react';
import { Prompt, PromptTreeNode } from '../lib/api/services/openai.service';
import { authService } from '../lib/api/services/auth.service';
import AIServiceSelect from './AIServiceSelect';

interface CategoryVisibility {
  [key: string]: boolean;
}

interface ChatHeaderProps {
  selectedPrompt: Prompt | null;
  onToggleSidebar: () => void;
  aiServiceType: number;
  onAIServiceChange: (type: number) => void;
  onClearChat: () => void;
  onBackToModules?: () => void;
  promptCategories?: PromptTreeNode[];
  selectedCategory?: string | null;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  selectedPrompt,
  onToggleSidebar,
  aiServiceType,
  onAIServiceChange,
  onClearChat,
  onBackToModules,
  promptCategories = [],
  selectedCategory
}) => {
  const [showSettingsDropdown, setShowSettingsDropdown] = useState(false);
  const [showCategorySettings, setShowCategorySettings] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isClient, setIsClient] = useState(false);
  const [categoryVisibility, setCategoryVisibility] = useState<CategoryVisibility>({});
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Initialize client-side data and close dropdown when clicking outside
  useEffect(() => {
    setIsClient(true);
    setCurrentUser(authService.getCurrentUserFromStorage());

    // Load category visibility settings
    const savedVisibility = localStorage.getItem('categoryVisibility');
    if (savedVisibility) {
      setCategoryVisibility(JSON.parse(savedVisibility));
    } else {
      const defaultVisibility: CategoryVisibility = {};
      promptCategories.forEach(category => {
        defaultVisibility[category.category] = true;
      });
      setCategoryVisibility(defaultVisibility);
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowSettingsDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [promptCategories]);

  const handleLogout = async () => {
    try {
      await authService.signOut();
      // Redirect to login page
      window.location.href = '/';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const saveCategoryVisibility = (newVisibility: CategoryVisibility) => {
    setCategoryVisibility(newVisibility);
    localStorage.setItem('categoryVisibility', JSON.stringify(newVisibility));
  };

  const toggleCategoryVisibility = (categoryName: string) => {
    const newVisibility = {
      ...categoryVisibility,
      [categoryName]: !categoryVisibility[categoryName]
    };
    saveCategoryVisibility(newVisibility);
  };

  const formatCategoryName = (category: string) => {
    return category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  // Get total modules and sort by popularity (usage count)
  const getTotalModules = () => {
    return promptCategories.reduce((total, category) => total + category.prompts.length, 0);
  };

  const getSortedCategories = () => {
    return [...promptCategories].sort((a, b) => {
      const aTotal = a.prompts.reduce((sum, prompt) => sum + prompt.usageCount, 0);
      const bTotal = b.prompts.reduce((sum, prompt) => sum + prompt.usageCount, 0);
      return bTotal - aTotal; // Sort by popularity (highest usage first)
    });
  };

  const currentCategoryInfo = selectedCategory 
    ? promptCategories.find(cat => cat.category === selectedCategory)
    : null;

  const moduleCount = currentCategoryInfo ? currentCategoryInfo.prompts.length : getTotalModules();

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
              <div className="flex items-center space-x-2">
                <h1 className="font-bold text-xl text-slate-900">
                  {selectedPrompt ? selectedPrompt.title : 'Select a Module'}
                </h1>
                {selectedCategory && (
                  <div className="flex items-center space-x-1 text-sm text-slate-500">
                    <TrendingUp className="w-4 h-4" />
                    <span>{moduleCount} modules</span>
                  </div>
                )}
              </div>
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
            
            {/* Settings Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setShowSettingsDropdown(!showSettingsDropdown)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors flex items-center space-x-1"
              >
                <Settings className="w-5 h-5" />
                <ChevronDown className={`w-3 h-3 transition-transform ${showSettingsDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {showSettingsDropdown && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50">
                  {/* User Info */}
                  <div className="px-4 py-3 border-b border-slate-100">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {isClient && currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Healthcare Professional'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {currentUser?.email || 'Premium Access'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Menu Items */}
                  <div className="py-1">
                    <button
                      onClick={() => {
                        setShowCategorySettings(true);
                        setShowSettingsDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center space-x-3"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Category Settings</span>
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-red-50 hover:text-red-600 transition-colors flex items-center space-x-3"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Category Settings Modal */}
      {showCategorySettings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900">Category Settings</h2>
              <button 
                onClick={() => setShowCategorySettings(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <p className="text-sm text-slate-600 mb-4">
                Choose which categories to show in your sidebar (sorted by popularity):
              </p>
              
              {getSortedCategories().map((category) => (
                <div key={category.category} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-slate-600" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-slate-900">
                        {formatCategoryName(category.category)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {category.prompts.length} modules • {category.prompts.reduce((sum, p) => sum + p.usageCount, 0)} total uses
                      </p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => toggleCategoryVisibility(category.category)}
                    className={`p-2 rounded-lg transition-colors ${
                      categoryVisibility[category.category] !== false
                        ? 'text-green-600 hover:bg-green-50'
                        : 'text-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    {categoryVisibility[category.category] !== false ? (
                      <Eye className="w-5 h-5" />
                    ) : (
                      <EyeOff className="w-5 h-5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
            
            <div className="mt-6 flex justify-end">
              <button 
                onClick={() => setShowCategorySettings(false)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatHeader;