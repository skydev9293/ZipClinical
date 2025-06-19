import React from 'react';
import {
  User,
  LogOut,
  Heart,
  Stethoscope,
  CreditCard,
  Clock,
  TrendingUp,
  Shield
} from 'lucide-react';
import { PromptTreeNode } from '../lib/api/services/openai.service';

interface CategorySidebarProps {
  sidebarOpen: boolean;
  promptCategories: PromptTreeNode[];
  selectedCategory: string | null;
  isLoading: boolean;
  onCategorySelect: (category: string) => void;
}

const CategorySidebar: React.FC<CategorySidebarProps> = ({
  sidebarOpen,
  promptCategories,
  selectedCategory,
  isLoading,
  onCategorySelect
}) => {
  const getCategoryDesign = (category: string) => {
    const designs = {
      'URGENT_CARE': {
        icon: <Heart className="w-6 h-6" />,
        gradient: 'from-red-500 via-red-600 to-red-700',
        bgPattern: 'bg-gradient-to-br from-red-50 to-red-100',
        selectedGradient: 'from-red-500 to-red-700',
        accentColor: 'red',
        description: 'Emergency & Critical Care',
        pattern: 'radial-gradient(circle at 20% 20%, rgba(239, 68, 68, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(220, 38, 38, 0.1) 0%, transparent 50%)',
        iconBg: 'bg-red-100 text-red-600'
      },
      'PRIMARY_CARE': {
        icon: <Stethoscope className="w-6 h-6" />,
        gradient: 'from-blue-500 via-blue-600 to-blue-700',
        bgPattern: 'bg-gradient-to-br from-blue-50 to-blue-100',
        selectedGradient: 'from-blue-500 to-blue-700',
        accentColor: 'blue',
        description: 'General Healthcare & Wellness',
        pattern: 'radial-gradient(circle at 30% 30%, rgba(59, 130, 246, 0.1) 0%, transparent 50%), radial-gradient(circle at 70% 70%, rgba(37, 99, 235, 0.1) 0%, transparent 50%)',
        iconBg: 'bg-blue-100 text-blue-600'
      },
      'BILLING_CODING': {
        icon: <CreditCard className="w-6 h-6" />,
        gradient: 'from-green-500 via-green-600 to-green-700',
        bgPattern: 'bg-gradient-to-br from-green-50 to-green-100',
        selectedGradient: 'from-green-500 to-green-700',
        accentColor: 'green',
        description: 'Medical Billing & Coding',
        pattern: 'radial-gradient(circle at 40% 40%, rgba(34, 197, 94, 0.1) 0%, transparent 50%), radial-gradient(circle at 60% 60%, rgba(22, 163, 74, 0.1) 0%, transparent 50%)',
        iconBg: 'bg-green-100 text-green-600'
      }
    };
    
    return designs[category as keyof typeof designs] || {
      icon: <Shield className="w-6 h-6" />,
      gradient: 'from-slate-500 via-slate-600 to-slate-700',
      bgPattern: 'bg-gradient-to-br from-slate-50 to-slate-100',
      selectedGradient: 'from-slate-500 to-slate-700',
      accentColor: 'slate',
      description: 'Healthcare Module',
      pattern: 'radial-gradient(circle at 50% 50%, rgba(100, 116, 139, 0.1) 0%, transparent 50%)',
      iconBg: 'bg-slate-100 text-slate-600'
    };
  };

  const formatCategoryName = (category: string) => {
    return category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getTotalModules = () => {
    return promptCategories.reduce((total, category) => total + category.prompts.length, 0);
  };

  return (
    <div className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 bg-white shadow-xl border-r border-slate-200 flex flex-col overflow-hidden`}>
      {/* Header */}
      <div className="p-6 border-b border-slate-200 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 via-purple-600/20 to-indigo-700/20"></div>
        <div className="relative z-10">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 rounded-xl overflow-hidden flex items-center justify-center bg-white shadow-lg">
              <img 
                src="/logo.jpeg" 
                alt="ZipClinical Logo" 
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">ZipClinical AI</h1>
              <p className="text-slate-300 text-sm">Healthcare AI Modules</p>
            </div>
          </div>
          
          {/* Stats */}
          <div className="flex items-center justify-between text-white/80 text-xs">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1">
                <TrendingUp className="w-3 h-3" />
                <span>{promptCategories.length} Categories</span>
              </div>
              <div className="flex items-center space-x-1">
                <Clock className="w-3 h-3" />
                <span>{getTotalModules()} Modules</span>
              </div>
            </div>
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          </div>
        </div>
      </div>

      {/* Categories List */}
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-slate-500 text-sm">Loading categories...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {promptCategories.map((category, index) => {
              const isSelected = selectedCategory === category.category;
              const moduleCount = category.prompts.length;
              const design = getCategoryDesign(category.category);
              
              return (
                <div
                  key={index}
                  className={`relative rounded-2xl overflow-hidden transition-all duration-500 transform hover:scale-[1.02] cursor-pointer ${
                    isSelected ? 'scale-[1.02] shadow-2xl' : 'shadow-lg hover:shadow-xl'
                  }`}
                  onClick={() => onCategorySelect(category.category)}
                >
                  {/* Background Pattern */}
                  <div 
                    className="absolute inset-0 opacity-60"
                    style={{ background: design.pattern }}
                  ></div>
                  
                                     {/* Category Card */}
                   <div className={`relative z-10 p-4 transition-all duration-300 ${
                     isSelected
                       ? `bg-gradient-to-br ${design.selectedGradient} text-white`
                       : `${design.bgPattern} hover:bg-gradient-to-br hover:${design.bgPattern.replace('50', '100')} text-slate-800`
                   }`}>
                     
                     {/* Top Section */}
                     <div className="flex items-center justify-between mb-3">
                       <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300 ${
                         isSelected 
                           ? 'bg-white/20 text-white shadow-lg' 
                           : `${design.iconBg} shadow-md`
                       }`}>
                         <div className="w-5 h-5">{design.icon}</div>
                       </div>
                       
                       {/* Module Count Badge */}
                       <div className={`px-2 py-1 rounded-full text-xs font-medium transition-all duration-300 ${
                         isSelected
                           ? 'bg-white/20 text-white'
                           : `bg-${design.accentColor}-100 text-${design.accentColor}-700`
                       }`}>
                         {moduleCount}
                       </div>
                     </div>

                     {/* Content */}
                     <div className="space-y-1">
                       <h3 className={`font-semibold text-sm transition-colors duration-300 ${
                         isSelected ? 'text-white' : 'text-slate-900'
                       }`}>
                         {formatCategoryName(category.category)}
                       </h3>
                       
                       <p className={`text-xs transition-colors duration-300 ${
                         isSelected ? 'text-white/80' : 'text-slate-600'
                       }`}>
                         {design.description}
                       </p>
                     </div>

                                         {/* Selection Indicator */}
                     {isSelected && (
                       <div className="absolute top-2 right-2">
                         <div className="w-2 h-2 bg-white rounded-full shadow-lg animate-pulse"></div>
                       </div>
                     )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* User Section */}
      <div className="p-4 border-t border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-md">
            <User className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900">Healthcare Professional</p>
            <p className="text-xs text-slate-500">Premium Access</p>
          </div>
          <button className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-all duration-200">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CategorySidebar; 