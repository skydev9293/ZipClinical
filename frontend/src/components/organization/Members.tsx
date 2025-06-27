'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  UserCog,
  Trash2,
  X,
  Settings,
  Save,
  Loader2,
  Mail,
  UserPlus,
  User
} from 'lucide-react';
import {
  organizationService,
  CompanyMember,
  CompanyRole,
  OrganizationProfile
} from '@/lib/api/services';
import { ApiError } from '@/lib/api/types';
import { useNotification } from '../NotificationContainer';

interface MembersProps {
  onBack?: () => void;
}

const Members: React.FC<MembersProps> = ({ onBack }) => {
  const { addNotification } = useNotification();
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [roles, setRoles] = useState<CompanyRole[]>([]);
  const [organization, setOrganization] = useState<OrganizationProfile | null>(null);
  const [roleFilter, setRoleFilter] = useState('all');
  const [showEditMemberModal, setShowEditMemberModal] = useState(false);
  const [showEditOrgModal, setShowEditOrgModal] = useState(false);
  const [showInviteMemberModal, setShowInviteMemberModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<CompanyMember | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingMember, setIsUpdatingMember] = useState(false);
  const [isRemovingMember, setIsRemovingMember] = useState<string | null>(null);
  const [isUpdatingOrg, setIsUpdatingOrg] = useState(false);

  const [memberEditForm, setMemberEditForm] = useState({
    roleId: ''
  });

  const [orgEditForm, setOrgEditForm] = useState({
    name: '',
    description: ''
  });

  const [inviteMemberForm, setInviteMemberForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    roleId: ''
  });

  const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
  const currentUser = user ? JSON.parse(user) : null;
  const isOwner = currentUser?.role?.name === 'owner';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      await Promise.all([
        fetchMembers(),
        fetchRoles(),
        fetchOrganization()
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMembers = async () => {
    try {
      const members = await organizationService.getCompanyMembers();
      setMembers(members);
    } catch (error) {
      console.error('Error fetching members:', error);
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Error fetching members',
          message: error.message
        });
      }
    }
  };

  const fetchRoles = async () => {
    try {
      const roles = await organizationService.getCompanyRoles();
      setRoles(roles);
    } catch (error) {
      console.error('Error fetching roles:', error);
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Error fetching roles',
          message: error.message
        });
      }
    }
  };

  const fetchOrganization = async () => {
    try {
      const organization = await organizationService.getOrganizationProfile();
      setOrganization(organization);
    } catch (error) {
      console.error('Error fetching organization:', error);
      setOrganization({
        id: '1',
        name: 'Sample Organization',
        description: 'This is a sample organization',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
  };

  const handleEditMember = (member: CompanyMember) => {
    setSelectedMember(member);
    setMemberEditForm({
      roleId: member.role.id
    });
    setShowEditMemberModal(true);
  };

  const handleUpdateMemberRole = async () => {
    if (!selectedMember) return;

    setIsUpdatingMember(true);
    try {
      await organizationService.updateMemberRole(selectedMember.id, memberEditForm.roleId);
      await fetchMembers();
      setShowEditMemberModal(false);
      addNotification({
        type: 'success',
        title: 'Success',
        message: 'Member role updated successfully'
      });
    } catch (error) {
      console.error('Error updating member role:', error);
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Error updating member role',
          message: error.message
        });
      } else {
        addNotification({
          type: 'error',
          title: 'Error',
          message: 'Failed to update member role'
        });
      }
    } finally {
      setIsUpdatingMember(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!confirm('Are you sure you want to remove this member?')) return;

    setIsRemovingMember(memberId);
    try {
      await organizationService.removeMember(memberId);
      await fetchMembers();
      addNotification({
        type: 'success',
        title: 'Success',
        message: 'Member removed successfully'
      });
    } catch (error) {
      console.error('Error removing member:', error);
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Error removing member',
          message: error.message
        });
      } else {
        addNotification({
          type: 'error',
          title: 'Error',
          message: 'Failed to remove member'
        });
      }
    } finally {
      setIsRemovingMember(null);
    }
  };

  const handleUpdateOrganization = async () => {
    setIsUpdatingOrg(true);
    try {
      await organizationService.updateOrganizationProfile(orgEditForm);
      await fetchOrganization();
      setShowEditOrgModal(false);
      addNotification({
        type: 'success',
        title: 'Success',
        message: 'Organization updated successfully'
      });
    } catch (error) {
      console.error('Error updating organization:', error);
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Error updating organization',
          message: error.message
        });
      } else {
        addNotification({
          type: 'error',
          title: 'Error',
          message: 'Failed to update organization'
        });
      }
    } finally {
      setIsUpdatingOrg(false);
    }
  };

  const handleInviteMember = () => {
    const nonOwnerRoles = roles.filter(role => role.name !== 'owner');
    setInviteMemberForm({
      firstName: '',
      lastName: '',
      email: '',
      roleId: nonOwnerRoles.length > 0 ? nonOwnerRoles[0].id : ''
    });
    setShowInviteMemberModal(true);
  };

  const handleSendInvitation = async () => {
    try {
      await organizationService.inviteOrganizationMember(inviteMemberForm.email, inviteMemberForm.roleId, inviteMemberForm.firstName, inviteMemberForm.lastName);
      setShowInviteMemberModal(false);
      addNotification({
        type: 'success',
        title: 'Invitation Sent',
        message: `Invitation has been sent to ${inviteMemberForm.firstName} ${inviteMemberForm.lastName} (${inviteMemberForm.email})`
      });
    } catch (error) {
      console.error('Error sending invitation:', error);
      if (error instanceof ApiError) {
        addNotification({
          type: 'error',
          title: 'Error sending invitation',
          message: error.message
        });
      } else {
        addNotification({
          type: 'error',
          title: 'Error',
          message: 'Failed to send invitation'
        });
      }
    }
  };

  const filteredMembers = members.filter(member => {
    const matchesRole = roleFilter === 'all' || member.role.name === roleFilter;
    return matchesRole;
  });

  return (
    <div>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Member Management</h1>
          <p className="text-gray-600 mt-1">Manage all company members, their roles, and permissions</p>
        </div>
        {organization && isOwner && (
          <button
            onClick={() => {
              setOrgEditForm({
                name: organization.name,
                description: organization.description || ''
              });
              setShowEditOrgModal(true);
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            Organization Settings
          </button>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-sm mt-6">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Company Members</h2>
            {isOwner && (
              <div className="flex items-center space-x-4">
                <button
                  onClick={handleInviteMember}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  Invite Member
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Member
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Joined
                  </th>
                  {isOwner && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan={isOwner ? 4 : 3} className="px-6 py-12 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                        <span className="text-gray-600">Loading members...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={isOwner ? 4 : 3} className="px-6 py-12 text-center text-gray-500">
                      No members found
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((member) => (
                    <tr key={member.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                              <span className="text-blue-600 font-medium text-sm">
                                {member.firstName[0]}{member.lastName[0]}
                              </span>
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {member.firstName} {member.lastName}
                            </div>
                            <div className="text-sm text-gray-500">{member.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${member.role.name === 'owner'
                            ? 'bg-purple-100 text-purple-800'
                            : member.role.name === 'admin'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                          {member.role.displayName}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(member.createdAt).toLocaleDateString()}
                      </td>
                      {isOwner && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center space-x-2">
                            {member.role.name !== 'owner' ? (
                              <>
                                <button
                                  onClick={() => handleEditMember(member)}
                                  className="text-blue-600 hover:text-blue-900"
                                  title="Edit Member"
                                >
                                  <UserCog className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleRemoveMember(member.id)}
                                  disabled={isRemovingMember === member.id}
                                  className="text-red-600 hover:text-red-900 disabled:opacity-50"
                                  title="Remove Member"
                                >
                                  {isRemovingMember === member.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-4 h-4" />
                                  )}
                                </button>
                              </>
                            ) : (
                              <span className="text-gray-400 text-xs">Protected</span>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showEditMemberModal && selectedMember && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Edit Member: {selectedMember.firstName} {selectedMember.lastName}
              </h3>
              <button
                onClick={() => setShowEditMemberModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role
                </label>
                <select
                  value={memberEditForm.roleId}
                  onChange={(e) => setMemberEditForm(prev => ({ ...prev, roleId: e.target.value }))}
                  disabled={isUpdatingMember}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:border-transparent text-gray-900 disabled:opacity-50"
                >
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.displayName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowEditMemberModal(false)}
                disabled={isUpdatingMember}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateMemberRole}
                disabled={isUpdatingMember}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                {isUpdatingMember && <Loader2 className="w-4 h-4 animate-spin" />}
                Update Role
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditOrgModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Edit Organization</h3>
              <button
                onClick={() => setShowEditOrgModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Organization Name</label>
                <input
                  type="text"
                  value={orgEditForm.name}
                  onChange={(e) => setOrgEditForm(prev => ({ ...prev, name: e.target.value }))}
                  disabled={isUpdatingOrg}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-transparent text-gray-900 placeholder:text-gray-500 disabled:opacity-50"
                  placeholder="Enter organization name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company Site</label>
                <textarea
                  value={orgEditForm.description}
                  onChange={(e) => setOrgEditForm(prev => ({ ...prev, description: e.target.value }))}
                  disabled={isUpdatingOrg}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-transparent text-gray-900 placeholder:text-gray-500 disabled:opacity-50"
                  placeholder="Enter organization description"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowEditOrgModal(false)}
                disabled={isUpdatingOrg}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateOrganization}
                disabled={isUpdatingOrg}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                {isUpdatingOrg ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Update Organization
              </button>
            </div>
          </div>
        </div>
      )}

      {showInviteMemberModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Invite New Member</h3>
              <button
                onClick={() => setShowInviteMemberModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    First Name *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      value={inviteMemberForm.firstName}
                      onChange={(e) => setInviteMemberForm(prev => ({ ...prev, firstName: e.target.value }))}
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:border-transparent text-gray-900 placeholder:text-gray-500"
                      placeholder="First name"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    value={inviteMemberForm.lastName}
                    onChange={(e) => setInviteMemberForm(prev => ({ ...prev, lastName: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:border-transparent text-gray-900 placeholder:text-gray-500"
                    placeholder="Last name"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="email"
                    value={inviteMemberForm.email}
                    onChange={(e) => setInviteMemberForm(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:border-transparent text-gray-900 placeholder:text-gray-500"
                    placeholder="Enter member's email address"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role *
                </label>
                <select
                  value={inviteMemberForm.roleId}
                  onChange={(e) => setInviteMemberForm(prev => ({ ...prev, roleId: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:border-transparent text-gray-900"
                  required
                >
                  <option value="">Select a role</option>
                  {roles.filter(role => role.name !== 'owner').map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.displayName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-blue-50 border-l-4 border-blue-400 p-3 rounded">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <Mail className="h-4 w-4 text-blue-400" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-blue-700">
                      An invitation email will be sent to the provided email address with instructions to join the organization.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowInviteMemberModal(false)}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSendInvitation}
                disabled={!inviteMemberForm.firstName || !inviteMemberForm.lastName || !inviteMemberForm.email || !inviteMemberForm.roleId}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                Send Invitation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Members;