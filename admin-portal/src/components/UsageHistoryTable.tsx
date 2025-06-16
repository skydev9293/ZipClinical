import React from 'react';
import {
  Calendar,
  Clock,
  FileText,
  Cpu,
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
  model: string;
  outputContet: string;
  prompt: {
    title: string;
    category: string;
  };
}

interface UsageHistoryTableProps {
  history: UserUsageHistory[];
  isLoading: boolean;
  categoryFilter: string;
  setCategoryFilter: (value: string) => void;
  dateFilter: string;
  setDateFilter: (value: string) => void;
  categories: string[];
  onRowClick: (item: UserUsageHistory) => void;
}

const UsageHistoryTable: React.FC<UsageHistoryTableProps> = ({
  history,
  isLoading,
  categoryFilter,
  setCategoryFilter,
  dateFilter,
  setDateFilter,
  categories,
  onRowClick,
}) => {
  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'SOAP_NOTES': return 'bg-blue-100 text-blue-800';
      case 'BILLING_CODING': return 'bg-green-100 text-green-800';
      case 'DIAGNOSTIC_ASSISTANT': return 'bg-purple-100 text-purple-800';
      case 'TELEMEDICINE': return 'bg-orange-100 text-orange-800';
      case 'URGENT_CARE': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getModelColor = (model: string) => {
    switch (model.toLowerCase()) {
      case 'gpt-4o': return 'bg-blue-100 text-blue-800';
      case 'gpt-4': return 'bg-indigo-100 text-indigo-800';
      case 'gpt-3.5-turbo': return 'bg-cyan-100 text-cyan-800';
      case 'deepseek-reasoner': return 'bg-purple-100 text-purple-800';
      case 'claude-3': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <h2 className="text-lg font-semibold text-gray-900">Usage History</h2>
          <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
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
                Model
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
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                </td>
              </tr>
            ) : history.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                  No usage history found matching your criteria
                </td>
              </tr>
            ) : (
              history.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-gray-50 cursor-pointer transition-colors duration-150"
                  onClick={() => onRowClick(item)}
                >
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
                    <div className="flex items-center">
                      <Cpu className="h-4 w-4 text-gray-400 mr-2" />
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getModelColor(item.model)}`}>
                        {item.model}
                      </span>
                    </div>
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
  );
};

export default UsageHistoryTable;