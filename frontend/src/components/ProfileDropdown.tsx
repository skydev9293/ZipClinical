import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  Settings,
  LogOut,
  ChevronDown,
  Shield,
  CreditCard,
  Bell,
  HelpCircle
} from 'lucide-react';
import { authService } from '../lib/api/services/auth.service';
import { useRouter } from 'next/navigation';

interface ProfileDropdownProps {
  className?: string;
}

const ProfileDropdown: React.FC<ProfileDropdownProps> = ({ className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isClient, setIsClient] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    setIsClient(true);
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('user');
      setCurrentUser(user ? JSON.parse(user) : null);
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await authService.signOut();
      window.location.href = '/';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const menuItems = [
    {
      icon: User,
      label: 'Profile',
      action: () => router.push('/organization-management'),
      description: 'View your profile'
    },
    // {
    //   icon: Settings,
    //   label: 'Settings',
    //   action: () => router.push('/organization-management'),
    //   description: 'Account settings'
    // },
    // {
    //   icon: CreditCard,
    //   label: 'Billing',
    //   action: () => router.push('/billing'),
    //   description: 'Manage billing'
    // },
    // {
    //   icon: Bell,
    //   label: 'Notifications',
    //   action: () => console.log('Notifications'),
    //   description: 'Notification settings'
    // },
    // {
    //   icon: HelpCircle,
    //   label: 'Help',
    //   action: () => console.log('Help'),
    //   description: 'Get help'
    // }
  ];

  if (!isClient || !currentUser) {
    return null;
  }

  const isOwner = currentUser?.role?.name === 'owner';
  const isAdmin = currentUser?.role?.name === 'admin';
  const userInitials = currentUser?.firstName?.charAt(0)?.toUpperCase() || 'U';

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 text-sm text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
      >
        <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-sm">
          <span className="text-white font-medium text-sm">{userInitials}</span>
        </div>
        <div className="hidden sm:block text-left">
          <div className="font-medium text-slate-900">{currentUser.firstName}</div>
          <div className="text-xs text-slate-500 capitalize">{currentUser.role?.name}</div>
        </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-slate-200 py-2 z-50">
          {/* User Info Section */}
          <div className="px-4 py-3 border-b border-slate-100">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-sm">
                <span className="text-white font-medium">{userInitials}</span>
              </div>
              <div className="flex-1">
                <div className="font-medium text-slate-900">{currentUser.firstName} {currentUser.lastName}</div>
                <div className="text-sm text-slate-600">{currentUser.email}</div>
                <div className="flex items-center space-x-2 mt-1">
                  <div className="flex items-center space-x-1">
                    <Shield className="w-3 h-3 text-slate-400" />
                    <span className="text-xs text-slate-500 capitalize">{currentUser.role?.name}</span>
                  </div>
                  {(isOwner || isAdmin) && (
                    <div className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full font-medium">
                      Admin
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Menu Items */}
          <div className="py-2">
            {menuItems.map((item, index) => (
              <button
                key={index}
                onClick={() => {
                  item.action();
                  setIsOpen(false);
                }}
                className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <item.icon className="w-4 h-4 text-slate-400" />
                <div className="flex-1 text-left">
                  <div className="font-medium">{item.label}</div>
                  <div className="text-xs text-slate-500">{item.description}</div>
                </div>
              </button>
            ))}
          </div>

          {/* Logout Section */}
          <div className="border-t border-slate-100 pt-2">
            <button
              onClick={handleLogout}
              className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <div className="flex-1 text-left">
                <div className="font-medium">Sign out</div>
                <div className="text-xs text-red-500">Log out of your account</div>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileDropdown; 