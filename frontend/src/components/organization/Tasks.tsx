import React, { useState, useEffect } from 'react';
import {
  Plus,
  ClipboardList,
  File,
  FileText,
  FileSpreadsheet,
  ImageIcon,
  Paperclip,
  User
} from 'lucide-react';
import { Task, GetTasksQuery } from '@/lib/api/types';
import { useNotification } from '../NotificationContainer';
import { taskMetaService, TaskStatus, TaskType } from '@/lib/api/services/taskmeta.service';
import { taskService } from '@/lib/api/services/task.service';
import TaskFilters from './TaskFilters';
import TaskTable from './TaskTable';
import TaskModals from './TaskModals';
import { shouldHideCompletedTask as shouldHideTask } from '@/utils/dateTimeUtils';

type TabType = 'all-tasks' | 'general' | 'lab' | 'imaging' | 'my-tasks' | 'done-tasks';

interface TaskManagementProps {
  className?: string;
  isDashboard?: boolean;
}

const TaskManagement: React.FC<TaskManagementProps> = ({ className, isDashboard = false }) => {
  const { addNotification } = useNotification();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [doneTasks, setDoneTasks] = useState<Task[]>([]);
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

  const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
  const currentUser = user ? JSON.parse(user) : null;
  const isOwner = currentUser?.role?.name === 'owner';
  const isAdmin = currentUser?.role?.name === 'admin';
  const canManageAllTasks = isOwner || isAdmin;
  const isPersonalAccount = !currentUser?.organizationId;

  const filteredTaskStatuses = taskStatuses.filter(status => {
    if (activeTab === 'my-tasks' || activeTab === 'all-tasks' || activeTab === 'done-tasks') return true;
    if (activeTab === 'general') return status.category === 0;
    if (activeTab === 'lab') return status.category === 1;
    if (activeTab === 'imaging') return status.category === 2;
    return true;
  });

  const filteredTaskTypes = taskTypes.filter(type => {
    if (activeTab === 'my-tasks' || activeTab === 'all-tasks' || activeTab === 'done-tasks') return true;
    if (activeTab === 'general') return type.category === 0;
    if (activeTab === 'lab') return type.category === 1;
    if (activeTab === 'imaging') return type.category === 2;
    return true;
  });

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
        const description = (task.description || task.note || '').toLowerCase();
        const createdAt = formatDate(task.createdAt).toLowerCase();
        const dueDate = task.dueDate ? formatDate(task.dueDate).toLowerCase() : '';
        
        const taskFileNames = task.fileUrls ? task.fileUrls.map(url => 
          url.split('/').pop()?.toLowerCase() || ''
        ).join(' ') : '';
        
        const commentFileNames = task.comments ? task.comments
          .filter(comment => comment.fileUrl)
          .map(comment => comment.fileUrl!.split('/').pop()?.toLowerCase() || '')
          .join(' ') : '';
        
        const fileNames = taskFileNames + ' ' + commentFileNames;

        return patientName.includes(searchLower) ||
               assignedBy.includes(searchLower) ||
               assignedTo.includes(searchLower) ||
               taskType.includes(searchLower) ||
               taskStatus.includes(searchLower) ||
               description.includes(searchLower) ||
               createdAt.includes(searchLower) ||
               dueDate.includes(searchLower) ||
               fileNames.includes(searchLower);
      });
    }

    return filtered;
  };

  const isTaskCompleted = (task: Task) => {
    return task.status?.isFinal;
  };
  
  const shouldHideCompletedTask = (task: Task) => {
    if (!isTaskCompleted(task)) return false;
    
    const now = new Date();
    const taskUpdated = new Date(task.updatedAt);
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    
    return taskUpdated < midnight;
  };

  // useEffect(() => {
  //   const tab = window.localStorage.getItem('taskTab');
  //   if (tab) {
  //     setActiveTab(tab as TabType);
  //   }
  // }, []);

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      const filteredTasks = filterTasks(allTasks);
      const startIndex = (1 - 1) * itemsPerPage;
      const endIndex = startIndex + itemsPerPage;
      const paginatedTasks = filteredTasks.slice(startIndex, endIndex);
      setTasks(paginatedTasks);
      setCurrentPage(1);
      setTotalPages(Math.ceil(filteredTasks.length / itemsPerPage));
      setTotalTasks(filteredTasks.length);
      
    }, 300);

    return () => clearTimeout(delayedSearch);
  }, [searchTerm, allTasks, activeTab]);

  useEffect(() => {
    const filteredTasks = filterTasks(allTasks);
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedTasks = filteredTasks.slice(startIndex, endIndex);
    
    setTasks(paginatedTasks);
    
  }, [currentPage, allTasks]);

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    setAllTasks([]);
    setTasks([]);
    fetchData();
  }, [statusFilter, typeFilter, activeTab]);

  useEffect(() => {
    setStatusFilter('all');
    setTypeFilter('all');
    setCurrentPage(1);
    setSearchTerm('');
    setTotalTasks(0);
    setTotalPages(1);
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

        response = await taskService.getTasks(query);
      } else if (activeTab === 'done-tasks') {
        const query: GetTasksQuery = {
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

        response = await taskService.getTasks(query);
        // Filter to only show completed tasks
        response.items = response.items.filter(task => task.status?.isFinal);
      } else {
        const query: GetTasksQuery = {
          page: 1,
          limit: 1000,
          sortBy: 'createdAt',
          sortOrder: 'desc'
        };

        if (activeTab === 'general') query.category = 0;
        if (activeTab === 'lab') query.category = 1;
        if (activeTab === 'imaging') query.category = 2;

        if (statusFilter !== 'all') {
          query.status = statusFilter;
        }

        if (typeFilter !== 'all') {
          query.type = typeFilter;
        }

        response = await taskService.getTasks(query);
      }
      console.log('active tab ----------->', activeTab);
      setDoneTasks(response.items);
      console.log('doneTasks', response.items.filter(task => task.status?.isFinal));
      
      // For done-tasks tab, show all completed tasks (don't filter out old ones)
      // For other tabs, filter out old completed tasks
      const filteredTasks = activeTab === 'done-tasks' 
        ? response.items 
        : response.items.filter(task => !shouldHideCompletedTask(task));
      
      console.log('filteredTasks', filteredTasks);
      console.log('response', response.items);
      setAllTasks(filteredTasks);
    } catch (error) {
      setAllTasks([]);
      setTasks([]);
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
      return status.category === task.taskType?.category;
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

  const handleTabChange = (tab: TabType) => {
    window.localStorage.setItem('taskTab', tab);
    setActiveTab(tab);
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
    try {
      window.open(url, '_blank');
    } catch (error) {
      console.error('Error opening file:', error);
      // Fallback: try to navigate to the file directly
      window.location.href = url;
    }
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
    
    if (isPersonalAccount) {
      return false;
    }
    
    return !task.assignedTo || task.assignedTo.id !== currentUser?.id;
  };

  const handleViewComments = (task: Task) => {
    setSelectedTask(task);
    setTaskModalInitialTab('comments');
    setIsModalOpen(true);
  };

  const handleClearAllFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setTypeFilter('all');
    setDueDateFilter('all');
    setAssigneeFilter('all');
    setCurrentPage(1);
  };

  if (isDashboard) {
    return (
      <div className="flex-1 bg-gradient-to-br from-slate-50 to-blue-50 overflow-hidden">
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
            <TaskFilters
              activeTab={activeTab}
              searchTerm={searchTerm}
              statusFilter={statusFilter}
              typeFilter={typeFilter}
              dueDateFilter={dueDateFilter}
              assigneeFilter={assigneeFilter}
              showAdvancedFilters={showAdvancedFilters}
              filteredTaskStatuses={filteredTaskStatuses}
              filteredTaskTypes={filteredTaskTypes}
              totalTasks={totalTasks}
              canCreateTask={canCreateTask()}
              isPersonalAccount={isPersonalAccount}
              canManageAllTasks={canManageAllTasks}
              onTabChange={handleTabChange}
              onSearchChange={setSearchTerm}
              onStatusFilter={setStatusFilter}
              onTypeFilter={setTypeFilter}
              onDueDateFilter={setDueDateFilter}
              onAssigneeFilter={setAssigneeFilter}
              onToggleAdvancedFilters={() => setShowAdvancedFilters(!showAdvancedFilters)}
              onCreateTask={handleCreateTask}
              onClearAllFilters={handleClearAllFilters}
            />

            <TaskTable
              tasks={tasks}
              isLoading={isLoading}
              activeTab={activeTab}
              currentPage={currentPage}
              totalPages={totalPages}
              totalTasks={totalTasks}
              itemsPerPage={itemsPerPage}
              updatingStatus={updatingStatus}
              showStatusDropdown={showStatusDropdown}
              canEditTask={canEditTask}
              canDeleteTask={canDeleteTask}
              showAssignToSelfButton={showAssignToSelfButton}
              onEditTask={handleEditTask}
              onDeleteTask={setShowDeleteConfirm}
              onAssignToSelf={handleAssignToSelf}
              onViewComments={handleViewComments}
              onStatusClick={handleStatusClick}
              onPageChange={setCurrentPage}
              formatDate={formatDate}
              hexToRgba={hexToRgba}
              getFileIcon={getFileIcon}
              handleFileDownload={handleFileDownload}
              isPersonalAccount={isPersonalAccount}
            />
          </div>
        </div>

        <TaskModals
          isModalOpen={isModalOpen}
          selectedTask={selectedTask}
          activeTab={activeTab}
          currentUser={currentUser}
          taskModalInitialTab={taskModalInitialTab}
          canEditTask={canEditTask}
          canCreateTask={canCreateTask}
          onModalClose={handleModalClose}
          onModalSuccess={handleModalSuccess}
          showStatusDropdown={showStatusDropdown}
          dropdownPosition={dropdownPosition}
          tasks={tasks}
          getTaskSpecificStatuses={getTaskSpecificStatuses}
          onStatusSelect={handleStatusSelect}
          showDeleteConfirm={showDeleteConfirm}
          onDeleteConfirm={handleDeleteTask}
          onDeleteCancel={() => setShowDeleteConfirm(null)}
        />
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

      <div className="mt-6">
        <TaskFilters
          activeTab={activeTab}
          searchTerm={searchTerm}
          statusFilter={statusFilter}
          typeFilter={typeFilter}
          dueDateFilter={dueDateFilter}
          assigneeFilter={assigneeFilter}
          showAdvancedFilters={showAdvancedFilters}
          filteredTaskStatuses={filteredTaskStatuses}
          filteredTaskTypes={filteredTaskTypes}
          totalTasks={totalTasks}
          canCreateTask={canCreateTask()}
          isPersonalAccount={isPersonalAccount}
          canManageAllTasks={canManageAllTasks}
          onTabChange={handleTabChange}
          onSearchChange={setSearchTerm}
          onStatusFilter={setStatusFilter}
          onTypeFilter={setTypeFilter}
          onDueDateFilter={setDueDateFilter}
          onAssigneeFilter={setAssigneeFilter}
          onToggleAdvancedFilters={() => setShowAdvancedFilters(!showAdvancedFilters)}
          onCreateTask={handleCreateTask}
          onClearAllFilters={handleClearAllFilters}
        />

        <div className="mt-6">
          <TaskTable
            tasks={tasks}
            isLoading={isLoading}
            activeTab={activeTab}
            currentPage={currentPage}
            totalPages={totalPages}
            totalTasks={totalTasks}
            itemsPerPage={itemsPerPage}
            updatingStatus={updatingStatus}
            showStatusDropdown={showStatusDropdown}
            canEditTask={canEditTask}
            canDeleteTask={canDeleteTask}
            showAssignToSelfButton={showAssignToSelfButton}
            onEditTask={handleEditTask}
            onDeleteTask={setShowDeleteConfirm}
            onAssignToSelf={handleAssignToSelf}
            onViewComments={handleViewComments}
            onStatusClick={handleStatusClick}
            onPageChange={setCurrentPage}
            formatDate={formatDate}
            hexToRgba={hexToRgba}
            getFileIcon={getFileIcon}
            handleFileDownload={handleFileDownload}
            isPersonalAccount={isPersonalAccount}
          />
        </div>
      </div>

      <TaskModals
        isModalOpen={isModalOpen}
        selectedTask={selectedTask}
        activeTab={activeTab}
        currentUser={currentUser}
        taskModalInitialTab={taskModalInitialTab}
        canEditTask={canEditTask}
        canCreateTask={canCreateTask}
        onModalClose={handleModalClose}
        onModalSuccess={handleModalSuccess}
        showStatusDropdown={showStatusDropdown}
        dropdownPosition={dropdownPosition}
        tasks={tasks}
        getTaskSpecificStatuses={getTaskSpecificStatuses}
        onStatusSelect={handleStatusSelect}
        showDeleteConfirm={showDeleteConfirm}
        onDeleteConfirm={handleDeleteTask}
        onDeleteCancel={() => setShowDeleteConfirm(null)}
      />
    </div>
  );
};

export default TaskManagement;