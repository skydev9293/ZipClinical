import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGetCallback } from '../hooks/useHttp';
import {
  ArrowLeft,
  Calendar,
  Filter,
  BarChart3,
  DollarSign,
  Zap,
  Clock,
  Download,
  Search,
  FileText,
  TrendingUp,
  Activity
} from 'lucide-react';

interface UserUsageHistory {
  id: string;
  promptId: string;
  promptTitle: string;
  category: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost: number;
  responseTime: number;
  createdAt: string;
  prompt: {
    title: string;
    category: string;
  };
}

interface UserStats {
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  averageResponseTime: number;
  inputTokens: number;
  outputTokens: number;
}

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  createdAt: string;
}

const UserHistory: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [dateFilter, setDateFilter] = useState('7d');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<UserUsageHistory[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);

  const [isLoadingUser, fetchUser] = useGetCallback(`/users/${userId}`, {
    errorMessage: 'Failed to fetch user details',
    onSuccess: ({ data }) => {
      console.log('User details fetched successfully:', data);
      setUser(data.user);
    }
  });

  const [isLoadingHistory, fetchHistory] = useGetCallback(`/openai/usage/user/${userId}`, {
    errorMessage: 'Failed to fetch usage history',
    onSuccess: ({ data }) => {
      console.log('User Histories fetched successfully:', data);
      setHistory(data.usageStats || []);
      setStats(data.summary || {});
    }
  });

  const [isLoadingStats, fetchStats] = useGetCallback(`/openai/usage/stats`, {
    errorMessage: 'Failed to fetch user statistics',
    onSuccess: ({ data }) => {
      console.log('User statistics fetched successfully:', data);
      // setStats(data.summary);
    }
  });

  const mockUser: User = {
    id: '1',
    email: 'john.doe@techcorp.com',
    firstName: 'John',
    lastName: 'Doe',
    isActive: true,
    createdAt: '2024-01-15T10:30:00Z'
  };

  const mockStats: UserStats = {
    totalRequests: 247,
    totalTokens: 485930,
    totalCost: 12.45,
    averageResponseTime: 1.3,
    inputTokens: 242965,
    outputTokens: 242965
  };

  const mockHistory: UserUsageHistory[] = [
    {
      id: '1',
      promptId: 'p1',
      promptTitle: 'Medical Report Analysis',
      category: 'MEDICAL_ANALYSIS',
      inputTokens: 150,
      outputTokens: 300,
      totalTokens: 450,
      cost: 0.009,
      responseTime: 1.2,
      createdAt: '2024-01-22T10:30:00Z',
      prompt: {
        title: 'Medical Report Analysis',
        category: 'MEDICAL_ANALYSIS'
      }
    },
    {
      id: '2',
      promptId: 'p2',
      promptTitle: 'Clinical Notes Generator',
      category: 'CLINICAL_NOTES',
      inputTokens: 200,
      outputTokens: 400,
      totalTokens: 600,
      cost: 0.012,
      responseTime: 1.5,
      createdAt: '2024-01-22T09:15:00Z',
      prompt: {
        title: 'Clinical Notes Generator',
        category: 'CLINICAL_NOTES'
      }
    },
    {
      id: '3',
      promptId: 'p3',
      promptTitle: 'Patient Communication Draft',
      category: 'PATIENT_COMMUNICATION',
      inputTokens: 100,
      outputTokens: 250,
      totalTokens: 350,
      cost: 0.007,
      responseTime: 0.9,
      createdAt: '2024-01-21T16:45:00Z',
      prompt: {
        title: 'Patient Communication Draft',
        category: 'PATIENT_COMMUNICATION'
      }
    }
  ];

  useEffect(() => {
    if (userId) {
      fetchUser();
      fetchHistory();
      fetchStats();
    }
  }, [userId, dateFilter]);

  const currentUser = user || mockUser;
  const currentStats = stats || mockStats;
  const currentHistory = history || mockHistory;

  const categories = ['all', 'SOAP_NOTES', 'BILLING_CODING', 'DIAGNOSTIC_ASSISTANT', 'TELEMEDICINE', 'URGENT_CARE', 'PRIMARY_CARE', 'PREVENTIVE_CARE', 'CLINICAL_REASONING'];

  const filteredHistory = currentHistory.filter((item: UserUsageHistory) => {
    const matchesSearch = item.prompt.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.prompt.category.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'all' || item.prompt.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'MEDICAL_ANALYSIS': return 'bg-blue-100 text-blue-800';
      case 'CLINICAL_NOTES': return 'bg-green-100 text-green-800';
      case 'PATIENT_COMMUNICATION': return 'bg-purple-100 text-purple-800';
      case 'REPORT_GENERATION': return 'bg-orange-100 text-orange-800';
      case 'DATA_EXTRACTION': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const statsCards = [
    {
      title: 'Total Requests',
      value: currentStats.totalRequests,
      icon: Zap,
      color: 'bg-blue-500',
      format: 'number'
    },
    {
      title: 'Total Tokens',
      value: currentStats.totalTokens,
      icon: BarChart3,
      color: 'bg-green-500',
      format: 'tokens'
    },
    {
      title: 'Total Cost',
      value: currentStats.totalCost,
      icon: DollarSign,
      color: 'bg-purple-500',
      format: 'currency'
    },
    {
      title: 'Avg Response Time',
      value: currentStats.averageResponseTime / 1000,
      icon: Clock,
      color: 'bg-orange-500',
      format: 'time'
    }
  ];

  const formatValue = (value: number, format: string) => {
    switch (format) {
      case 'currency':
        return `$${value.toFixed(2)}`;
      case 'time':
        return `${value.toFixed(1)}s`;
      case 'tokens':
        return `${(value / 1000).toFixed(1)}K`;
      case 'number':
        return value.toLocaleString();
      default:
        return value.toString();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/usage')}
            className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {currentUser.firstName} {currentUser.lastName} - Usage History
            </h1>
            <p className="text-gray-600 mt-1">{currentUser.email}</p>
          </div>
        </div>
        <button className="flex items-center px-4 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700">
          <Download className="h-4 w-4 mr-2" />
          Export
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">User Information</h2>
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${currentUser.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}>
            {currentUser.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-center">
            <div className="h-12 w-12 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center mr-4">
              <span className="text-white font-medium text-lg">
                {currentUser.firstName.charAt(0)}{currentUser.lastName.charAt(0)}
              </span>
            </div>
            <div>
              <div className="font-medium text-gray-900">{currentUser.firstName} {currentUser.lastName}</div>
              <div className="text-sm text-gray-500">{currentUser.email}</div>
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-600">Registration Date</div>
            <div className="font-medium text-gray-900">
              {new Date(currentUser.createdAt).toLocaleDateString()}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-600">Account Status</div>
            <div className={`font-medium ${currentUser.isActive ? 'text-green-600' : 'text-red-600'}`}>
              {currentUser.isActive ? 'Active' : 'Inactive'}
            </div>
          </div>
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
                  <span className="text-sm font-medium text-green-600">+8%</span>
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
            <h2 className="text-lg font-semibold text-gray-900">Usage History</h2>
            <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search prompts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category === 'all' ? 'All Categories' : category.replace('_', ' ')}
                  </option>
                ))}
              </select>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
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
                  Prompt
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tokens
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cost
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Response Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoadingHistory ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  </td>
                </tr>
              ) : filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No usage history found matching your criteria
                  </td>
                </tr>
              ) : (
                filteredHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <FileText className="h-5 w-5 text-gray-400 mr-3" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {item.prompt.title}
                          </div>
                          <div className="text-sm text-gray-500">
                            ID: {item.promptId}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(item.prompt.category)}`}>
                        {item.prompt.category.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div className="font-medium">{item.totalTokens.toLocaleString()}</div>
                        <div className="text-xs text-gray-500">
                          In: {item.inputTokens.toLocaleString()} | Out: {item.outputTokens.toLocaleString()}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        ${item.cost.toFixed(4)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-900">
                        <Clock className="h-4 w-4 mr-1 text-gray-400" />
                        {(item.responseTime / 1000).toFixed(1)}s
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        <div>
                          <div>{new Date(item.createdAt).toLocaleDateString()}</div>
                          <div className="text-xs">{new Date(item.createdAt).toLocaleTimeString()}</div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Token Usage Breakdown</h3>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Input Tokens</span>
                <span className="font-medium text-blue-600">
                  {currentStats.inputTokens.toLocaleString()}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{ width: `${(currentStats.inputTokens / currentStats.totalTokens) * 100}%` }}
                ></div>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Output Tokens</span>
                <span className="font-medium text-green-600">
                  {currentStats.outputTokens.toLocaleString()}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-600 h-2 rounded-full"
                  style={{ width: `${(currentStats.outputTokens / currentStats.totalTokens) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Usage Summary</h3>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600 mb-1">
                  {currentStats.totalRequests}
                </div>
                <div className="text-sm text-gray-600">Total Requests</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600 mb-1">
                  {(currentStats.totalTokens / 1000).toFixed(0)}K
                </div>
                <div className="text-sm text-gray-600">Total Tokens</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600 mb-1">
                  ${currentStats.totalCost.toFixed(2)}
                </div>
                <div className="text-sm text-gray-600">Total Cost</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600 mb-1">
                  {(currentStats.averageResponseTime / 1000).toFixed(1)}s
                </div>
                <div className="text-sm text-gray-600">Avg Response</div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Cost per request</span>
                <span className="font-medium">
                  ${(currentStats.totalCost / currentStats.totalRequests).toFixed(4)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm mt-2">
                <span className="text-gray-600">Tokens per request</span>
                <span className="font-medium">
                  {Math.round(currentStats.totalTokens / currentStats.totalRequests)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserHistory;