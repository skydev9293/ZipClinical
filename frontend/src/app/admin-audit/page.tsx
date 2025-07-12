'use client'

import React, { useState, useEffect } from 'react'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts'
import { 
  Calendar, 
  Users, 
  Trophy, 
  AlertTriangle, 
  TrendingUp, 
  Clock, 
  Search, 
  Filter,
  Medal,
  UserX,
  Award,
  Activity,
  RefreshCw,
  ChevronDown,
  ChevronUp
} from 'lucide-react'
import { taskService } from '../../lib/api/services/task.service'
import { 
  AuditStatsResponse, 
  TopPerformersResponse, 
  TaskCreatorsResponse, 
  NoCompletionsResponse, 
  LeaderboardResponse, 
  AuditSummaryResponse 
} from '../../lib/api/types'
import { authService } from '../../lib/api/services/auth.service'
import { useRouter } from 'next/navigation'

const AdminAuditDashboard = () => {
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [selectedView, setSelectedView] = useState<'overview' | 'stats' | 'leaderboard' | 'performance'>('overview')
  const [timeframe, setTimeframe] = useState('30')
  const [dateRange, setDateRange] = useState({ from: '', to: '' })
  const [selectedUser, setSelectedUser] = useState('')
  const [selectedTaskType, setSelectedTaskType] = useState('')
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({})
  
  // Data states
  const [auditStats, setAuditStats] = useState<AuditStatsResponse | null>(null)
  const [topPerformers, setTopPerformers] = useState<TopPerformersResponse | null>(null)
  const [taskCreators, setTaskCreators] = useState<TaskCreatorsResponse | null>(null)
  const [noCompletions, setNoCompletions] = useState<NoCompletionsResponse | null>(null)
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null)
  const [summary, setSummary] = useState<AuditSummaryResponse | null>(null)

  const router = useRouter()

  useEffect(() => {
    const user = authService.getCurrentUserFromStorage()
    setCurrentUser(user)
    
    if (!user?.isAdmin) {
      router.push('/dashboard')
      return
    }
    
    loadAllData()
  }, [timeframe, dateRange, selectedUser, selectedTaskType])

  const loadAllData = async () => {
    try {
      setLoading(true)
      
      const params = {
        days: timeframe,
        ...(dateRange.from && dateRange.to && { dateFrom: dateRange.from, dateTo: dateRange.to }),
        ...(selectedUser && { userId: selectedUser }),
        ...(selectedTaskType && { taskTypeId: selectedTaskType })
      }
      
      const [
        auditStatsData,
        topPerformersData,
        taskCreatorsData,
        noCompletionsData,
        leaderboardData,
        summaryData
      ] = await Promise.all([
        taskService.getAdminAuditStats(params),
        taskService.getTopPerformers(timeframe),
        taskService.getMostTaskCreators(timeframe),
        taskService.getUsersWithNoCompletions(timeframe),
        taskService.getCompletionLeaderboard(timeframe),
        taskService.getAuditSummary(timeframe)
      ])
      
      setAuditStats(auditStatsData)
      setTopPerformers(topPerformersData)
      setTaskCreators(taskCreatorsData)
      setNoCompletions(noCompletionsData)
      setLeaderboard(leaderboardData)
      setSummary(summaryData)
    } catch (error) {
      console.error('Error loading audit data:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleCardExpansion = (cardId: string) => {
    setExpandedCards(prev => ({
      ...prev,
      [cardId]: !prev[cardId]
    }))
  }

  const quickTimeframes = [
    { label: 'Last 7 Days', value: '7' },
    { label: 'Last 30 Days', value: '30' },
    { label: 'Last 90 Days', value: '90' },
    { label: 'Last 365 Days', value: '365' }
  ]

  const quickActions = [
    { 
      label: 'Top Performers', 
      icon: Trophy, 
      color: 'bg-green-500', 
      action: () => setSelectedView('performance'),
      description: 'Users with most completed tasks'
    },
    { 
      label: 'Most Task Creators', 
      icon: Users, 
      color: 'bg-blue-500', 
      action: () => setSelectedView('stats'),
      description: 'Users who create the most tasks'
    },
    { 
      label: 'No Completed Tasks', 
      icon: UserX, 
      color: 'bg-red-500', 
      action: () => setSelectedView('performance'),
      description: 'Users with zero completions'
    },
    { 
      label: 'Leaderboard', 
      icon: Medal, 
      color: 'bg-purple-500', 
      action: () => setSelectedView('leaderboard'),
      description: 'Complete performance rankings'
    }
  ]

  const getChartColors = () => ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4']

  if (!currentUser?.isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-lg text-center">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Access Denied</h1>
          <p className="text-slate-600">You need admin privileges to access this page.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Activity className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold text-slate-900">Admin Audit Dashboard</h1>
                <p className="text-sm text-slate-600">Staff Performance & Task Accountability</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={loadAllData}
                disabled={loading}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <Filter className="w-5 h-5 text-slate-600" />
            <h2 className="text-lg font-semibold text-slate-900">Filters</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Time Period</label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="7">Last 7 Days</option>
                <option value="30">Last 30 Days</option>
                <option value="90">Last 90 Days</option>
                <option value="365">Last Year</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Date From</label>
              <input
                type="date"
                value={dateRange.from}
                onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Date To</label>
              <input
                type="date"
                value={dateRange.to}
                onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">User</label>
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Users</option>
                {auditStats?.userStats.map(stat => (
                  <option key={stat.user.id} value={stat.user.id}>
                    {stat.user.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {quickActions.map((action, index) => (
            <button
              key={index}
              onClick={action.action}
              className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow group"
            >
              <div className="flex items-center space-x-4">
                <div className={`w-12 h-12 ${action.color} rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform`}>
                  <action.icon className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 text-left">
                  <h3 className="text-lg font-semibold text-slate-900">{action.label}</h3>
                  <p className="text-sm text-slate-600">{action.description}</p>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* View Navigation */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 mb-8">
          <div className="flex border-b border-slate-200">
            {[
              { key: 'overview', label: 'Overview', icon: Activity },
              { key: 'stats', label: 'User Statistics', icon: Users },
              { key: 'leaderboard', label: 'Leaderboard', icon: Trophy },
              { key: 'performance', label: 'Performance', icon: TrendingUp }
            ].map(view => (
              <button
                key={view.key}
                onClick={() => setSelectedView(view.key as any)}
                className={`flex items-center space-x-2 px-6 py-4 border-b-2 font-medium text-sm ${
                  selectedView === view.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                <view.icon className="w-4 h-4" />
                <span>{view.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Main Content */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="space-y-8">
            {selectedView === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Overall Stats */}
                <div className="lg:col-span-2">
                  <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">Overall Statistics</h3>
                    {auditStats && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-4 bg-blue-50 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600">{auditStats.overallStats.totalTasksCreated}</div>
                          <div className="text-sm text-slate-600">Total Tasks Created</div>
                        </div>
                        <div className="text-center p-4 bg-green-50 rounded-lg">
                          <div className="text-2xl font-bold text-green-600">{auditStats.overallStats.totalTasksCompleted}</div>
                          <div className="text-sm text-slate-600">Total Tasks Completed</div>
                        </div>
                        <div className="text-center p-4 bg-purple-50 rounded-lg">
                          <div className="text-2xl font-bold text-purple-600">{auditStats.overallStats.totalTasksAssigned}</div>
                          <div className="text-sm text-slate-600">Total Tasks Assigned</div>
                        </div>
                        <div className="text-center p-4 bg-orange-50 rounded-lg">
                          <div className="text-2xl font-bold text-orange-600">{auditStats.overallStats.overallCompletionRate}%</div>
                          <div className="text-sm text-slate-600">Overall Completion Rate</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Activity</h3>
                  <div className="space-y-3">
                    {summary?.summary.recentActivity.slice(0, 5).map((activity, index) => (
                      <div key={index} className="flex items-center space-x-3 p-3 bg-slate-50 rounded-lg">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-slate-900">{activity.description}</p>
                          <p className="text-xs text-slate-600">{activity.user}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {selectedView === 'stats' && auditStats && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">User Performance Statistics</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-200">
                          <th className="text-left py-3 px-4 font-medium text-slate-700">User</th>
                          <th className="text-right py-3 px-4 font-medium text-slate-700">Created</th>
                          <th className="text-right py-3 px-4 font-medium text-slate-700">Completed</th>
                          <th className="text-right py-3 px-4 font-medium text-slate-700">Assigned</th>
                          <th className="text-right py-3 px-4 font-medium text-slate-700">Completion Rate</th>
                          <th className="text-right py-3 px-4 font-medium text-slate-700">C/A Ratio</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditStats.userStats.map((stat, index) => (
                          <tr key={index} className="border-b border-slate-100">
                            <td className="py-3 px-4">
                              <div>
                                <div className="font-medium text-slate-900">{stat.user.name}</div>
                                <div className="text-sm text-slate-600">{stat.user.role}</div>
                              </div>
                            </td>
                            <td className="text-right py-3 px-4 text-slate-900">{stat.stats.tasksCreated}</td>
                            <td className="text-right py-3 px-4 text-slate-900">{stat.stats.tasksCompleted}</td>
                            <td className="text-right py-3 px-4 text-slate-900">{stat.stats.tasksAssigned}</td>
                            <td className="text-right py-3 px-4">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                stat.stats.completionRatio >= 80 ? 'bg-green-100 text-green-800' :
                                stat.stats.completionRatio >= 60 ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {stat.stats.completionRatio}%
                              </span>
                            </td>
                            <td className="text-right py-3 px-4 text-slate-900">{stat.stats.creationVsCompletionRatio}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {selectedView === 'leaderboard' && leaderboard && (
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Completion Leaderboard</h3>
                <div className="space-y-4">
                  {leaderboard.leaderboard.map((entry, index) => (
                    <div key={index} className="flex items-center space-x-4 p-4 bg-slate-50 rounded-lg">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
                        entry.rank === 1 ? 'bg-yellow-500' :
                        entry.rank === 2 ? 'bg-gray-400' :
                        entry.rank === 3 ? 'bg-amber-600' :
                        'bg-slate-500'
                      }`}>
                        {entry.rank}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-slate-900">{entry.user.name}</div>
                        <div className="text-sm text-slate-600">{entry.user.role}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-slate-900">{entry.performance.completedTasks}</div>
                        <div className="text-sm text-slate-600">Completed</div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-blue-600">{entry.performance.completionRate}%</div>
                        <div className="text-sm text-slate-600">Rate</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedView === 'performance' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Top Performers */}
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-slate-900">Top Performers</h3>
                    <Trophy className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="space-y-3">
                    {topPerformers?.topPerformers.slice(0, 5).map((performer, index) => (
                      <div key={index} className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                        <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                          {index + 1}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-slate-900">{performer.user.name}</div>
                          <div className="text-sm text-slate-600">{performer.user.role}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-green-600">{performer.completedTasks}</div>
                          <div className="text-xs text-slate-600">tasks</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Users with No Completions */}
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-slate-900">No Completions</h3>
                    <UserX className="w-5 h-5 text-red-600" />
                  </div>
                  <div className="space-y-3">
                    {noCompletions?.usersWithNoCompletions.slice(0, 5).map((user, index) => (
                      <div key={index} className="flex items-center space-x-3 p-3 bg-red-50 rounded-lg">
                        <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white">
                          <UserX className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-slate-900">{user.user.name}</div>
                          <div className="text-sm text-slate-600">{user.user.role}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-red-600">{user.createdTasks}</div>
                          <div className="text-xs text-slate-600">created</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminAuditDashboard 