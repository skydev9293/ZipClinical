import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGetCallback } from '../hooks/useHttp';
import {
  ArrowLeft,
  BarChart3,
  DollarSign,
  Zap,
  Clock,
} from 'lucide-react';
import UsageHistoryTable from '../components/UsageHistoryTable';
import OutputModal from '../components/OutputModal';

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
  model: string;
  outputContet: string; // Note: keeping the typo from API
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
  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<UserUsageHistory[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [selectedItem, setSelectedItem] = useState<UserUsageHistory | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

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

  const mockUser: User = {
    id: '1',
    email: 'john.doe@techcorp.com',
    firstName: 'John',
    lastName: 'Doe',
    isActive: true,
    createdAt: '2024-01-15T10:30:00Z'
  };

  const mockStats: UserStats = {
    totalRequests: 2,
    totalTokens: 973,
    totalCost: 0.00253917,
    averageResponseTime: 11179.5,
    inputTokens: 440,
    outputTokens: 533
  };

  const mockHistory: UserUsageHistory[] = [
    {
      id: '684fae0b21cfe780785c1379',
      promptId: '684bd37cba23d4ed1f46677c',
      promptTitle: 'ICD-10 and CPT Auto-Coder with E/M Billing Level Detection',
      category: 'BILLING_CODING',
      inputTokens: 201,
      outputTokens: 448,
      totalTokens: 649,
      cost: 0.00109167,
      responseTime: 20594,
      createdAt: '2025-06-16T05:39:23.968Z',
      model: 'deepseek-reasoner',
      outputContet: 'Based on the provided input ("Hi"), there is insufficient clinical data to perform the requested analysis.\n\n**To generate the report, please provide the relevant clinical documentation (e.g., SOAP note, patient summary, procedure note) containing details of:**\n\n1.  **The patient\'s condition(s) and symptoms** (for diagnoses and ICD-10 codes).\n2.  **Specific procedures, services, or treatments actually performed** during the encounter (for CPT codes).\n3.  **Details of the medical decision-making, history, and examination** performed during the encounter (for E/M level determination).\n\n**Once this information is provided, I will generate the structured report including:**\n\n*   **Diagnosis:** List of conditions with corresponding ICD-10 codes.\n*   **Procedures (CPT):** List of performed procedures/services with corresponding CPT codes.\n*   **Billing Level:** Suggested E/M code based on the 2021 guidelines, specifying patient type (Office/Outpatient, Inpatient, etc.) and complexity level.',
      prompt: {
        title: 'ICD-10 and CPT Auto-Coder with E/M Billing Level Detection',
        category: 'BILLING_CODING'
      }
    },
    {
      id: '684fadea21cfe780785c1376',
      promptId: '684bd37cba23d4ed1f46677c',
      promptTitle: 'ICD-10 and CPT Auto-Coder with E/M Billing Level Detection',
      category: 'BILLING_CODING',
      inputTokens: 239,
      outputTokens: 85,
      totalTokens: 324,
      cost: 0.0014475,
      responseTime: 1765,
      createdAt: '2025-06-16T05:38:50.332Z',
      model: 'gpt-4o',
      outputContet: 'To provide an analysis based on clinical data, please provide the relevant information such as diagnosis, procedures performed, and any other details necessary for completing the report. Once the data is provided, I can proceed with identifying the diagnosis list, procedures with CPT codes, and suggest an appropriate E/M billing level.',
      prompt: {
        title: 'ICD-10 and CPT Auto-Coder with E/M Billing Level Detection',
        category: 'BILLING_CODING'
      }
    }
  ];

  const getDateRange = (filter: string) => {
    const now = new Date();
    const endDate = now.toISOString().split('T')[0];
    let startDate: string;

    switch (filter) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      case '1y':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    }

    return { startDate, endDate };
  };

  useEffect(() => {
    if (userId) {
      fetchUser();
      
      const { startDate, endDate } = getDateRange(dateFilter);
      const params: any = { startDate, endDate };
      
      if (categoryFilter !== 'all') {
        params.category = categoryFilter;
      }
      
      fetchHistory(params);
    }
  }, [userId, dateFilter, categoryFilter]);

  const handleRowClick = (item: UserUsageHistory) => {
    setSelectedItem(item);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedItem(null);
  };

  const currentUser = user || mockUser;
  const currentStats = stats || mockStats;
  const currentHistory = history.length > 0 ? history : mockHistory;

  const categories = ['all', 'SOAP_NOTES', 'BILLING_CODING', 'DIAGNOSTIC_ASSISTANT', 'TELEMEDICINE', 'URGENT_CARE', 'PRIMARY_CARE', 'PREVENTIVE_CARE', 'CLINICAL_REASONING'];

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
              </div>
              <div className={`${card.color} p-3 rounded-lg`}>
                <card.icon className="h-6 w-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <UsageHistoryTable
        history={currentHistory}
        isLoading={isLoadingHistory}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        dateFilter={dateFilter}
        setDateFilter={setDateFilter}
        categories={categories}
        onRowClick={handleRowClick}
      />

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

      <OutputModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        item={selectedItem}
      />
    </div>
  );
};

export default UserHistory;