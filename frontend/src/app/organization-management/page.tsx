'use client';

import React, { useState, useEffect } from 'react';
import {
  Building,
  Users,
  CreditCard,
  CheckSquare,
  Home,
  ArrowLeft,
  User
} from 'lucide-react';

import Members from '@/components/organization/Members';
import Subscription from '@/components/organization/Subscription';
import Tasks from '@/components/organization/Tasks';
import Profile from '@/components/organization/Profile';
import { useRouter } from 'next/navigation';
import { NotificationProvider } from '@/components/NotificationContainer';

const OrganizationManagement: React.FC = () => {
  
  const navigate = useRouter();
  const [activeSection, setActiveSection] = useState<'members' | 'subscription' | 'tasks' | 'profile'>('profile');
  const [isPersonalAccount, setIsPersonalAccount] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  
  useEffect(() => {
    const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    const currentUser = user ? JSON.parse(user) : null;
    const isPersonal = !currentUser?.organizationId;
    setIsPersonalAccount(isPersonal);
    
    const savedActiveSection = typeof window !== 'undefined' ? localStorage.getItem('activeSection') : null;
    
    if (savedActiveSection) {
      const validSections = isPersonal 
        ? ['profile', 'tasks', 'subscription']
        : ['profile', 'tasks', 'subscription', 'members'];
      
      if (validSections.includes(savedActiveSection)) {
        setActiveSection(savedActiveSection as any);
      } else {
        setActiveSection(isPersonal ? 'profile' : 'members');
      }
    } else {
      setActiveSection(isPersonal ? 'profile' : 'members');
    }
    
    setIsInitialized(true);
  }, []);

  const getSidebarItems = () => {
    const baseItems = [
      { id: 'profile', label: 'Profile', icon: User },
      { id: 'tasks', label: 'Tasks', icon: CheckSquare },
      { id: 'subscription', label: 'Subscription', icon: CreditCard },
    ];
    
    if (!isPersonalAccount) {
      return [
        ...baseItems,
        { id: 'members', label: 'Members', icon: Users }
      ];
    } else {
      return baseItems;
    }
  };

  const sidebarItems = getSidebarItems();

  const handleDashboardNavigation = () => {
    window.location.href = '/dashboard';
    navigate.push('/dashboard');
  }

  const handleSectionChange = (sectionId: string) => {
    setActiveSection(sectionId as any);
    if (typeof window !== 'undefined') {
      localStorage.setItem('activeSection', sectionId);
    }
  };

  const renderActiveComponent = () => {
    switch (activeSection) {
      case 'members':
        return <Members />;
      case 'subscription':
        return <Subscription />;
      case 'tasks':
        return <Tasks />;
      case 'profile':
        return <Profile />;
      default:
        return isPersonalAccount ? <Profile /> : <Members />;
    }
  };

  if (!isInitialized) {
    return <div>Loading...</div>;
  }

  return (
    <NotificationProvider>
      <div className="min-h-screen bg-gray-50 flex">
        <div className="w-64 bg-white shadow-lg border-r border-gray-200 flex flex-col">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                {isPersonalAccount ? (
                  <User className="w-6 h-6 text-white" />
                ) : (
                  <Building className="w-6 h-6 text-white" />
                )}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {isPersonalAccount ? 'Account' : 'Organization'}
                </h2>
                <p className="text-sm text-gray-500">Management</p>
              </div>
            </div>
          </div>
          
          <nav className="p-4 space-y-2 flex-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSectionChange(item.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                    activeSection === item.id
                      ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-600'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100 cursor-pointer">
            <div className="flex items-center space-x-3" onClick={handleDashboardNavigation}>
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-md">
                <Home className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-900">
                  Back to Dashboard
                </p>
                <p className="text-xs text-slate-500">Main Navigation</p>
              </div>
              <ArrowLeft className="w-4 h-4 text-slate-400" />
            </div>
          </div>
        </div>
        
        <div className="flex-1 overflow-hidden">
          <div className="h-full overflow-y-auto">
            <div className="p-6">
              {renderActiveComponent()}
            </div>
          </div>
        </div>
      </div>
    </NotificationProvider>
  );
};

export default OrganizationManagement;