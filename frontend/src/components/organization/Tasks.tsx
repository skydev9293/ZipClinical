import React, { useState, useEffect } from 'react';
import {
  Clock,
  Plus,
  Edit3,
  Trash2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  ClipboardList,
  File,
  X,
  StickyNote,
  FileText,
  FileSpreadsheet,
  ImageIcon,
  Paperclip,
  Settings,
  User,
  ChevronDown,
  Search,
  Filter,
  Globe,
  Calendar,
  CheckCircle2
} from 'lucide-react';
import { Task, GetTasksQuery } from '@/lib/api/types';
import { useNotification } from '../NotificationContainer';
import { taskMetaService, TaskStatus, TaskType } from '@/lib/api/services/taskmeta.service';
import { taskService } from '@/lib/api/services/task.service';
import { StatePersistenceManager } from '@/lib/utils/statePersistence';
import TaskModal from './TaskModal';

type TabType = 'all-tasks' | 'lab' | 'non-lab' | 'my-tasks';

interface TaskManagementProps {
  className?: string;
  isDashboard?: boolean;
}

const TaskManagement: React.FC<TaskManagementProps> = ({ className, isDashboard = false }) => {
  const { addNotification } = useNotification();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [taskStatuses, setTaskStatuses] = useState<TaskStatus[]>([]);
  const [taskTypes, setTaskTypes] = useState<TaskType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [activeTab, setActiveTab] = useState<TabType>('my-tasks');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [dueDateFilter, setDueDateFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTasks, setTotalTasks] = useState(0);
  const [itemsPerPage] = useState(10);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const [taskModalInitialTab, setTaskModalInitialTab] = useState<'details' | 'comments' | 'activity'>('details');
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [showStatusDropdown, setShowStatusDropdown] = useState<string | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number } | null>(null);

  const filterTasks = (tasksToFilter: Task[]) => {
    let filtered = [...tasksToFilter];

    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(task => {
        const patientName = task.patientName?.toLowerCase() || '';
        const assignedBy = task.assignedBy ? `${task.assignedBy.firstName} ${task.assignedBy.lastName}`.toLowerCase() : '';
        const assignedTo = task.assignedTo ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}`.toLowerCase() : '';
        const taskType = task.taskType?.name?.toLowerCase() || '';
        const taskStatus = task.status?.name?.toLowerCase() || '';
        const note = task.note?.toLowerCase() || '';
        const createdAt = formatDate(task.createdAt).toLowerCase();
        const dueDate = task.dueDate ? formatDate(task.dueDate).toLowerCase() : '';
        
        // Check if search term matches any file names
        const fileNames = task.fileUrls ? task.fileUrls.map(url => 
          url.split('/').pop()?.toLowerCase() || ''
        ).join(' ') : '';

        return patientName.includes(searchLower) ||
               assignedBy.includes(searchLower) ||
               assignedTo.includes(searchLower) ||
               taskType.includes(searchLower) ||
               taskStatus.includes(searchLower) ||
               note.includes(searchLower) ||
               createdAt.includes(searchLower) ||
               dueDate.includes(searchLower) ||
               fileNames.includes(searchLower);
      });
    }

    return filtered;
  };

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      if (allTasks.length > 0) {
        const filteredTasks = filterTasks(allTasks);
        
        const startIndex = (1 - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const paginatedTasks = filteredTasks.slice(startIndex, endIndex);
        
        setTasks(paginatedTasks);
        setCurrentPage(1);
        setTotalPages(Math.ceil(filteredTasks.length / itemsPerPage));
        setTotalTasks(filteredTasks.length);
      }
    }, 300);

    return () => clearTimeout(delayedSearch);
  }, [searchTerm, allTasks]);

  useEffect(() => {
    if (allTasks.length > 0) {
      const filteredTasks = filterTasks(allTasks);
      
      const startIndex = (currentPage - 1) * itemsPerPage;
      const endIndex = startIndex + itemsPerPage;
      const paginatedTasks = filteredTasks.slice(startIndex, endIndex);
      
      setTasks(paginatedTasks);
    }
  }, [currentPage]);

  const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
  const currentUser = user ? JSON.parse(user) : null;
  const isOwner = currentUser?.role?.name === 'owner';
  const isAdmin = currentUser?.role?.name === 'admin';
  const canManageAllTasks = isOwner || isAdmin;

  const filteredTaskStatuses = taskStatuses.filter(status => {
    if (activeTab === 'my-tasks' || activeTab === 'all-tasks') return true;
    return activeTab === 'lab' ? status.isLab : !status.isLab;
  });

  const filteredTaskTypes = taskTypes.filter(type => {
    if (activeTab === 'my-tasks' || activeTab === 'all-tasks') return true;
    return activeTab === 'lab' ? type.isLab : !type.isLab;
  });

  const isTaskCompleted = (task: Task) => {
    return task.status?.name?.toLowerCase().includes('completed') || 
           task.status?.name?.toLowerCase().includes('done') ||
           task.status?.name?.toLowerCase().includes('finished');
  };
  
  const shouldHideCompletedTask = (task: Task) => {
    if (!isTaskCompleted(task)) return false;
    
    const now = new Date();
    const taskUpdated = new Date(task.updatedAt);
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    
    return taskUpdated < midnight;
  };

  useEffect(() => {
    const savedState = StatePersistenceManager.loadState();
    if (savedState.taskState) {
      setActiveTab(savedState.taskState.activeTab);
      setStatusFilter(savedState.taskState.statusFilter);
      setTypeFilter(savedState.taskState.typeFilter);
      setCurrentPage(savedState.taskState.currentPage);
    }
    
    fetchData();
    fetchMetadata();
  }, []);

  useEffect(() => {
    fetchData();
  }, [statusFilter, typeFilter, activeTab]);

  useEffect(() => {
    setStatusFilter('all');
    setTypeFilter('all');
    setCurrentPage(1);
    setSearchTerm('');
    
    StatePersistenceManager.updateTaskState({
      activeTab,
      statusFilter: 'all',
      typeFilter: 'all',
      currentPage: 1
    });
  }, [activeTab]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showStatusDropdown) {
        const target = event.target as Element;
        if (!target.closest('.status-dropdown-container') && !target.closest('.status-dropdown')) {
          setShowStatusDropdown(null);
          setDropdownPosition(null);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showStatusDropdown]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      let response;
      
      if (activeTab === 'my-tasks') {
        const query: Omit<GetTasksQuery, 'assignedTo' | 'assignedBy'> = {
          page: 1,
          limit: 1000,
          sortBy: 'createdAt',
          sortOrder: 'desc'
        };

        if (statusFilter !== 'all') {
          query.status = statusFilter;
        }

        if (typeFilter !== 'all') {
          query.type = typeFilter;
        }

        response = await taskService.getMyTasks(query);
      } else if (activeTab === 'all-tasks') {
        const query: GetTasksQuery = {
          page: 1, // Always fetch first page to get all data
          limit: 1000, // Fetch a large number to get all tasks for client-side filtering
          sortBy: 'createdAt',
          sortOrder: 'desc'
        };

        if (statusFilter !== 'all') {
          query.status = statusFilter;
        }

        if (typeFilter !== 'all') {
          query.type = typeFilter;
        }

        response = await taskService.getTasks(query);
      } else {
        const query: GetTasksQuery = {
          page: 1,
          limit: 1000,
          sortBy: 'createdAt',
          sortOrder: 'desc',
          isLab: activeTab === 'lab'
        };

        if (statusFilter !== 'all') {
          query.status = statusFilter;
        }

        if (typeFilter !== 'all') {
          query.type = typeFilter;
        }

        response = await taskService.getTasks(query);
      }

      const filteredTasks = response.items.filter(task => !shouldHideCompletedTask(task));
      
      // Store all tasks for client-side filtering and pagination
      setAllTasks(filteredTasks);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      addNotification({
        type: 'error',
        title: 'Error fetching tasks',
        message: 'Failed to load tasks. Please try again.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const metadata = await taskMetaService.getAllTaskMetadata();
      setTaskStatuses(metadata.statuses);
      setTaskTypes(metadata.types);
    } catch (error) {
      console.error('Error fetching metadata:', error);
    }
  };

  const handleStatusClick = (task: Task, event: React.MouseEvent) => {
    if (updatingStatus === task.id) return;
    
    if (showStatusDropdown === task.id) {
      setShowStatusDropdown(null);
      setDropdownPosition(null);
    } else {
      const rect = (event.target as Element).getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + window.scrollY + 4,
        left: rect.left + window.scrollX
      });
      setShowStatusDropdown(task.id);
    }
  };

  const getTaskSpecificStatuses = (task: Task) => {
    if (!task.taskType) return filteredTaskStatuses;
    
    return taskStatuses.filter(status => {
      return status.isLab === task.taskType?.isLab;
    });
  };

  const handleStatusSelect = async (task: Task, newStatusId: string) => {
    if (updatingStatus === task.id) return;

    const taskSpecificStatuses = getTaskSpecificStatuses(task);
    const newStatus = taskSpecificStatuses.find(status => status.id === newStatusId);
    if (!newStatus) return;

    setUpdatingStatus(task.id);
    setShowStatusDropdown(null);
    
    try {
      await taskService.updateTask(task.id, { statusId: newStatus.id });

      setAllTasks(prevAllTasks =>
        prevAllTasks.map(t =>
          t.id === task.id
            ? { ...t, statusId: newStatus.id, status: newStatus }
            : t
        )
      );
      setTasks(prevTasks =>
        prevTasks.map(t =>
          t.id === task.id
            ? { ...t, statusId: newStatus.id, status: newStatus }
            : t
        )
      );
    } catch (error) {
      console.error('Error updating status:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to update task status. Please try again.'
      });
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleStatusFilter = (statusId: string) => {
    setStatusFilter(statusId);
    setCurrentPage(1);
    
    StatePersistenceManager.updateTaskState({
      statusFilter: statusId,
      currentPage: 1
    });
  };

  const handleTypeFilter = (typeId: string) => {
    setTypeFilter(typeId);
    setCurrentPage(1);
    
    StatePersistenceManager.updateTaskState({
      typeFilter: typeId,
      currentPage: 1
    });
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    // State persistence for tab change is handled in the useEffect
  };

  const handleCreateTask = () => {
    if (!canCreateTask()) {
      addNotification({
        type: 'warning',
        title: 'Permission Denied',
        message: 'You do not have permission to create tasks.'
      });
      return;
    }
    setSelectedTask(null);
    setIsModalOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  const handleAssignToSelf = async (task: Task) => {
    if (!currentUser) return;
    
    try {
      await taskService.updateTask(task.id, { assignedToId: currentUser.id });
      
      addNotification({
        type: 'success',
        title: 'Task Assigned',
        message: 'Task has been assigned to you successfully.'
      });
      
      fetchData();
    } catch (error) {
      console.error('Error assigning task to self:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to assign task to yourself. Please try again.'
      });
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await taskService.deleteTask(taskId);
      addNotification({
        type: 'success',
        title: 'Task Deleted',
        message: 'Task has been deleted successfully.'
      });
      fetchData();
    } catch (error) {
      console.error('Error deleting task:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to delete task. Please try again.'
      });
    } finally {
      setShowDeleteConfirm(null);
    }
  };

  const handleModalSuccess = () => {
    fetchData();
    setIsModalOpen(false);
    setSelectedTask(null);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedTask(null);
    setTaskModalInitialTab('details');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const hexToRgba = (hex: string, opacity: number = 0.1) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return `rgba(107, 114, 128, ${opacity})`;

    const r = parseInt(result[1], 16);
    const g = parseInt(result[2], 16);
    const b = parseInt(result[3], 16);

    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  const getFileIcon = (url: string) => {
    const extension = url.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'pdf':
        return <img src="/pdf.png" alt="PDF" className="w-4 h-4 object-contain" />;
      case 'doc':
      case 'docx':
        return <FileText className="w-4 h-4 text-blue-600" />;
      case 'xls':
      case 'xlsx':
        return <FileSpreadsheet className="w-4 h-4 text-green-600" />;
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
        return <ImageIcon className="w-4 h-4 text-purple-600" />;
      case 'txt':
        return <File className="w-4 h-4 text-gray-600" />;
      default:
        return <Paperclip className="w-4 h-4 text-gray-500" />;
    }
  };

  const handleFileDownload = (url: string) => {
    window.open(url, '_blank');
  };

  const canEditTask = (task: Task) => {
    if (canManageAllTasks) {
      return true;
    }
    
    return task.assignedTo?.id === currentUser?.id;
  };

  const canDeleteTask = (task: Task) => {
    if (canManageAllTasks) {
      return true;
    }
    
    return task.assignedTo?.id === currentUser?.id;
  };

  const canCreateTask = () => {
    if (canManageAllTasks) {
      return true;
    }
    
    return true;
  };

  const showAssignToSelfButton = (task: Task) => {
    if (activeTab === 'my-tasks') {
      return false;
    }
    
    if (canManageAllTasks) {
      return false;
    }
    return !task.assignedTo || task.assignedTo.id !== currentUser?.id;
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'lab':
        return 'Lab/Imaging Tasks';
      case 'non-lab':
        return 'Non-Lab Tasks';
      case 'my-tasks':
        return 'My Tasks';
      case 'all-tasks':
        return 'All Tasks';
      default:
        return 'Tasks';
    }
  };

  const getEmptyStateMessage = () => {
    switch (activeTab) {
      case 'lab':
        return 'No lab tasks found';
      case 'non-lab':
        return 'No non-lab tasks found';
      case 'my-tasks':
        return 'No tasks assigned to you';
      case 'all-tasks':
        return 'No tasks found';
      default:
        return 'No tasks found';
    }
  };

  if (isDashboard) {
    return (
      <div className="flex-1 bg-gradient-to-br from-slate-50 to-blue-50 overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-8 py-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-slate-800 mb-1">
                Task Management
              </h1>
              <p className="text-slate-600 text-sm">
                Organize and track your healthcare workflow tasks
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-4 text-sm text-slate-500">
                <div className="flex items-center space-x-2">
                  <User className="w-4 h-4" />
                  <span>{totalTasks} tasks</span>
                </div>
                <div className="flex items-center space-x-2">
                  <ClipboardList className="w-4 h-4" />
                  <span>3 categories</span>
                </div>
              </div>
              <button
                onClick={handleCreateTask}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm ${
                  canCreateTask() 
                    ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
                disabled={!canCreateTask()}
                title={canCreateTask() ? 'Create new task' : 'You do not have permission to create tasks'}
              >
                <Plus className="w-4 h-4" />
                Create Task
              </button>
            </div>
          </div>
        </div>

        <div className="p-8 overflow-y-auto h-full">
          <div className="w-full">
            {renderTaskContent()}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Task Management</h1>
          <p className="text-gray-600 mt-1">Manage all tasks, assignments, and track progress</p>
        </div>
        <button
          onClick={handleCreateTask}
          className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
            canCreateTask() 
              ? 'bg-blue-600 hover:bg-blue-700 text-white' 
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
          disabled={!canCreateTask()}
          title={canCreateTask() ? 'Create new task' : 'You do not have permission to create tasks'}
        >
          <Plus className="w-4 h-4" />
          Create Task
        </button>
      </div>
      {renderTaskContent()}
    </div>
  );

  function renderTaskContent() {
    return (
      <>
        <div className="bg-white rounded-lg shadow-sm mt-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6" aria-label="Tabs">
              <button
                onClick={() => handleTabChange('my-tasks')}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'my-tasks'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <User className="w-4 h-4" />
                My Tasks
              </button>
              <button
                onClick={() => handleTabChange('lab')}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'lab'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <FlaskConical className="w-4 h-4" />
                Lab/Imaging Tasks
              </button>
              <button
                onClick={() => handleTabChange('non-lab')}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'non-lab'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <ClipboardList className="w-4 h-4" />
                Non-Lab Tasks
              </button>
              <button
                onClick={() => handleTabChange('all-tasks')}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'all-tasks'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <Globe className="w-4 h-4" />
                All Tasks
              </button>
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
                    placeholder="Search by patient, assignee, type, status, notes, dates..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`pl-10 pr-4 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 w-64 text-sm ${
                      searchTerm ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
                    }`}
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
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
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                  className={`px-3 py-2 border rounded-lg flex items-center gap-2 text-sm ${
                    showAdvancedFilters
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Filter className="w-4 h-4" />
                  Filters
                  <ChevronDown className={`w-4 h-4 transition-transform ${showAdvancedFilters ? 'rotate-180' : ''}`} />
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
                      onChange={(e) => handleTypeFilter(e.target.value)}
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
                      onChange={(e) => handleStatusFilter(e.target.value)}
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
                      onChange={(e) => setDueDateFilter(e.target.value)}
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
                      onClick={() => {
                        setSearchTerm('');
                        setStatusFilter('all');
                        setTypeFilter('all');
                        setDueDateFilter('all');
                        setAssigneeFilter('all');
                        setCurrentPage(1);
                      }}
                      className="w-full px-3 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-100"
                    >
                      Clear All Filters
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto overflow-y-visible">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Task Type
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Patient Name
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Assigned By
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Assigned To
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Due By
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {isLoading ? (
                    <tr>
                      <td colSpan={8} className="px-3 py-12 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                          <span className="text-gray-600">Loading tasks...</span>
                        </div>
                      </td>
                    </tr>
                  ) : tasks.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-3 py-12 text-center text-gray-500">
                        {getEmptyStateMessage()}
                      </td>
                    </tr>
                  ) : (
                    tasks.map((task) => {
                      const isCompleted = isTaskCompleted(task);
                      return (
                        <tr key={task.id} className={`hover:bg-gray-50 ${isCompleted ? 'opacity-75' : ''}`}>
                          <td className={`px-3 py-4 whitespace-nowrap text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`}>
                            <div className="flex items-center gap-2">
                              {isCompleted && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                              {formatDate(task.createdAt)}
                            </div>
                          </td>
                          <td className="px-3 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${isCompleted ? 'line-through' : ''}`}
                              style={{
                                backgroundColor: task.taskType?.color ? hexToRgba(task.taskType.color, 0.15) : hexToRgba('#6B7280', 0.15),
                                color: task.taskType?.color || '#6B7280'
                              }}
                            >
                              {task.taskType?.name || 'Unknown'}
                            </span>
                          </td>
                          <td className="px-3 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className={`text-sm font-medium text-gray-900 flex items-center gap-2 ${isCompleted ? 'line-through' : ''}`}>
                                {task.patientName || 'N/A'}
                                {task.patientDob && (
                                  <span 
                                    className="cursor-help"
                                    title={`Birthday: ${formatDate(task.patientDob)}`}
                                  >
                                    <img src="/birth.png" alt="DOB" className="w-4 h-4 object-contain" />
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className={`px-3 py-4 whitespace-nowrap text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`}>
                            {task.assignedBy ? `${task.assignedBy.firstName} ${task.assignedBy.lastName}` : 'System'}
                          </td>
                          <td className={`px-3 py-4 whitespace-nowrap text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`}>
                            {task.assignedTo ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}` : 'Staff of the Day'}
                          </td>
                          <td className={`px-3 py-4 whitespace-nowrap text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`}>
                            <div className="flex items-center">
                              <Clock className="h-4 w-4 text-gray-400 mr-1" />
                              {task.dueDate ? formatDate(task.dueDate) : 'No due date'}
                            </div>
                          </td>
                        <td className="px-3 py-4 whitespace-nowrap relative status-dropdown-container" style={{ overflow: 'visible' }}>
                          <button
                            onClick={(e) => handleStatusClick(task, e)}
                            disabled={updatingStatus === task.id}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium cursor-pointer hover:opacity-80 transition-opacity disabled:opacity-50"
                            style={{
                              backgroundColor: task.status?.color ? hexToRgba(task.status.color, 0.15) : hexToRgba('#6B7280', 0.15),
                              color: task.status?.color || '#6B7280'
                            }}
                          >
                            {updatingStatus === task.id ? (
                              <Loader2 className="w-3 h-3 animate-spin mr-1" />
                            ) : null}
                            {task.status?.name || 'Unknown'}
                            {updatingStatus !== task.id && (
                              <ChevronDown className="w-3 h-3 ml-1" />
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center space-x-2 justify-start">
                            {(task.note || (task._count && task._count.comments > 0)) && (
                              <button
                                onClick={() => {
                                  setSelectedTask(task);
                                  setTaskModalInitialTab('comments');
                                  setIsModalOpen(true);
                                }}
                                className="text-blue-600 hover:text-blue-900"
                                title="View Comments/Notes"
                              >
                                <img src="/note.png" alt="Notes" className="w-4 h-4 object-contain" />
                              </button>
                            )}
                            
                            {/* File Downloads */}
                            {task.fileUrls && task.fileUrls.length > 0 && (
                              <div className="flex items-center space-x-1">
                                {task.fileUrls.map((url, index) => (
                                  <button
                                    key={index}
                                    onClick={() => handleFileDownload(url)}
                                    className="hover:scale-110 transition-transform"
                                    title={`Download ${url.split('/').pop()}`}
                                  >
                                    {getFileIcon(url)}
                                  </button>
                                ))}
                              </div>
                            )}
                            
                            {/* Edit Action */}
                            {canEditTask(task) && (
                              <button
                                onClick={() => handleEditTask(task)}
                                className="text-blue-600 hover:text-blue-900"
                                title="Edit Task"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            
                            {/* Delete Action */}
                            {canDeleteTask(task) && (
                              <button
                                onClick={() => setShowDeleteConfirm(task.id)}
                                className="text-red-600 hover:text-red-900"
                                title="Delete Task"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                            
                            {/* Assign to Self Action */}
                            {showAssignToSelfButton(task) && (
                              <button
                                onClick={() => handleAssignToSelf(task)}
                                className="text-green-600 hover:text-green-900 text-xs px-2 py-1 border border-green-300 rounded hover:bg-green-50"
                                title="Assign to me"
                              >
                                Assign to me
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-6">
                <div className="text-sm text-gray-700">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, totalTasks)} of {totalTasks} {activeTab === 'my-tasks' ? 'assigned' : activeTab === 'lab' ? 'lab' : activeTab === 'all-tasks' ? 'all' : 'non-lab'} tasks
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      const newPage = Math.max(currentPage - 1, 1);
                      setCurrentPage(newPage);
                      StatePersistenceManager.updateTaskState({ currentPage: newPage });
                    }}
                    disabled={currentPage === 1}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>

                  <div className="flex items-center space-x-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const page = i + 1;
                      return (
                        <button
                          key={page}
                          onClick={() => {
                            setCurrentPage(page);
                            StatePersistenceManager.updateTaskState({ currentPage: page });
                          }}
                          className={`px-3 py-2 text-sm rounded-lg ${currentPage === page
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-600 hover:bg-gray-50'
                            }`}
                        >
                          {page}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => {
                      const newPage = Math.min(currentPage + 1, totalPages);
                      setCurrentPage(newPage);
                      StatePersistenceManager.updateTaskState({ currentPage: newPage });
                    }}
                    disabled={currentPage === totalPages}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <TaskModal
          isOpen={isModalOpen}
          onClose={handleModalClose}
          onSuccess={handleModalSuccess}
          task={selectedTask}
          isLab={activeTab === 'lab'}
          canEdit={selectedTask ? canEditTask(selectedTask) : canCreateTask()}
          isMyTask={activeTab === 'my-tasks'}
          currentUserId={currentUser?.id}
          initialTab={taskModalInitialTab}
        />

        {showStatusDropdown && dropdownPosition && (() => {
          const currentTask = tasks.find(t => t.id === showStatusDropdown);
          const taskSpecificStatuses = currentTask ? getTaskSpecificStatuses(currentTask) : filteredTaskStatuses;
          
          return (
            <div 
              className="fixed z-50 w-48 bg-white border border-gray-200 rounded-lg shadow-lg status-dropdown"
              style={{ 
                top: dropdownPosition.top,
                left: dropdownPosition.left,
                zIndex: 1000 
              }}
            >
              <div className="p-1">
                {taskSpecificStatuses.map((status) => (
                  <button
                    key={status.id}
                    onClick={() => handleStatusSelect(currentTask!, status.id)}
                    className={`w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 flex items-center ${
                      status.id === currentTask?.statusId ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div
                      className="w-3 h-3 rounded-full mr-2"
                      style={{ backgroundColor: status.color || '#6B7280' }}
                    />
                    {status.name}
                    {status.id === currentTask?.statusId && (
                      <span className="ml-auto text-blue-600">✓</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={() => setShowDeleteConfirm(null)} />

              <div className="inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-lg">
                <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full">
                  <Trash2 className="w-6 h-6 text-red-600" />
                </div>

                <div className="mt-3 text-center">
                  <h3 className="text-lg font-medium text-gray-900">Delete Task</h3>
                  <div className="mt-2">
                    <p className="text-sm text-gray-500">
                      Are you sure you want to delete this task? This action cannot be undone.
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex justify-center space-x-3">
                  <button
                    onClick={() => setShowDeleteConfirm(null)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleDeleteTask(showDeleteConfirm)}
                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-lg hover:bg-red-700"
                  >
                    Delete Task
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }
};

export default TaskManagement;