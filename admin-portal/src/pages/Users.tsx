import React, { useEffect, useState } from 'react';
import { useGetCallback, usePostCallback, useDeleteCallback, usePutCallback } from '../hooks/useHttp';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  User,
  Mail,
  Building,
  X,
  Save,
  UserCheck,
  UserX
} from 'lucide-react';

interface Organization {
  id: string;
  name: string;
  description?: string;
}

interface Role {
  id: string;
  name: string;
  displayName: string;
  description?: string;
}

interface Subscription {
  id: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  canceledAt?: string;
  stripeSubscriptionId: string;
  stripePriceId: string;
  stripeProductId: string;
  createdAt: string;
  updatedAt: string;
}

interface OrganizationOwnership {
  id: string;
  ownerId: string;
  organizationId: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  stripePriceId: string;
  stripeProductId: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  canceledAt?: string;
  organization: Organization;
}

interface SeatSubscription {
  id: string;
  organizationSubscriptionId: string;
  userId?: string;
  seatType: string;
  quantity: number;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  stripePriceId: string;
  stripeProductId: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  canceledAt?: string;
  organizationSubscription: {
    id: string;
    organization: Organization;
  };
}

interface PromoCodeUsage {
  id: string;
  stripeCouponId: string;
  stripePromotionCodeId?: string;
  subscriptionType: string;
  subscriptionId: string;
  discountAmount: number;
  discountType: string;
  usedAt: string;
}

interface PaymentTransaction {
  id: string;
  amount: number;
  currency: string;
  status: string;
  description: string;
  subscriptionType: string;
  billingReason: string;
  invoiceNumber?: string;
  invoiceUrl?: string;
  paymentMethodType: string;
  paidAt?: string;
  dueDate?: string;
  createdAt: string;
  metadata?: any;
}

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  isAdmin: boolean;
  subscriptionType: string;
  organizationId?: string;
  organization?: Organization;
  role: Role;
  individualSubscription?: Subscription;
  organizationOwnership?: OrganizationOwnership[];
  seatSubscriptions?: SeatSubscription[];
  createdAt: string;
  updatedAt: string;
}

interface UserForm {
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  isAdmin: boolean;
  organizationId: string;
}

