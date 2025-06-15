import React, { useEffect } from 'react';
import { useGetCallback } from '../hooks/useHttp';
import { 
  Users, 
  Building, 
  UserCheck, 
  Activity,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Calendar,
  BarChart3
} from 'lucide-react';

interface DashboardStats {
  totalUsers: number;
  totalCompanies: number;
  activeUsers: number;
  inactiveUsers: number;
  recentActivity: number;
}

const Dashboard: React.FC = () => {
  const [isLoading, fetchStats, stats] = useGetCallback('/dashboard/stats', {
    errorMessage: 'Failed to fetch dashboard statistics'
  });

  const [isLoadingActivity, fetchActivity, activities] = useGetCallback('/dashboard/recent-activity', {
    errorMessage: 'Failed to fetch recent activities'
  });

  useEffect(() => {
    // fetchStats();
    // fetchActivity();
  }, []);

  const mockStats: DashboardStats = {
    totalUsers: 1247,
    totalCompanies: 89,
    activeUsers: 1156,
    inactiveUsers: 91,
    recentActivity: 24
  };

  const mockActivities = [
    { id: 1, action: 'New user registered', user: 'john.doe@example.com', time: '2 minutes ago', type: 'user' },
    { id: 2, action: 'Company updated profile', user: 'TechCorp Inc.', time: '15 minutes ago', type: 'company' },
    { id: 3, action: 'User deactivated', user: 'jane.smith@example.com', time: '1 hour ago', type: 'user' },
    { id: 4, action: 'New company registered', user: 'HealthTech Solutions', time: '2 hours ago', type: 'company' },
    { id: 5, action: 'Role permissions updated', user: 'Admin Role', time: '3 hours ago', type: 'role' }
  ];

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
      title: 'Companies',
      value: stats?.totalCompanies || mockStats.totalCompanies,
      icon: Building,
      change: '+5%',
      changeType: 'increase',
      color: 'bg-green-500'
    },
    {
      title: 'Active Users',
      value: stats?.activeUsers || mockStats.activeUsers,
      icon: UserCheck,
      change: '+8%',
      changeType: 'increase',
      color: 'bg-purple-500'
    },
    {
      title: 'Recent Activity',
      value: stats?.recentActivity || mockStats.recentActivity,
      icon: Activity,
      change: '-3%',
      changeType: 'decrease',
      color: 'bg-orange-500'
    }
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((card, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">{card.title}</p>
                <p className="text-2xl font-bold text-gray-900">
                  {card.value.toLocaleString()}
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
        {/* Recent Activity */}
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
                      activity.type === 'user' ? 'bg-blue-500' :
                      activity.type === 'company' ? 'bg-green-500' : 'bg-purple-500'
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

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-4">
              <button className="flex flex-col items-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors group">
                <Users className="h-8 w-8 text-gray-400 group-hover:text-blue-600 mb-2" />
                <span className="text-sm font-medium text-gray-700 group-hover:text-blue-600">Add User</span>
              </button>
              <button className="flex flex-col items-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors group">
                <Building className="h-8 w-8 text-gray-400 group-hover:text-green-600 mb-2" />
                <span className="text-sm font-medium text-gray-700 group-hover:text-green-600">Add Company</span>
              </button>
              <button className="flex flex-col items-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors group">
                <UserCheck className="h-8 w-8 text-gray-400 group-hover:text-purple-600 mb-2" />
                <span className="text-sm font-medium text-gray-700 group-hover:text-purple-600">Manage Roles</span>
              </button>
              <button className="flex flex-col items-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-orange-500 hover:bg-orange-50 transition-colors group">
                <BarChart3 className="h-8 w-8 text-gray-400 group-hover:text-orange-600 mb-2" />
                <span className="text-sm font-medium text-gray-700 group-hover:text-orange-600">View Reports</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* User Status Overview */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">User Status Overview</h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-24 h-24 mx-auto bg-gradient-to-r from-green-400 to-green-600 rounded-full flex items-center justify-center mb-4">
                <span className="text-2xl font-bold text-white">
                  {Math.round((mockStats.activeUsers / mockStats.totalUsers) * 100)}%
                </span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Active Users</h3>
              <p className="text-gray-600">{mockStats.activeUsers.toLocaleString()} users online</p>
            </div>
            <div className="text-center">
              <div className="w-24 h-24 mx-auto bg-gradient-to-r from-red-400 to-red-600 rounded-full flex items-center justify-center mb-4">
                <span className="text-2xl font-bold text-white">
                  {Math.round((mockStats.inactiveUsers / mockStats.totalUsers) * 100)}%
                </span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Inactive Users</h3>
              <p className="text-gray-600">{mockStats.inactiveUsers.toLocaleString()} users offline</p>
            </div>
            <div className="text-center">
              <div className="w-24 h-24 mx-auto bg-gradient-to-r from-blue-400 to-blue-600 rounded-full flex items-center justify-center mb-4">
                <span className="text-2xl font-bold text-white">
                  {mockStats.totalCompanies}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Companies</h3>
              <p className="text-gray-600">Total registered companies</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;