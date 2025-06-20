import React, { useState, useEffect } from 'react';
import {
  User,
  LogOut,
  Heart,
  Stethoscope,
  CreditCard,
  Clock,
  TrendingUp,
  Shield,
  Settings,
  Eye,
  EyeOff,
  X
} from 'lucide-react';
import { PromptTreeNode } from '../lib/api/services/openai.service';
import { authService } from '../lib/api/services/auth.service';

interface CategorySidebarProps {
  sidebarOpen: boolean;
  promptCategories: PromptTreeNode[];
  selectedCategory: string | null;
  isLoading: boolean;
  onCategorySelect: (category: string) => void;
}

interface CategoryVisibility {
  [key: string]: boolean;
}

const CategorySidebar: React.FC<CategorySidebarProps> = ({
  sidebarOpen,
  promptCategories,
  selectedCategory,
  isLoading,
  onCategorySelect
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const [categoryVisibility, setCategoryVisibility] = useState<CategoryVisibility>({});
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isClient, setIsClient] = useState(false);

  // Initialize client-side data
  useEffect(() => {
    setIsClient(true);
    setCurrentUser(authService.getCurrentUserFromStorage());
    
    const savedVisibility = localStorage.getItem('categoryVisibility');
    if (savedVisibility) {
      setCategoryVisibility(JSON.parse(savedVisibility));
    } else {
      // Default all categories to visible
      const defaultVisibility: CategoryVisibility = {};
      promptCategories.forEach(category => {
        defaultVisibility[category.category] = true;
      });
      setCategoryVisibility(defaultVisibility);
    }
  }, [promptCategories]);

  // Save visibility settings to localStorage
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

  const handleLogout = async () => {
    try {
      await authService.signOut();
      // Redirect to login page
      window.location.href = '/';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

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

  // Filter categories based on visibility settings
  const visibleCategories = promptCategories.filter(category => 
    categoryVisibility[category.category] !== false
  );

  return (
    <>
      <div className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 bg-white shadow-xl border-r border-slate-200 flex flex-col overflow-hidden`}>
        <div className="relative border-b border-slate-200 overflow-hidden h-32">
          <div 
            className="absolute inset-0 bg-center bg-cover bg-no-repeat"
            style={{
              backgroundImage: 'url(/logo.jpeg)',
              backgroundSize: '100%',
              backgroundPosition: 'center center'
            }}
          ></div>
          
          {/* Live indicator */}
          <div className="absolute bottom-4 right-4 flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse drop-shadow-sm"></div>
            <span className="text-green-600 text-xs font-medium drop-shadow-sm">Live</span>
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
              {visibleCategories.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-slate-500 text-sm">No categories visible</p>
                  <button 
                    onClick={() => setShowSettings(true)}
                    className="mt-2 text-blue-600 hover:text-blue-800 text-sm underline"
                  >
                    Manage Categories
                  </button>
                </div>
              ) : (
                visibleCategories.map((category, index) => {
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
                })
              )}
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
                             <p className="text-sm font-semibold text-slate-900">
                 {isClient && currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Healthcare Professional'}
               </p>
              <p className="text-xs text-slate-500">Premium Access</p>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-all duration-200"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900">Category Settings</h2>
              <button 
                onClick={() => setShowSettings(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <p className="text-sm text-slate-600 mb-4">
                Choose which categories to show in your sidebar:
              </p>
              
              {promptCategories.map((category) => (
                <div key={category.category} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center">
                      {getCategoryDesign(category.category).icon}
                    </div>
                    <div>
                      <p className="font-medium text-sm text-slate-900">
                        {formatCategoryName(category.category)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {category.prompts.length} modules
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
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CategorySidebar; 