const Users: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [organizationFilter, setOrganizationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<UserForm>({
    firstName: '',
    lastName: '',
    email: '',
    isActive: true,
    isAdmin: false,
    organizationId: ''
  });
  const [users, setUsers] = useState<User[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [paymentHistory, setPaymentHistory] = useState<PaymentTransaction[]>([]);
  const [loadingPaymentHistory, setLoadingPaymentHistory] = useState(false);
  const [paymentHistoryError, setPaymentHistoryError] = useState<string | null>(null);

  const [isLoading, fetchUserList] = useGetCallback('/users', {
    errorMessage: 'Failed to fetch users'
  });

  const [, fetchOrganizationList] = useGetCallback('/organizations', {
    errorMessage: 'Failed to fetch organizations'
  });

  const [isCreating, createUser] = usePostCallback('/users', {
    successMessage: 'User created successfully',
    onSuccess: () => {
      fetchUsers();
      setShowAddModal(false);
      resetForm();
    }
  });

  const [isUpdating, updateUser] = usePutCallback('/users', {
    successMessage: 'User updated successfully',
    onSuccess: () => {
      fetchUsers();
      setShowEditModal(false);
      resetForm();
    }
  });

  const [isDeleting, deleteUser] = useDeleteCallback('/users', {
    successMessage: 'User deleted successfully',
    onSuccess: () => {
      fetchUsers();
    }
  });

  const [isToggling, toggleUserStatus] = usePutCallback('/users/toggle-status', {
    onSuccess: () => {
      fetchUsers();
    }
  });

  const fetchUsers = () => {
    fetchUserList().then(({ data }) => {
      setUsers(data.users);
    });
  };

  const fetchOrganizations = () => {
    fetchOrganizationList().then(({ data }) => {
      setOrganizations(data.organizations);
    });
  };

  useEffect(() => {
    fetchUsers();
    fetchOrganizations();
  }, []);

  const resetForm = () => {
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      isActive: true,
      isAdmin: false,
      organizationId: ''
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const submitData = {
      ...formData,
      organizationId: formData.organizationId || undefined
    };

    if (showEditModal && selectedUser) {
      await updateUser({ id: selectedUser.id, ...submitData });
    } else {
      await createUser(submitData);
    }
  };

  const handleEdit = (user: User) => {
    setSelectedUser(user);
    setFormData({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      isActive: user.isActive,
      isAdmin: user.isAdmin,
      organizationId: user.organizationId || ''
    });
    setShowEditModal(true);
  };

  const handleView = (user: User) => {
    setSelectedUser(user);
    setShowViewModal(true);
    fetchUserPaymentHistory(user.id);
  };

  const fetchUserPaymentHistory = async (userId: string) => {
    setLoadingPaymentHistory(true);
    setPaymentHistoryError(null);
    setPaymentHistory([]);
    
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`https://api.zipclinical.com/api/v1/users/${userId}/payment-history`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      // Handle the nested response structure properly
      const paymentData = result?.data?.paymentHistory || result?.paymentHistory || [];
      
      console.log('Payment history response:', result);
      console.log('Extracted payment data:', paymentData);
      
      setPaymentHistory(paymentData);
    } catch (error: any) {
      console.error('Error fetching payment history:', error);
      setPaymentHistoryError(error.message || 'Failed to fetch payment history');
      setPaymentHistory([]);
    } finally {
      setLoadingPaymentHistory(false);
    }
  };

  const handleToggleStatus = async (userId: string) => {
    await toggleUserStatus({ userId });
  };

  const handleDeleteUser = async (userId: string) => {
    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      await deleteUser(userId);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesOrganization = organizationFilter === 'all' || 
                               (organizationFilter === 'none' && !user.organizationId) ||
                               user.organizationId === organizationFilter;
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && user.isActive) ||
                         (statusFilter === 'inactive' && !user.isActive);
    const matchesRole = roleFilter === 'all' ||
                       (roleFilter === 'admin' && (user.role.name === 'admin' || user.isAdmin)) ||
                       (roleFilter === 'owner' && user.role.name === 'owner') ||
                       (roleFilter === 'user' && user.role.name === 'user');
    
    return matchesSearch && matchesOrganization && matchesStatus && matchesRole;
  });

  const formatSubscriptionType = (type: string) => {
    return type.replace(/_/g, ' ').toLowerCase().split(' ').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    // Stripe amounts are in cents, so divide by 100 for display
    const actualAmount = amount;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(actualAmount);
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const formatDateTime = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  // Debug effect to monitor payment history state changes
  useEffect(() => {
    console.log('Payment history state updated:', {
      loading: loadingPaymentHistory,
      error: paymentHistoryError,
      count: paymentHistory.length,
      data: paymentHistory
    });
  }, [loadingPaymentHistory, paymentHistoryError, paymentHistory]);

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-600 mt-2">Manage system users and their access</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add User
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <select
            value={organizationFilter}
            onChange={(e) => setOrganizationFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Organizations</option>
            <option value="none">No Organization</option>
            {organizations.map(org => (
              <option key={org.id} value={org.id}>{org.name}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Roles</option>
            <option value="admin">Admin</option>
            <option value="owner">Owner</option>
            <option value="user">User</option>
          </select>
        </div>
      </div>

      {/* Users List */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                User
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Organization
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Role
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Subscription
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                  Loading users...
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                  No users found
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <User className="w-5 h-5 text-gray-400 mr-3" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {user.firstName} {user.lastName}
                        </div>
                        <div className="text-sm text-gray-500 flex items-center">
                          <Mail className="w-3 h-3 mr-1" />
                          {user.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {user.organization ? (
                      <div className="flex items-center">
                        <Building className="w-4 h-4 text-gray-400 mr-1" />
                        {user.organization.name}
                      </div>
                    ) : (
                      <span className="text-gray-500 italic">No organization</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      user.role.name === 'admin' || user.isAdmin
                        ? 'bg-purple-100 text-purple-800'
                        : user.role.name === 'owner'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {user.role.displayName}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      user.subscriptionType === 'FREE'
                        ? 'bg-gray-100 text-gray-800'
                        : user.subscriptionType === 'INDIVIDUAL'
                        ? 'bg-green-100 text-green-800'
                        : user.subscriptionType === 'ORGANIZATION_OWNER'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-purple-100 text-purple-800'
                    }`}>
                      {formatSubscriptionType(user.subscriptionType)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      user.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleView(user)}
                        className="text-blue-600 hover:text-blue-900"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleEdit(user)}
                        className="text-indigo-600 hover:text-indigo-900"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleToggleStatus(user.id)}
                        className={`${
                          user.isActive ? 'text-red-600 hover:text-red-900' : 'text-green-600 hover:text-green-900'
                        }`}
                        title={user.isActive ? 'Deactivate' : 'Activate'}
                        disabled={isToggling}
                      >
                        {user.isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete"
                        disabled={isDeleting}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {(showAddModal || showEditModal) && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full mx-4">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-medium text-gray-900">
                {showEditModal ? 'Edit User' : 'Add New User'}
              </h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setShowEditModal(false);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Organization
                  </label>
                  <select
                    value={formData.organizationId}
                    onChange={(e) => setFormData(prev => ({ ...prev, organizationId: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">No Organization</option>
                    {organizations.map(org => (
                      <option key={org.id} value={org.id}>{org.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={formData.isActive}
                      onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
                      Active
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isAdmin"
                      checked={formData.isAdmin}
                      onChange={(e) => setFormData(prev => ({ ...prev, isAdmin: e.target.checked }))}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="isAdmin" className="ml-2 block text-sm text-gray-900">
                      Admin User
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setShowEditModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  {isCreating || isUpdating ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && selectedUser && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-medium text-gray-900">
                User Details - {selectedUser.firstName} {selectedUser.lastName}
              </h3>
              <button
                onClick={() => {
                  setShowViewModal(false);
                  setPaymentHistory([]);
                  setPaymentHistoryError(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">
                    Personal Information
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <span className="text-sm font-medium text-gray-700">Name:</span>
                      <p className="text-sm text-gray-900">{selectedUser.firstName} {selectedUser.lastName}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-700">Email:</span>
                      <p className="text-sm text-gray-900">{selectedUser.email}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-700">Organization:</span>
                      <p className="text-sm text-gray-900">
                        {selectedUser.organization ? selectedUser.organization.name : 'No organization'}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">
                    Account Details
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <span className="text-sm font-medium text-gray-700">Role:</span>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ml-2 ${
                        selectedUser.role.name === 'admin' || selectedUser.isAdmin
                          ? 'bg-purple-100 text-purple-800'
                          : selectedUser.role.name === 'owner'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {selectedUser.role.displayName}
                      </span>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-700">Status:</span>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ml-2 ${
                        selectedUser.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {selectedUser.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-700">Created:</span>
                      <p className="text-sm text-gray-900">
                        {formatDate(selectedUser.createdAt)}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-700">Last Updated:</span>
                      <p className="text-sm text-gray-900">
                        {formatDate(selectedUser.updatedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-3">
                  Subscription Information
                </h4>
                <div className="grid grid-cols-1 gap-6">
                  <div>
                    <span className="text-sm font-medium text-gray-700">Subscription Type:</span>
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ml-2 ${
                      selectedUser.subscriptionType === 'FREE'
                        ? 'bg-gray-100 text-gray-800'
                        : selectedUser.subscriptionType === 'INDIVIDUAL'
                        ? 'bg-green-100 text-green-800'
                        : selectedUser.subscriptionType === 'ORGANIZATION_OWNER'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-purple-100 text-purple-800'
                    }`}>
                      {formatSubscriptionType(selectedUser.subscriptionType)}
                    </span>
                  </div>
                  
                  {selectedUser.individualSubscription && (
                    <div>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h5 className="text-sm font-medium text-gray-700 mb-2">Individual Subscription</h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-gray-600">Status:</span>
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ml-2 ${
                              selectedUser.individualSubscription.status === 'ACTIVE'
                                ? 'bg-green-100 text-green-800'
                                : selectedUser.individualSubscription.status === 'CANCELED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {selectedUser.individualSubscription.status}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Stripe Subscription:</span>
                            <span className="text-gray-900 ml-2 font-mono text-xs">{selectedUser.individualSubscription.stripeSubscriptionId}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Current Period:</span>
                            <span className="text-gray-900 ml-2">
                              {formatDate(selectedUser.individualSubscription.currentPeriodStart)} - {formatDate(selectedUser.individualSubscription.currentPeriodEnd)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Cancel at Period End:</span>
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ml-2 ${
                              selectedUser.individualSubscription.cancelAtPeriodEnd 
                                ? 'bg-red-100 text-red-800' 
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {selectedUser.individualSubscription.cancelAtPeriodEnd ? 'Yes' : 'No'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {selectedUser.organizationOwnership && selectedUser.organizationOwnership.length > 0 && (
                    <div>
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <h5 className="text-sm font-medium text-gray-700 mb-3">Organization Ownership</h5>
                        <div className="space-y-4">
                          {selectedUser.organizationOwnership.map((ownership) => (
                            <div key={ownership.id} className="border-l-4 border-blue-400 pl-4">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <h6 className="font-medium text-gray-900">{ownership.organization.name}</h6>
                                  {ownership.organization.description && (
                                    <p className="text-sm text-gray-600">{ownership.organization.description}</p>
                                  )}
                                </div>
                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  ownership.status === 'ACTIVE'
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {ownership.status}
                                </span>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-gray-600">
                                <div>
                                  <span className="font-medium">Subscription ID:</span>
                                  <span className="ml-1 font-mono">{ownership.stripeSubscriptionId}</span>
                                </div>
                                <div>
                                  <span className="font-medium">Period:</span>
                                  <span className="ml-1">
                                    {formatDate(ownership.currentPeriodStart)} - {formatDate(ownership.currentPeriodEnd)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {selectedUser.seatSubscriptions && selectedUser.seatSubscriptions.length > 0 && (
                    <div>
                      <div className="bg-purple-50 p-4 rounded-lg">
                        <h5 className="text-sm font-medium text-gray-700 mb-3">Seat Subscriptions</h5>
                        <div className="space-y-4">
                          {selectedUser.seatSubscriptions.map((seat) => (
                            <div key={seat.id} className="border-l-4 border-purple-400 pl-4">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <h6 className="font-medium text-gray-900">
                                    {seat.seatType} Seats ({seat.quantity})
                                  </h6>
                                  <p className="text-sm text-gray-600">
                                    Organization: {seat.organizationSubscription.organization.name}
                                  </p>
                                </div>
                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  seat.status === 'ACTIVE'
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {seat.status}
                                </span>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-gray-600">
                                <div>
                                  <span className="font-medium">Subscription ID:</span>
                                  <span className="ml-1 font-mono">{seat.stripeSubscriptionId}</span>
                                </div>
                                <div>
                                  <span className="font-medium">Period:</span>
                                  <span className="ml-1">
                                    {formatDate(seat.currentPeriodStart)} - {formatDate(seat.currentPeriodEnd)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Payment History */}
              <div className="mt-6">
                <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-3">
                  Payment Transaction History
                </h4>
                
                {/* Debug info - you can remove this in production */}
                <div className="mb-2 text-xs text-gray-400">
                  Debug: {paymentHistory.length} transactions loaded, Loading: {loadingPaymentHistory.toString()}, Error: {paymentHistoryError || 'none'}
                </div>
                
                {loadingPaymentHistory ? (
                  <div className="flex justify-center items-center py-8">
                    <div className="text-gray-500">Loading payment history...</div>
                  </div>
                ) : paymentHistoryError ? (
                  <div className="text-center py-8">
                    <div className="text-red-500 mb-2">Error loading payment history</div>
                    <div className="text-sm text-gray-500">{paymentHistoryError}</div>
                    <button 
                      onClick={() => fetchUserPaymentHistory(selectedUser.id)}
                      className="mt-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Retry
                    </button>
                  </div>
                ) : paymentHistory.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Date
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Amount
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Description
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Type
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Invoice
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {paymentHistory.map((transaction) => (
                          <tr key={transaction.id} className="hover:bg-gray-50">
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                              {transaction.paidAt ? formatDate(transaction.paidAt) : formatDate(transaction.createdAt)}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 font-medium">
                              {formatCurrency(transaction.amount, transaction.currency)}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap">
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                transaction.status === 'paid'
                                  ? 'bg-green-100 text-green-800'
                                  : transaction.status === 'pending'
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : transaction.status === 'failed'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                              </span>
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                              {transaction.description}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                              <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                                {transaction.subscriptionType}
                              </span>
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                              {transaction.invoiceUrl ? (
                                <a 
                                  href={transaction.invoiceUrl} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 underline"
                                >
                                  {transaction.invoiceNumber || 'View Invoice'}
                                </a>
                              ) : (
                                <span className="text-gray-500">-</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No payment transactions found for this user.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;