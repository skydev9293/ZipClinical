import React from 'react';
import {
  Plus,
  ChevronDown,
  Search,
  Filter,
  X,
  User,
  FlaskConical,
  ClipboardList,
  Globe,
  CheckCircle2
} from 'lucide-react';
import { TaskStatus, TaskType } from '@/lib/api/services/taskmeta.service';

type TabType = 'all-tasks' | 'general' | 'lab' | 'imaging' | 'my-tasks' | 'done-tasks';

interface TaskFiltersProps {
  activeTab: TabType;
  searchTerm: string;
  statusFilter: string;
  typeFilter: string;
  dueDateFilter: string;
  assigneeFilter: string;
  showAdvancedFilters: boolean;
  filteredTaskStatuses: TaskStatus[];
  filteredTaskTypes: TaskType[];
  totalTasks: number;
  canCreateTask: boolean;
  isPersonalAccount: boolean;
  canManageAllTasks: boolean;
  onTabChange: (tab: TabType) => void;
  onSearchChange: (term: string) => void;
  onStatusFilter: (statusId: string) => void;
  onTypeFilter: (typeId: string) => void;
  onDueDateFilter: (filter: string) => void;
  onAssigneeFilter: (filter: string) => void;
  onToggleAdvancedFilters: () => void;
  onCreateTask: () => void;
  onClearAllFilters: () => void;
}

const TaskFilters: React.FC<TaskFiltersProps> = ({
  activeTab,
  searchTerm,
  statusFilter,
  typeFilter,
  dueDateFilter,
  assigneeFilter,
  showAdvancedFilters,
  filteredTaskStatuses,
  filteredTaskTypes,
  totalTasks,
  canCreateTask,
  isPersonalAccount,
  canManageAllTasks,
  onTabChange,
  onSearchChange,
  onStatusFilter,
  onTypeFilter,
  onDueDateFilter,
  onAssigneeFilter,
  onToggleAdvancedFilters,
  onCreateTask,
  onClearAllFilters
}) => {
  const getTabTitle = () => {
    switch (activeTab) {
      case 'general':
        return 'General Tasks';
      case 'lab':
        return 'Lab Tasks';
      case 'imaging':
        return 'Imaging Tasks';
      case 'my-tasks':
        return 'My Tasks';
      case 'all-tasks':
        return 'All Tasks';
      case 'done-tasks':
        return 'Completed Tasks';
      default:
        return 'Tasks';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm">
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8 px-6" aria-label="Tabs">
          {!isPersonalAccount && (
            <button
              onClick={() => onTabChange('all-tasks')}
              className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'all-tasks'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <Globe className="w-4 h-4" />
              All Tasks
            </button>
          )}
          <button
            onClick={() => onTabChange('my-tasks')}
            className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'my-tasks'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            <User className="w-4 h-4" />
            My Tasks
          </button>
          <button
            onClick={() => onTabChange('general')}
            className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'general'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            <ClipboardList className="w-4 h-4" />
            General Tasks
          </button>
          <button
            onClick={() => onTabChange('lab')}
            className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'lab'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            <FlaskConical className="w-4 h-4" />
            Lab Tasks
          </button>
          <button
            onClick={() => onTabChange('imaging')}
            className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'imaging'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            <Globe className="w-4 h-4" />
            Imaging Tasks
          </button>
          {canManageAllTasks && (
            <button
              onClick={() => onTabChange('done-tasks')}
              className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'done-tasks'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              Completed Tasks
            </button>
          )}

        </nav>
      </div>

      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">
            {getTabTitle()}
          </h2>
          <div className="flex items-center space-x-3">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by patient, assignee, type, status, description, dates..."
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                className={`pl-10 pr-4 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 w-64 text-sm ${searchTerm ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
                  }`}
              />
              {searchTerm && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              {searchTerm && (
                <div className="absolute top-full left-0 mt-1 px-2 py-1 bg-gray-800 text-white text-xs rounded shadow-lg whitespace-nowrap z-10">
                  {totalTasks} result{totalTasks !== 1 ? 's' : ''} found
                </div>
              )}
            </div>

            {/* Enhanced Filter Toggle */}
            <button
              onClick={onToggleAdvancedFilters}
              className={`px-3 py-2 border rounded-lg flex items-center gap-2 text-sm ${showAdvancedFilters
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
            >
              <Filter className="w-4 h-4" />
              Filters
              <ChevronDown className={`w-4 h-4 transition-transform ${showAdvancedFilters ? 'rotate-180' : ''}`} />
            </button>

            {/* Create Task Button */}
            <button
              onClick={onCreateTask}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm ${canCreateTask
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              disabled={!canCreateTask}
              title={canCreateTask ? 'Create new task' : 'You do not have permission to create tasks'}
            >
              <Plus className="w-4 h-4" />
              Create Task
            </button>
          </div>
        </div>

        {/* Enhanced Filters Panel */}
        {showAdvancedFilters && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Task Type</label>
                <select
                  value={typeFilter}
                  onChange={(e) => onTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:border-blue-500 text-gray-900 text-sm"
                >
                  <option value="all">All Types</option>
                  {filteredTaskTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => onStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:border-blue-500 text-gray-900 text-sm"
                >
                  <option value="all">All Statuses</option>
                  {filteredTaskStatuses.map((status) => (
                    <option key={status.id} value={status.id}>
                      {status.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <select
                  value={dueDateFilter}
                  onChange={(e) => onDueDateFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:border-blue-500 text-gray-900 text-sm"
                >
                  <option value="all">All Dates</option>
                  <option value="overdue">Overdue</option>
                  <option value="today">Due Today</option>
                  <option value="this-week">This Week</option>
                  <option value="next-week">Next Week</option>
                  <option value="no-date">No Due Date</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={onClearAllFilters}
                  className="w-full px-3 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-100"
                >
                  Clear All Filters
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskFilters; 