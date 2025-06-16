import React, { useEffect, useState } from 'react';
import { useGetCallback } from '../hooks/useHttp';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  Eye,
  Calendar,
  BarChart3,
  DollarSign,
  Zap,
  Clock,
  Users,
  TrendingUp,
  Download,
  RefreshCw
} from 'lucide-react';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UsageStats {
  summary: {
    totalRequests: number;
    totalTokens: number;
    totalCost: number;
    inputTokens: number;
    outputTokens: number;
    averageResponseTime: number;
  };
  recentUsage: any[];
}

const Usage: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState('7d');
  const [users, setUsers] = useState<User[]>([]);
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);

  const [isLoadingUsers, fetchUsersList] = useGetCallback('/users', {
    errorMessage: 'Failed to fetch users'
  });

  const [isLoadingStats, fetchUsageStatsList] = useGetCallback('/openai/usage/all-stats', {
    errorMessage: 'Failed to fetch usage statistics'
  });
  const fetchUsers = async () => {
    const { data } = await fetchUsersList();
    setUsers(data.users || []);
  };
  const fetchUsageStats = async () => {
    const data = await fetchUsageStatsList();
    setUsageStats(data.stats || null);
  };

  const mockUsageStats: UsageStats = {
    summary: {
      totalRequests: 15847,
      totalTokens: 2847593,
      totalCost: 142.85,
      inputTokens: 1423847,
      outputTokens: 1423746,
      averageResponseTime: 1.2
    },
    recentUsage: [
      {
        id: '1',
        user: { email: 'john.doe@techcorp.com', firstName: 'John', lastName: 'Doe' },
        totalTokens: 1250,
        totalCost: 0.025,
        requestCount: 5,
        lastUsed: '2024-01-22T10:30:00Z'
      },
      {
        id: '2',
        user: { email: 'jane.smith@healthtech.com', firstName: 'Jane', lastName: 'Smith' },
        totalTokens: 2340,
        totalCost: 0.047,
        requestCount: 8,
        lastUsed: '2024-01-22T09:15:00Z'
      }
    ]
  };

  useEffect(() => {
    fetchUsers();
    fetchUsageStats();
  }, []);

  const handleViewUserHistory = (userId: string) => {
    navigate(`/usage/user/${userId}`);
  };

  const handleRefresh = () => {
    fetchUsers();
    fetchUsageStats();
  };

  const filteredUsers = (users).filter((user: User) => {
    const matchesSearch = user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'active' && user.isActive) ||
      (statusFilter === 'inactive' && !user.isActive);

    return matchesSearch && matchesStatus;
  });

  const currentStats = usageStats || mockUsageStats;

  const statsCards = [
    {
      title: 'Total API Requests',
      value: currentStats.summary.totalRequests,
      icon: Zap,
      color: 'bg-blue-500',
      format: 'number'
    },
    {
      title: 'Total Tokens Used',
      value: currentStats.summary.totalTokens,
      icon: BarChart3,
      color: 'bg-green-500',
      format: 'tokens'
    },
    {
      title: 'Total Cost',
      value: currentStats.summary.totalCost,
      icon: DollarSign,
      color: 'bg-purple-500',
      format: 'currency'
    },
    {
      title: 'Avg Response Time',
      value: currentStats.summary.averageResponseTime,
      icon: Clock,
      color: 'bg-orange-500',
      format: 'time'
    }
  ];

  const formatValue = (value: number, format: string) => {
    switch (format) {
      case 'currency':
        return `${value.toFixed(2)}`;
      case 'time':
        return `${value.toFixed(1)}s`;
      case 'tokens':
        return `${(value / 1000000).toFixed(1)}M`;
      case 'number':
        return value.toLocaleString();
      default:
        return value.toString();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usage Analytics</h1>
          <p className="text-gray-600 mt-1">Monitor API usage and user activity</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleRefresh}
            className="flex items-center px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </button>
          <button className="flex items-center px-3 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700">
            <Download className="h-4 w-4 mr-2" />
            Export
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((card, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">{card.title}</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatValue(card.value, card.format)}
                </p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                  <span className="text-sm font-medium text-green-600">+12%</span>
                  <span className="text-sm text-gray-500 ml-1">vs last week</span>
                </div>
              </div>
              <div className={`${card.color} p-3 rounded-lg`}>
                <card.icon className="h-6 w-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <h2 className="text-lg font-semibold text-gray-900">User List</h2>
            <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="1y">Last year</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Activity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Registration Date
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoadingUsers ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    No users found matching your criteria
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => handleViewUserHistory(user.id)}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center">
                          <span className="text-white font-medium">
                            {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                          </span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {user.firstName} {user.lastName}
                          </div>
                          <div className="text-sm text-gray-500">
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                        }`}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {new Date(user.updatedAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {new Date(user.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewUserHistory(user.id);
                        }}
                        className="text-blue-600 hover:text-blue-900 p-1 rounded flex items-center"
                        title="View Usage History"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View History
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Usage;