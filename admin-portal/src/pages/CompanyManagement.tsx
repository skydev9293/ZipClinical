import React, { useEffect, useState } from 'react';
import { useGetCallback, usePostCallback, useDeleteCallback, usePutCallback } from '../hooks/useHttp';
import {
  Users,
  Shield,
  Building2,
  Edit2,
  Trash2,
  Search,
  UserCog,
  Settings,
  Save,
  X,
  Eye,
  EyeOff
} from 'lucide-react';

interface Member {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  isActive: boolean;
  isAdmin: boolean;
  createdAt: string;
  organizationId?: string;
  organization?: {
    id: string;
    name: string;
  };
  role: {
    id: string;
    name: string;
    displayName: string;
    description?: string;
  };
}

interface Role {
  id: string;
  name: string;
  displayName: string;
  description?: string;
  permissions: Record<string, boolean>;
  isSystem: boolean;
  _count: {
    users: number;
  };
}

interface Company {
  id: string;
  name: string;
  description?: string;
  website?: string;
  logo?: string;
  plan: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Organization {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
}

const CompanyManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'members' | 'roles' | 'profile'>('members');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [showEditMemberModal, setShowEditMemberModal] = useState(false);
  const [showEditCompanyModal, setShowEditCompanyModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  
  const [members, setMembers] = useState<Member[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [company, setCompany] = useState<Company | null>(null);

  const [memberEditForm, setMemberEditForm] = useState({
    roleId: '',
    organizationId: ''
  });

  const [companyEditForm, setCompanyEditForm] = useState({
    name: '',
    description: '',
    website: '',
    logo: ''
  });

  // HTTP Hooks
  const [isLoadingMembers, fetchMembers] = useGetCallback('/company/members', {
    errorMessage: 'Failed to fetch company members'
  });

  const [isLoadingRoles, fetchRoles] = useGetCallback('/company/roles', {
    errorMessage: 'Failed to fetch roles'
  });

  const [isLoadingOrganizations, fetchOrganizations] = useGetCallback('/organizations', {
    errorMessage: 'Failed to fetch organizations'
  });

  const [isLoadingCompany, fetchCompany] = useGetCallback('/company', {
    errorMessage: 'Failed to fetch company information'
  });

  const [isUpdatingMemberRole, updateMemberRole] = usePutCallback('', {
    successMessage: 'Member role updated successfully',
    onSuccess: () => {
      fetchMemberList();
      setShowEditMemberModal(false);
      resetMemberForm();
    }
  });

  const [isUpdatingMemberOrg, updateMemberOrganization] = usePutCallback('', {
    successMessage: 'Member organization updated successfully',
    onSuccess: () => {
      fetchMemberList();
      setShowEditMemberModal(false);
      resetMemberForm();
    }
  });

  const [isRemovingMember, removeMember] = useDeleteCallback('', {
    successMessage: 'Member removed successfully',
    onSuccess: () => {
      fetchMemberList();
    }
  });

  const [isUpdatingCompany, updateCompany] = usePutCallback('/company', {
    successMessage: 'Company profile updated successfully',
    onSuccess: () => {
      fetchCompanyInfo();
      setShowEditCompanyModal(false);
    }
  });

  // Fetch Functions
  const fetchMemberList = () => {
    fetchMembers().then(({ data }) => {
      setMembers(data.members || []);
    });
  };

  const fetchRoleList = () => {
    fetchRoles().then(({ data }) => {
      setRoles(data.roles || []);
    });
  };

  const fetchOrganizationList = () => {
    fetchOrganizations().then(({ data }) => {
      setOrganizations(data.organizations || []);
    });
  };

  const fetchCompanyInfo = () => {
    fetchCompany().then(({ data }) => {
      setCompany(data.company);
      setCompanyEditForm({
        name: data.company.name || '',
        description: data.company.description || '',
        website: data.company.website || '',
        logo: data.company.logo || ''
      });
    });
  };

  useEffect(() => {
    fetchMemberList();
    fetchRoleList();
    fetchOrganizationList();
    fetchCompanyInfo();
  }, []);

  const resetMemberForm = () => {
    setMemberEditForm({
      roleId: '',
      organizationId: ''
    });
    setSelectedMember(null);
  };

  const handleEditMember = (member: Member) => {
    setSelectedMember(member);
    setMemberEditForm({
      roleId: member.role.id,
      organizationId: member.organizationId || ''
    });
    setShowEditMemberModal(true);
  };

  const handleUpdateMemberRole = async () => {
    if (!selectedMember) return;
    await updateMemberRole({
      url: `/company/members/${selectedMember.id}/role`,
      data: {
        memberId: selectedMember.id,
        roleId: memberEditForm.roleId
      }
    });
  };

  const handleUpdateMemberOrganization = async () => {
    if (!selectedMember) return;
    await updateMemberOrganization({
      url: `/company/members/${selectedMember.id}/organization`,
      data: {
        memberId: selectedMember.id,
        organizationId: memberEditForm.organizationId || null
      }
    });
  };

  const handleRemoveMember = async (memberId: string) => {
    if (window.confirm('Are you sure you want to remove this member from the company?')) {
      await removeMember(`/company/members/${memberId}`);
    }
  };

  const handleUpdateCompany = async () => {
    await updateCompany(companyEditForm);
  };

  const filteredMembers = members.filter(member => {
    const matchesSearch = member.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         member.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         member.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || member.role.name === roleFilter;
    
    return matchesSearch && matchesRole;
  });

  const tabs = [
    { id: 'members', label: 'Member Management', icon: Users },
    { id: 'roles', label: 'Role Management', icon: Shield },
    { id: 'profile', label: 'Company Profile', icon: Building2 }
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Company Management</h1>
          <p className="text-gray-600 mt-2">Manage your company members, roles, and profile (Owner Only)</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-lg shadow-sm">
        {activeTab === 'members' && (
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Team Members</h2>
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search members..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Roles</option>
                  {roles.map(role => (
                    <option key={role.id} value={role.name}>{role.displayName}</option>
                  ))}
                </select>
              </div>
            </div>

            {isLoadingMembers ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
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
                        Organization
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Joined
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredMembers.map((member) => (
                      <tr key={member.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10">
                              {member.avatar ? (
                                <img className="h-10 w-10 rounded-full" src={member.avatar} alt="" />
                              ) : (
                                <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                                  <span className="text-blue-600 font-medium text-sm">
                                    {member.firstName[0]}{member.lastName[0]}
                                  </span>
                                </div>
                              )}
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
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            member.role.name === 'owner' 
                              ? 'bg-purple-100 text-purple-800'
                              : member.role.name === 'admin'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {member.role.displayName}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {member.organization?.name || (
                            <span className="text-gray-400">No Organization</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(member.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handleEditMember(member)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Edit Member"
                            >
                              <UserCog className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleRemoveMember(member.id)}
                              className="text-red-600 hover:text-red-900"
                              title="Remove Member"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'roles' && (
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Role Management</h2>
            </div>

            {isLoadingRoles ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {roles.map((role) => (
                  <div key={role.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-medium text-gray-900">{role.displayName}</h3>
                      <span className="text-sm text-gray-500">{role._count.users} users</span>
                    </div>
                    <p className="text-sm text-gray-600 mb-4">{role.description || 'No description available'}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-sm text-gray-500">
                        <Shield className="w-4 h-4 mr-1" />
                        {role.isSystem ? 'System Role' : 'Custom Role'}
                      </div>
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        role.name === 'owner' 
                          ? 'bg-purple-100 text-purple-800'
                          : role.name === 'admin'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {role.name}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Company Profile</h2>
              <button
                onClick={() => setShowEditCompanyModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
              >
                <Edit2 className="w-4 h-4" />
                Edit Profile
              </button>
            </div>

            {isLoadingCompany ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : company ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-6">Company Information</h3>
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Company Name</label>
                      <p className="text-lg text-gray-900">{company.name}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                      <p className="text-sm text-gray-900">{company.description || 'No description provided'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Website</label>
                      <p className="text-sm text-gray-900">
                        {company.website ? (
                          <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">
                            {company.website}
                          </a>
                        ) : (
                          'No website provided'
                        )}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Current Plan</label>
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 capitalize">
                        {company.plan}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-6">Company Statistics</h3>
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Total Members</label>
                      <p className="text-lg text-gray-900">{members.length}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Active Organizations</label>
                      <p className="text-lg text-gray-900">{organizations.filter(org => org.isActive).length}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Company Created</label>
                      <p className="text-sm text-gray-900">{new Date(company.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Last Updated</label>
                      <p className="text-sm text-gray-900">{new Date(company.updatedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">No company information available</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Member Modal */}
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

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  value={memberEditForm.roleId}
                  onChange={(e) => setMemberEditForm(prev => ({ ...prev, roleId: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {roles.map(role => (
                    <option key={role.id} value={role.id}>{role.displayName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Organization</label>
                <select
                  value={memberEditForm.organizationId}
                  onChange={(e) => setMemberEditForm(prev => ({ ...prev, organizationId: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">No Organization</option>
                  {organizations.filter(org => org.isActive).map(org => (
                    <option key={org.id} value={org.id}>{org.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowEditMemberModal(false)}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateMemberRole}
                disabled={isUpdatingMemberRole}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {isUpdatingMemberRole ? 'Updating...' : 'Update Role'}
              </button>
              <button
                onClick={handleUpdateMemberOrganization}
                disabled={isUpdatingMemberOrg}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {isUpdatingMemberOrg ? 'Updating...' : 'Update Organization'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Company Modal */}
      {showEditCompanyModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Edit Company Profile</h3>
              <button
                onClick={() => setShowEditCompanyModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
                <input
                  type="text"
                  value={companyEditForm.name}
                  onChange={(e) => setCompanyEditForm(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter company name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={companyEditForm.description}
                  onChange={(e) => setCompanyEditForm(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter company description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                <input
                  type="url"
                  value={companyEditForm.website}
                  onChange={(e) => setCompanyEditForm(prev => ({ ...prev, website: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="https://www.example.com"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowEditCompanyModal(false)}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateCompany}
                disabled={isUpdatingCompany}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                {isUpdatingCompany ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isUpdatingCompany ? 'Updating...' : 'Update Profile'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyManagement; 