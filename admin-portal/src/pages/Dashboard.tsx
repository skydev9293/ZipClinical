import React, { useEffect } from 'react';
import { useGetCallback } from '../hooks/useHttp';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  Building, 
  UserCheck, 
  Activity,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Calendar,
  BarChart3,
  DollarSign,
  Zap,
  Clock,
  FileText
} from 'lucide-react';

interface DashboardStats {
  totalUsers: number;
  totalCompanies: number;
  activeUsers: number;
  inactiveUsers: number;
  recentActivity: number;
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

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  
  const [isLoading, fetchStats, stats] = useGetCallback('/dashboard/stats', {
    errorMessage: 'Failed to fetch dashboard statistics'
  });

  const [isLoadingUsage, fetchUsageStats, usageStats] = useGetCallback('/usage/all-stats', {
    errorMessage: 'Failed to fetch usage statistics'
  });

  const [isLoadingActivity, fetchActivity, activities] = useGetCallback('/dashboard/recent-activity', {
    errorMessage: 'Failed to fetch recent activities'
  });

  useEffect(() => {
    fetchStats();
    fetchUsageStats();
    fetchActivity();
  }, []);

  const mockStats: DashboardStats = {
    totalUsers: 1247,
    totalCompanies: 89,
    activeUsers: 1156,
    inactiveUsers: 91,
    recentActivity: 24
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
    recentUsage: []
  };

  const currentUsageStats = usageStats || mockUsageStats;

  const statsCards = [
    {
      title: 'Total Users',
      value: stats?.totalUsers || mockStats.totalUsers,
      icon: Users,
      change: '+12%',
      changeType: 'increase',
      color: 'bg-blue-500'
    },
    {
      title: 'API Requests',
      value: currentUsageStats.summary.totalRequests,
      icon: Zap,
      change: '+25%',
      changeType: 'increase',
      color: 'bg-green-500',
      format: 'number'
    },
    {
      title: 'Total Cost',
      value: currentUsageStats.summary.totalCost,
      icon: DollarSign,
      change: '+18%',
      changeType: 'increase',
      color: 'bg-purple-500',
      format: 'currency'
    },
    {
      title: 'Avg Response Time',
      value: currentUsageStats.summary.averageResponseTime,
      icon: Clock,
      change: '-5%',
      changeType: 'decrease',
      color: 'bg-orange-500',
      format: 'time'
    }
  ];

  const formatValue = (value: number, format?: string) => {
    switch (format) {
      case 'currency':
        return `${value.toFixed(2)}`;
      case 'time':
        return `${value.toFixed(1)}s`;
      case 'number':
        return value.toLocaleString();
      default:
        return value.toLocaleString();
    }
  };

  const mockActivities = [
    { id: 1, action: 'New API request processed', user: 'john.doe@example.com', time: '2 minutes ago', type: 'api' },
    { id: 2, action: 'User registered', user: 'jane.smith@example.com', time: '15 minutes ago', type: 'user' },
    { id: 3, action: 'High token usage detected', user: 'mike.johnson@example.com', time: '1 hour ago', type: 'warning' },
    { id: 4, action: 'New prompt created', user: 'Admin', time: '2 hours ago', type: 'prompt' },
    { id: 5, action: 'User deactivated', user: 'inactive.user@example.com', time: '3 hours ago', type: 'user' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome back to your admin portal</p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="flex items-center text-sm text-gray-500">
            <Calendar className="h-4 w-4 mr-1" />
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((card, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">{card.title}</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatValue(card.value, card.format)}
                </p>
                <div className="flex items-center mt-2">
                  {card.changeType === 'increase' ? (
                    <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                  )}
                  <span className={`text-sm font-medium ${
                    card.changeType === 'increase' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {card.change}
                  </span>
                  <span className="text-sm text-gray-500 ml-1">vs last month</span>
                </div>
              </div>
              <div className={`${card.color} p-3 rounded-lg`}>
                <card.icon className="h-6 w-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Usage Overview</h2>
              <button 
                onClick={() => navigate('/usage')}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center"
              >
                View details
                <ArrowRight className="h-4 w-4 ml-1" />
              </button>
            </div>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600 mb-1">
                  {(currentUsageStats.summary.totalTokens / 1000000).toFixed(1)}M
                </div>
                <div className="text-sm text-gray-600">Total Tokens</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600 mb-1">
                  {currentUsageStats.summary.totalRequests.toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">API Calls</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600 mb-1">
                  ${currentUsageStats.summary.totalCost.toFixed(0)}
                </div>
                <div className="text-sm text-gray-600">Total Cost</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600 mb-1">
                  {currentUsageStats.summary.averageResponseTime.toFixed(1)}s
                </div>
                <div className="text-sm text-gray-600">Avg Response</div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
              <button className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center">
                View all
                <ArrowRight className="h-4 w-4 ml-1" />
              </button>
            </div>
          </div>
          <div className="p-6">
            {isLoadingActivity ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="space-y-4">
                {(activities || mockActivities).map((activity: any) => (
                  <div key={activity.id} className="flex items-start space-x-3">
                    <div className={`flex-shrink-0 w-2 h-2 rounded-full mt-2 ${
                      activity.type === 'api' ? 'bg-green-500' :
                      activity.type === 'user' ? 'bg-blue-500' :
                      activity.type === 'warning' ? 'bg-orange-500' :
                      activity.type === 'prompt' ? 'bg-purple-500' : 'bg-gray-500'
                    }`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-gray-900">{activity.action}</p>
                      <p className="text-sm text-gray-500">{activity.user}</p>
                      <p className="text-xs text-gray-400 mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button 
              onClick={() => navigate('/users')}
              className="flex flex-col items-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors group"
            >
              <Users className="h-8 w-8 text-gray-400 group-hover:text-blue-600 mb-2" />
              <span className="text-sm font-medium text-gray-700 group-hover:text-blue-600">Manage Users</span>
            </button>
            <button 
              onClick={() => navigate('/prompts')}
              className="flex flex-col items-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors group"
            >
              <FileText className="h-8 w-8 text-gray-400 group-hover:text-green-600 mb-2" />
              <span className="text-sm font-medium text-gray-700 group-hover:text-green-600">Manage Prompts</span>
            </button>
            <button 
              onClick={() => navigate('/usage')}
              className="flex flex-col items-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors group"
            >
              <BarChart3 className="h-8 w-8 text-gray-400 group-hover:text-purple-600 mb-2" />
              <span className="text-sm font-medium text-gray-700 group-hover:text-purple-600">View Usage</span>
            </button>
            <button 
              onClick={() => navigate('/settings')}
              className="flex flex-col items-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-orange-500 hover:bg-orange-50 transition-colors group"
            >
              <UserCheck className="h-8 w-8 text-gray-400 group-hover:text-orange-600 mb-2" />
              <span className="text-sm font-medium text-gray-700 group-hover:text-orange-600">Settings</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;