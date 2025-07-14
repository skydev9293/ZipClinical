'use client';

import React, { useState, useEffect } from 'react';
import {
  User,
  Save,
  Loader2,
  Mail,
  Lock,
  Building,
  ArrowRight,
  Eye,
  EyeOff
} from 'lucide-react';
import { userService, UpdateProfileData } from '@/lib/api/services';
import { authService } from '@/lib/api/services/auth.service';
import { organizationService } from '@/lib/api/services/organization.service';
import { ApiError } from '@/lib/api/types';
import { useNotification } from '../NotificationContainer';

interface ProfileProps {
  onBack?: () => void;
}

const Profile: React.FC<ProfileProps> = ({ onBack }) => {
  const { addNotification } = useNotification();
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isUpdatingOrganization, setIsUpdatingOrganization] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showTimeSettingsForm, setShowTimeSettingsForm] = useState(false);

  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    email: ''
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [transferForm, setTransferForm] = useState({
    companyName: '',
    companyDescription: '',
    weekdayStartTime: '09:00',
    weekdayEndTime: '17:00',
    weekendStartTime: '09:00',
    weekendEndTime: '17:00',
    timezone: 'America/New_York',
    defaultDueTimeOffset: 0
  });

  const [organizationSettings, setOrganizationSettings] = useState({
    weekdayStartTime: '',
    weekdayEndTime: '',
    weekendStartTime: '',
    weekendEndTime: '',
    timezone: '',
    defaultDueTimeOffset: 0
  });

  const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
  const currentUser = user ? JSON.parse(user) : null;
  const isPersonalAccount = !currentUser?.organizationId;

  useEffect(() => {
    loadProfile();
    if (!isPersonalAccount) {
      loadOrganizationSettings();
    }
  }, []);

  const loadProfile = async () => {
    setIsLoading(true);
    try {
      const userData = await userService.getProfile();
      setProfile({
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email
      });
    } catch (error) {
      console.error('Error loading profile:', error);
      if (currentUser) {
        setProfile({
          firstName: currentUser.firstName || '',
          lastName: currentUser.lastName || '',
          email: currentUser.email || ''
        });
      }
      
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Failed to load profile',
          message: error.message
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadOrganizationSettings = async () => {
    try {
      const orgData = await organizationService.getOrganizationProfile();
      setOrganizationSettings({
        weekdayStartTime: orgData.weekdayStartTime || '',
        weekdayEndTime: orgData.weekdayEndTime || '',
        weekendStartTime: orgData.weekendStartTime || '',
        weekendEndTime: orgData.weekendEndTime || '',
        timezone: orgData.timezone || '',
        defaultDueTimeOffset: orgData.defaultDueTimeOffset || 0
      });
    } catch (error) {
      console.error('Error loading organization settings:', error);
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Failed to load organization settings',
          message: error.message
        });
      }
    }
  };

  const handleProfileUpdate = async () => {
    setIsUpdating(true);
    try {
      const updateData: UpdateProfileData = {
        firstName: profile.firstName,
        lastName: profile.lastName
      };
      
      await userService.updateProfile(updateData);
      const tempUser = window ? window.localStorage.getItem("user") || "" : "{}";
      const user = JSON.parse(tempUser);
      const updatedUser = { ...user, firstName: profile.firstName, lastName: profile.lastName };
      window.localStorage.setItem("user", JSON.stringify(updatedUser));
      addNotification({
        type: 'success',
        title: 'Success',
        message: 'Profile updated successfully'
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Error updating profile',
          message: error.message
        });
      } else {
        addNotification({
          type: 'error',
          title: 'Error',
          message: 'Failed to update profile'
        });
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const handlePasswordChange = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      addNotification({
        type: 'error',
        title: 'Password mismatch',
        message: 'New passwords do not match'
      });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      addNotification({
        type: 'error',
        title: 'Password too short',
        message: 'Password must be at least 6 characters long'
      });
      return;
    }

    setIsChangingPassword(true);
    try {
      await userService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      setShowPasswordForm(false);
      
      addNotification({
        type: 'success',
        title: 'Success',
        message: 'Password changed successfully'
      });
    } catch (error) {
      console.error('Error changing password:', error);
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Error changing password',
          message: error.message
        });
      } else {
        addNotification({
          type: 'error',
          title: 'Error',
          message: 'Failed to change password'
        });
      }
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleOrganizationSettingsUpdate = async () => {
    setIsUpdatingOrganization(true);
    try {
      await organizationService.updateOrganizationProfile({
        name: '', // We're not updating name here
        weekdayStartTime: organizationSettings.weekdayStartTime,
        weekdayEndTime: organizationSettings.weekdayEndTime,
        weekendStartTime: organizationSettings.weekendStartTime,
        weekendEndTime: organizationSettings.weekendEndTime,
        timezone: organizationSettings.timezone,
        defaultDueTimeOffset: organizationSettings.defaultDueTimeOffset
      });
      
      setShowTimeSettingsForm(false);
      
      addNotification({
        type: 'success',
        title: 'Success',
        message: 'Organization time settings updated successfully'
      });
    } catch (error) {
      console.error('Error updating organization settings:', error);
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Error updating settings',
          message: error.message
        });
      } else {
        addNotification({
          type: 'error',
          title: 'Error',
          message: 'Failed to update organization settings'
        });
      }
    } finally {
      setIsUpdatingOrganization(false);
    }
  };

  const handleTransferToOrganization = async () => {
    if (!transferForm.companyName.trim()) {
      addNotification({
        type: 'error',
        title: 'Company name required',
        message: 'Please enter a company name'
      });
      return;
    }

    try {
      const updatedUser = await userService.transferToOrganization(
        transferForm.companyName,
        transferForm.companyDescription,
        {
          weekdayStartTime: transferForm.weekdayStartTime,
          weekdayEndTime: transferForm.weekdayEndTime,
          weekendStartTime: transferForm.weekendStartTime,
          weekendEndTime: transferForm.weekendEndTime,
          timezone: transferForm.timezone,
          defaultDueTimeOffset: transferForm.defaultDueTimeOffset
        }
      );

      // Force page reload to update the UI with new organization status
      addNotification({
        type: 'success',
        title: 'Account Upgraded Successfully',
        message: 'Your account has been upgraded to an organization account. Refreshing page...'
      });

      // Refresh the page after a short delay to let the user see the notification
      setTimeout(() => {
        window.location.reload();
      }, 2000);
      
    } catch (error) {
      console.error('Error transferring to organization:', error);
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Transfer failed',
          message: error.message
        });
      } else {
        addNotification({
          type: 'error',
          title: 'Transfer failed',
          message: 'Failed to upgrade account. Please try again.'
        });
      }
    } finally {
      setShowTransferModal(false);
      setTransferForm({
        companyName: '',
        companyDescription: '',
        weekdayStartTime: '09:00',
        weekdayEndTime: '17:00',
        weekendStartTime: '09:00',
        weekendEndTime: '17:00',
        timezone: 'America/New_York',
        defaultDueTimeOffset: 0
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto mt-10">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Profile Settings</h2>
          <p className="text-sm text-gray-500 mt-1">Manage your account information and preferences</p>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Profile Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  First Name
                </label>
                <input
                  type="text"
                  value={profile.firstName}
                  onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Last Name
                </label>
                <input
                  type="text"
                  value={profile.lastName}
                  onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Email address cannot be changed. Contact support if needed.
                </p>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={handleProfileUpdate}
                disabled={isUpdating}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {isUpdating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{isUpdating ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900">Password</h3>
                <p className="text-sm text-gray-500">Update your account password</p>
              </div>
              <button
                onClick={() => setShowPasswordForm(!showPasswordForm)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center space-x-2"
              >
                <Lock className="w-4 h-4" />
                <span>Change Password</span>
              </button>
            </div>

            {showPasswordForm && (
              <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2"
                    >
                      {showCurrentPassword ? (
                        <EyeOff className="w-4 h-4 text-gray-400" />
                      ) : (
                        <Eye className="w-4 h-4 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2"
                    >
                      {showNewPassword ? (
                        <EyeOff className="w-4 h-4 text-gray-400" />
                      ) : (
                        <Eye className="w-4 h-4 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={handlePasswordChange}
                    disabled={isChangingPassword}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  >
                    {isChangingPassword ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>{isChangingPassword ? 'Changing...' : 'Change Password'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowPasswordForm(false);
                      setPasswordForm({
                        currentPassword: '',
                        newPassword: '',
                        confirmPassword: ''
                      });
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {!isPersonalAccount && (
            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Organization Time Settings</h3>
                  <p className="text-sm text-gray-500">Configure office hours and default due times for tasks</p>
                </div>
                <button
                  onClick={() => setShowTimeSettingsForm(!showTimeSettingsForm)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center space-x-2"
                >
                  <Building className="w-4 h-4" />
                  <span>Manage Time Settings</span>
                </button>
              </div>

              {showTimeSettingsForm && (
                <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Weekday Start Time
                      </label>
                      <input
                        type="time"
                        value={organizationSettings.weekdayStartTime}
                        onChange={(e) => setOrganizationSettings({ 
                          ...organizationSettings, 
                          weekdayStartTime: e.target.value 
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Weekday End Time
                      </label>
                      <input
                        type="time"
                        value={organizationSettings.weekdayEndTime}
                        onChange={(e) => setOrganizationSettings({ 
                          ...organizationSettings, 
                          weekdayEndTime: e.target.value 
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Weekend Start Time
                      </label>
                      <input
                        type="time"
                        value={organizationSettings.weekendStartTime}
                        onChange={(e) => setOrganizationSettings({ 
                          ...organizationSettings, 
                          weekendStartTime: e.target.value 
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Weekend End Time
                      </label>
                      <input
                        type="time"
                        value={organizationSettings.weekendEndTime}
                        onChange={(e) => setOrganizationSettings({ 
                          ...organizationSettings, 
                          weekendEndTime: e.target.value 
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Timezone
                      </label>
                      <select
                        value={organizationSettings.timezone}
                        onChange={(e) => setOrganizationSettings({ 
                          ...organizationSettings, 
                          timezone: e.target.value 
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Select Timezone</option>
                        <option value="America/New_York">Eastern Time (ET)</option>
                        <option value="America/Chicago">Central Time (CT)</option>
                        <option value="America/Denver">Mountain Time (MT)</option>
                        <option value="America/Los_Angeles">Pacific Time (PT)</option>
                        <option value="America/Anchorage">Alaska Time (AKT)</option>
                        <option value="Pacific/Honolulu">Hawaii Time (HST)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Default Due Time Offset (minutes before end time)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="480"
                        value={organizationSettings.defaultDueTimeOffset}
                        onChange={(e) => setOrganizationSettings({ 
                          ...organizationSettings, 
                          defaultDueTimeOffset: parseInt(e.target.value) || 0
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="0"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Tasks will be due this many minutes before office closing time
                      </p>
                    </div>
                  </div>

                  <div className="flex space-x-3">
                    <button
                      onClick={handleOrganizationSettingsUpdate}
                      disabled={isUpdatingOrganization}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                    >
                      {isUpdatingOrganization ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>{isUpdatingOrganization ? 'Saving...' : 'Save Settings'}</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowTimeSettingsForm(false);
                        loadOrganizationSettings(); // Reset to original values
                      }}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {isPersonalAccount && (
            <div className="border-t border-gray-200 pt-6">
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Upgrade to Organization Account</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Get access to team collaboration, advanced task management, and more features.
                    </p>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Team member management</li>
                      <li>• Advanced task assignment and tracking</li>
                      <li>• Organization-wide reporting</li>
                      <li>• Enhanced security and compliance</li>
                    </ul>
                  </div>
                  <button
                    onClick={() => setShowTransferModal(true)}
                    className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 flex items-center space-x-2 whitespace-nowrap"
                  >
                    <Building className="w-5 h-5" />
                    <span>Upgrade Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showTransferModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Upgrade to Organization Account
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company Name *
                </label>
                <input
                  type="text"
                  value={transferForm.companyName}
                  onChange={(e) => setTransferForm({ ...transferForm, companyName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your company name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company Description
                </label>
                <textarea
                  value={transferForm.companyDescription}
                  onChange={(e) => setTransferForm({ ...transferForm, companyDescription: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Briefly describe your company (optional)"
                />
              </div>

              <div className="border-t border-gray-200 pt-4">
                <h4 className="text-md font-medium text-gray-900 mb-3">Office Hours Configuration</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Weekday Start Time *
                    </label>
                    <input
                      type="time"
                      value={transferForm.weekdayStartTime}
                      onChange={(e) => setTransferForm({ ...transferForm, weekdayStartTime: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Weekday End Time *
                    </label>
                    <input
                      type="time"
                      value={transferForm.weekdayEndTime}
                      onChange={(e) => setTransferForm({ ...transferForm, weekdayEndTime: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Weekend Start Time *
                    </label>
                    <input
                      type="time"
                      value={transferForm.weekendStartTime}
                      onChange={(e) => setTransferForm({ ...transferForm, weekendStartTime: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Weekend End Time *
                    </label>
                    <input
                      type="time"
                      value={transferForm.weekendEndTime}
                      onChange={(e) => setTransferForm({ ...transferForm, weekendEndTime: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Timezone *
                    </label>
                    <select
                      value={transferForm.timezone}
                      onChange={(e) => setTransferForm({ ...transferForm, timezone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="America/New_York">Eastern Time (ET)</option>
                      <option value="America/Chicago">Central Time (CT)</option>
                      <option value="America/Denver">Mountain Time (MT)</option>
                      <option value="America/Los_Angeles">Pacific Time (PT)</option>
                      <option value="America/Anchorage">Alaska Time (AKT)</option>
                      <option value="Pacific/Honolulu">Hawaii Time (HST)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Default Due Time Offset (minutes)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="480"
                      value={transferForm.defaultDueTimeOffset}
                      onChange={(e) => setTransferForm({ ...transferForm, defaultDueTimeOffset: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Tasks will be due this many minutes before office closing time
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={handleTransferToOrganization}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Submit Request
              </button>
              <button
                onClick={() => {
                  setShowTransferModal(false);
                  setTransferForm({ 
                    companyName: '', 
                    companyDescription: '',
                    weekdayStartTime: '09:00',
                    weekdayEndTime: '17:00',
                    weekendStartTime: '09:00',
                    weekendEndTime: '17:00',
                    timezone: 'America/New_York',
                    defaultDueTimeOffset: 0
                  });
                }}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile; 