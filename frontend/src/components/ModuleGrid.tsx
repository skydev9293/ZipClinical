import React, { useState } from 'react';
import {
  Play,
  Star,
  Clock,
  MessageCircle,
  Crown,
  TrendingUp,
  ChevronRight,
  Zap,
  Users,
  BarChart3,
  Settings,
  Eye,
  EyeOff,
  X
} from 'lucide-react';
import { PromptTreeNode, Prompt } from '../lib/api/services/openai.service';
import { ConversationHistoryManager } from '../lib/utils/conversationHistory';
import ProfileDropdown from './ProfileDropdown';

interface CategoryVisibility {
  [key: string]: boolean;
}

interface ModuleGridProps {
  selectedCategory: string | null;
  promptCategories: PromptTreeNode[];
  selectedPrompt: Prompt | null;
  onModuleSelect: (promptId: string) => void;
  categoryVisibility: CategoryVisibility;
  toggleCategoryVisibility: (categoryName: string) => void;
}

const ModuleGrid: React.FC<ModuleGridProps> = ({
  selectedCategory,
  promptCategories,
  selectedPrompt,
  onModuleSelect,
  categoryVisibility,
  toggleCategoryVisibility
}) => {
  const [showCategorySettings, setShowCategorySettings] = useState(false);

  if (!selectedCategory) {
    return (
      <div className="flex-1 bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center max-w-md px-8">
          <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <BarChart3 className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-3">
            Welcome to ZipClinical
          </h2>
          <p className="text-slate-600 text-lg leading-relaxed">
            Clinically engineered tools that combine AI, evidence-based medicine, and real-world healthcare insight.
          </p>
          <div className="mt-6 p-4 bg-white rounded-lg shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500">
              💡 <strong>Tip:</strong> Use the sidebar to explore modules tailored to specific healthcare workflows.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Find the selected category's modules
  const categoryData = promptCategories.find(cat => cat.category === selectedCategory);
  if (!categoryData) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-slate-500">Category not found</p>
      </div>
    );
  }

  const sortedModules = [...categoryData.prompts].sort((a, b) => b.usageCount - a.usageCount);

  const getCategoryTheme = (category: string) => {
    const themes = {
      'URGENT_CARE': {
        headerBg: 'from-red-500/10 via-red-600/5 to-red-700/10',
        accentColor: 'red'
      },
      'PRIMARY_CARE': {
        headerBg: 'from-blue-500/10 via-blue-600/5 to-blue-700/10',
        accentColor: 'blue'
      },
      'BILLING_CODING': {
        headerBg: 'from-green-500/10 via-green-600/5 to-green-700/10',
        accentColor: 'green'
      }
    };
    
    return themes[category as keyof typeof themes] || {
      headerBg: 'from-slate-500/10 via-slate-600/5 to-slate-700/10',
      accentColor: 'slate'
    };
  };

  const theme = getCategoryTheme(selectedCategory || '');

  const getModuleIcon = (title: string, category: string) => {
    // Category-based icons with title-based variations
    if (category === 'URGENT_CARE') {
      if (title.toLowerCase().includes('triage')) return <Star className="w-6 h-6" />;
      if (title.toLowerCase().includes('emergency')) return <Zap className="w-6 h-6" />;
      return <Play className="w-6 h-6" />;
    }
    
    if (category === 'PRIMARY_CARE') {
      if (title.toLowerCase().includes('report')) return <BarChart3 className="w-6 h-6" />;
      if (title.toLowerCase().includes('analysis')) return <TrendingUp className="w-6 h-6" />;
      return <Star className="w-6 h-6" />;
    }
    
    if (category === 'BILLING_CODING') {
      if (title.toLowerCase().includes('code')) return <BarChart3 className="w-6 h-6" />;
      if (title.toLowerCase().includes('billing')) return <TrendingUp className="w-6 h-6" />;
      return <Star className="w-6 h-6" />;
    }
    
    return <Play className="w-6 h-6" />;
  };

  const getPopularityBadge = (usageCount: number, index: number) => {
    if (index === 0 && usageCount > 0) {
      return (
        <div className="absolute -top-2 -right-2 bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-2 py-1 rounded-full text-xs font-bold shadow-lg flex items-center space-x-1">
          <Crown className="w-3 h-3" />
          <span>Most Used</span>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex-1 bg-gradient-to-br from-slate-50 to-blue-50 overflow-hidden">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-800 mb-1">
              {selectedCategory?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} Modules
            </h1>
            <p className="text-slate-600 text-sm">
              Choose a module to start your AI-powered healthcare workflow
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-4 text-sm text-slate-500">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4" />
                <span>{sortedModules.length} modules</span>
              </div>
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4" />
                <span>Sorted by popularity</span>
              </div>
            </div>
            <button 
              onClick={() => setShowCategorySettings(true)}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              title="Category Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            <ProfileDropdown />
          </div>
        </div>
      </div>

      <div className="p-8 overflow-y-auto h-full">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 max-w-7xl">
          {sortedModules.map((module, index) => {
            const conversationSummary = ConversationHistoryManager.getConversationSummary(module.id);
            const hasConversation = conversationSummary.messageCount > 0;
            const isSelected = selectedPrompt?.id === module.id;
            
            return (
              <div
                key={module.id}
                className={`relative group cursor-pointer transition-all duration-300 transform hover:scale-[1.02] ${
                  isSelected ? 'scale-[1.02]' : ''
                }`}
                onClick={() => onModuleSelect(module.id)}
              >
                {getPopularityBadge(module.usageCount, index)}
                
                <div className={`bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 h-80 flex flex-col ${
                  isSelected 
                    ? 'border-blue-500 shadow-blue-200' 
                    : 'border-transparent hover:border-slate-200'
                }`}>
                  {/* Card Header */}
                  <div className={`p-4 pb-3 ${
                    isSelected 
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600' 
                      : 'bg-gradient-to-r from-slate-100 to-slate-200 group-hover:from-blue-50 group-hover:to-purple-50'
                  } transition-all duration-300`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300 ${
                        isSelected 
                          ? 'bg-white/20 text-white' 
                          : 'bg-white text-slate-700 group-hover:bg-blue-100 group-hover:text-blue-600'
                      }`}>
                        <div className="w-5 h-5">{getModuleIcon(module.title, selectedCategory || '')}</div>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        {hasConversation && (
                          <div className={`p-1 rounded-full ${
                            isSelected ? 'bg-white/20' : 'bg-green-100'
                          }`} title={`${conversationSummary.messageCount} messages`}>
                            <MessageCircle className={`w-3 h-3 ${
                              isSelected ? 'text-white' : 'text-green-600'
                            }`} />
                          </div>
                        )}
                        <ChevronRight className={`w-4 h-4 transition-all duration-300 ${
                          isSelected 
                            ? 'text-white translate-x-1' 
                            : 'text-slate-400 group-hover:text-blue-500 group-hover:translate-x-1'
                        }`} />
                      </div>
                    </div>
                    
                    <h3 className={`font-semibold text-base mb-1 transition-colors duration-300 ${
                      isSelected ? 'text-white' : 'text-slate-800'
                    }`}>
                      {module.title}
                    </h3>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 pt-3 flex-1 flex flex-col">
                    <div className="flex-1">
                      {module.description && (
                        <p className="text-slate-600 text-xs leading-relaxed mb-3 line-clamp-2">
                          {module.description}
                        </p>
                      )}
                      
                      {/* Tags */}
                      {module.tags && module.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {module.tags.slice(0, 2).map((tag, idx) => (
                            <span 
                              key={idx}
                              className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded-full font-medium"
                            >
                              {tag}
                            </span>
                          ))}
                          {module.tags.length > 2 && (
                            <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded-full font-medium">
                              +{module.tags.length - 2}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Stats */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-auto">
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center space-x-1 text-slate-500">
                          <Clock className="w-3 h-3" />
                          <span className="text-xs">v{module.version}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-slate-500">
                          <TrendingUp className="w-3 h-3" />
                          <span className="text-xs">{module.usageCount}</span>
                        </div>
                      </div>
                      
                      <button className={`px-3 py-1 rounded-lg text-xs font-medium transition-all duration-300 ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'bg-slate-100 text-slate-700 hover:bg-blue-600 hover:text-white'
                      }`}>
                        {isSelected ? 'Selected' : 'Select'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Empty State */}
        {sortedModules.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <Play className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-600 mb-2">
              No modules found
            </h3>
            <p className="text-slate-500">
              This category doesn't have any modules yet.
            </p>
          </div>
        )}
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
              
              {promptCategories.map((category) => (
                <div key={category.category} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-slate-600" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-slate-900">
                        {category.category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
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

export default ModuleGrid; 