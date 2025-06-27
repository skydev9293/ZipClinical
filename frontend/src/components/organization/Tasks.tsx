'use client';

import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Plus,
  Filter,
  Search,
  Calendar,
  User,
  MessageSquare,
  FileText,
  Clock,
  Tag,
  X,
  ChevronDown,
  Eye,
  Edit,
  Trash2
} from 'lucide-react';
import { taskService } from '../../lib/api/services/task.service';
import { taskMetaService, TaskStatus, TaskType, TaskTag } from '../../lib/api/services/taskmeta.service';
import { userService } from '../../lib/api/services/user.service';
import { Task, CreateTaskData, TaskComment, PaginatedResponse } from '../../lib/api/types';

interface TasksProps {
  onBack?: () => void;
}

type TabType = 'lab' | 'non-lab';

interface Filters {
  status: string;
  type: string;
  tags: string[];
  assignedTo: string;
  search: string;
}

const Tasks: React.FC<TasksProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<TabType>('non-lab');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [statuses, setStatuses] = useState<TaskStatus[]>([]);
  const [types, setTypes] = useState<TaskType[]>([]);
  const [tags, setTags] = useState<TaskTag[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });

  const [filters, setFilters] = useState<Filters>({
    status: '',
    type: '',
    tags: [],
    assignedTo: '',
    search: ''
  });

  const [taskComments, setTaskComments] = useState<TaskComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);

  const [tabCounts, setTabCounts] = useState({
    all: 0,
    lab: 0,
    nonLab: 0
  });

  const [createTaskData, setCreateTaskData] = useState<Partial<CreateTaskData>>({
    patientName: '',
    note: '',
    dueDate: '',
    statusId: '',
    taskTypeId: '',
    assignedToId: '',
    taskTagIds: []
  });
  const [createLoading, setCreateLoading] = useState(false);

  useEffect(() => {
    loadMetadata();
  }, []);

  useEffect(() => {
    loadTasks();
  }, [activeTab, filters, pagination.page]);

  useEffect(() => {
    loadTabCounts();
  }, [filters]);

  const loadMetadata = async () => {
    try {
      const [metadata, teamMembers] = await Promise.all([
        taskMetaService.getAllTaskMetadata(),
        userService.getTeamMembers()
      ]);
      setStatuses(metadata.statuses);
      setTypes(metadata.types);
      setTags(metadata.tags);
      setUsers(teamMembers);
    } catch (error) {
      console.error('Failed to load metadata:', error);
    }
  };

  const loadTabCounts = async () => {
    try {
      const baseQuery = {
        ...filters,
        page: 1,
        limit: 1 // We only need the count, not the actual data
      };

      const [allResponse, labResponse, nonLabResponse] = await Promise.all([
        taskService.getTasks(baseQuery),
        taskService.getTasks({ ...baseQuery, isLab: true }),
        taskService.getTasks({ ...baseQuery, isLab: false })
      ]);

      setTabCounts({
        all: allResponse.total,
        lab: labResponse.total,
        nonLab: nonLabResponse.total
      });
    } catch (error) {
      console.error('Failed to load tab counts:', error);
    }
  };

  const loadTasks = async () => {
    try {
      setLoading(true);

      const query: any = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters
      };

      if (activeTab === 'lab') {
        query.isLab = true;
      } else if (activeTab === 'non-lab') {
        query.isLab = false;
      }

      const response = await taskService.getTasks(query);
      setTasks(response.items);
      setPagination({
        page: response.page,
        limit: response.limit,
        total: response.total,
        totalPages: response.totalPages
      });
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTaskComments = async (taskId: string) => {
    try {
      setLoadingComments(true);
      const response = await taskService.getTaskComments(taskId);
      setTaskComments(response.items);
    } catch (error) {
      console.error('Failed to load comments:', error);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleTaskClick = async (task: Task) => {
    setSelectedTask(task);
    setShowTaskModal(true);
    await loadTaskComments(task.id);
  };

  const handleFilterChange = (key: keyof Filters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      status: '',
      type: '',
      tags: [],
      assignedTo: '',
      search: ''
    });
  };

  const handleCreateTask = async () => {
    try {
      setCreateLoading(true);
      
      const taskData: CreateTaskData = {
        patientName: createTaskData.patientName!,
        taskTypeId: createTaskData.taskTypeId!,
        assignedToId: createTaskData.assignedToId!,
        statusId: createTaskData.statusId!,
        dueDate: createTaskData.dueDate!,
        note: createTaskData.note,
        taskTagIds: createTaskData.taskTagIds
      };

      await taskService.createTask(taskData);
      setShowCreateModal(false);
      setCreateTaskData({
        patientName: '',
        note: '',
        dueDate: '',
        statusId: '',
        taskTypeId: '',
        assignedToId: '',
        taskTagIds: []
      });
      loadTasks(); // Refresh the tasks list
    } catch (error) {
      console.error('Failed to create task:', error);
    } finally {
      setCreateLoading(false);
    }
  };

  const resetCreateModal = () => {
    setShowCreateModal(false);
    setCreateTaskData({
      patientName: '',
      note: '',
      dueDate: '',
      statusId: '',
      taskTypeId: '',
      assignedToId: '',
      taskTagIds: []
    });
  };

  const getFilteredTypes = () => {
    if (activeTab === 'lab') return types.filter(t => t.isLab);
    if (activeTab === 'non-lab') return types.filter(t => !t.isLab);
    return types;
  };

  const getFilteredStatuses = () => {
    if (activeTab === 'lab') return statuses.filter(s => s.isLab);
    if (activeTab === 'non-lab') return statuses.filter(s => !s.isLab);
    return statuses;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusColor = (status: { color: string }) => {
    return status.color || '#6B7280';
  };

  const getTypeColor = (type: { color: string }) => {
    return type.color || '#6B7280';
  };

  const renderTaskCard = (task: Task) => (
    <div
      key={task.id}
      className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => handleTaskClick(task)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="font-medium text-gray-900 mb-1">{task.patientName}</h3>
          <p className="text-sm text-gray-600 mb-2">{task.note}</p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="px-2 py-1 rounded-full text-xs font-medium text-white"
            style={{ backgroundColor: getStatusColor(task.status) }}
          >
            {task.status.name}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-gray-500">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <Tag className="w-4 h-4" />
            <span
              className="px-2 py-1 rounded text-xs"
              style={{
                backgroundColor: `${getTypeColor(task.taskType)}20`,
                color: getTypeColor(task.taskType)
              }}
            >
              {task.taskType.name}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <User className="w-4 h-4" />
            <span>{task.assignedTo.firstName} {task.assignedTo.lastName}</span>
          </div>
          <div className="flex items-center gap-1">
            <Calendar className="w-4 h-4" />
            <span>{formatDate(task.dueDate)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {task.tags && task.tags.length > 0 && (
            <div className="flex gap-1">
              {task.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag.id}
                  className="px-2 py-1 rounded text-xs"
                  style={{
                    backgroundColor: `${tag.color}20`,
                    color: tag.color
                  }}
                >
                  {tag.name}
                </span>
              ))}
              {task.tags.length > 2 && (
                <span className="text-xs text-gray-400">+{task.tags.length - 2}</span>
              )}
            </div>
          )}
          {task._count?.comments && task._count.comments > 0 && (
            <div className="flex items-center gap-1">
              <MessageSquare className="w-4 h-4" />
              <span>{task._count.comments}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderTaskModal = () => {
    if (!selectedTask) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="text-xl font-semibold">Task Details</h2>
            <button
              onClick={() => setShowTaskModal(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Task Info */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Patient Name
                  </label>
                  <p className="text-gray-900">{selectedTask.patientName}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type
                  </label>
                  <span
                    className="px-3 py-1 rounded-full text-sm font-medium"
                    style={{
                      backgroundColor: `${getTypeColor(selectedTask.taskType)}20`,
                      color: getTypeColor(selectedTask.taskType)
                    }}
                  >
                    {selectedTask.taskType.name}
                  </span>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <span
                    className="px-3 py-1 rounded-full text-sm font-medium text-white"
                    style={{ backgroundColor: getStatusColor(selectedTask.status) }}
                  >
                    {selectedTask.status.name}
                  </span>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assigned To
                  </label>
                  <p className="text-gray-900">
                    {selectedTask.assignedTo.firstName} {selectedTask.assignedTo.lastName}
                    <span className="text-gray-500 text-sm ml-2">({selectedTask.assignedTo.email})</span>
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Due Date
                  </label>
                  <p className="text-gray-900">{formatDate(selectedTask.dueDate)}</p>
                </div>

                {selectedTask.tags && selectedTask.tags.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tags
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {selectedTask.tags.map((tag) => (
                        <span
                          key={tag.id}
                          className="px-2 py-1 rounded text-sm"
                          style={{
                            backgroundColor: `${tag.color}20`,
                            color: tag.color
                          }}
                        >
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedTask.note && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Note
                    </label>
                    <p className="text-gray-900">{selectedTask.note}</p>
                  </div>
                )}

                {selectedTask.fileUrls && selectedTask.fileUrls.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Files
                    </label>
                    <div className="space-y-2">
                      {selectedTask.fileUrls.map((url, index) => (
                        <a
                          key={index}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
                        >
                          <FileText className="w-4 h-4" />
                          File {index + 1}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-lg font-medium mb-4">Comments</h3>
                {loadingComments ? (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  </div>
                ) : taskComments.length > 0 ? (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {taskComments.map((comment) => (
                      <div key={comment.id} className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                              {comment.createdBy.firstName[0]}{comment.createdBy.lastName[0]}
                            </div>
                            <div>
                              <p className="font-medium text-sm">
                                {comment.createdBy.firstName} {comment.createdBy.lastName}
                              </p>
                              <p className="text-xs text-gray-500">
                                {formatDate(comment.createdAt)}
                              </p>
                            </div>
                          </div>
                        </div>
                        <p className="text-gray-700">{comment.description}</p>
                        {comment.fileUrl && (
                          <a
                            href={comment.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm mt-2"
                          >
                            <FileText className="w-4 h-4" />
                            View Attachment
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No comments yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderCreateTaskModal = () => {
    const filteredStatuses = getFilteredStatuses();
    const filteredTypes = getFilteredTypes();

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden">
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="text-xl font-semibold">Create New Task</h2>
            <button
              onClick={resetCreateModal}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
            <div className="space-y-4">
              {/* Patient Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Patient Name *
                </label>
                <input
                  type="text"
                  value={createTaskData.patientName || ''}
                  onChange={(e) => setCreateTaskData(prev => ({ ...prev, patientName: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter patient name"
                />
              </div>

              {/* Task Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Task Type *
                </label>
                <select
                  value={createTaskData.taskTypeId || ''}
                  onChange={(e) => setCreateTaskData(prev => ({ ...prev, taskTypeId: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select task type</option>
                  {filteredTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status *
                </label>
                <select
                  value={createTaskData.statusId || ''}
                  onChange={(e) => setCreateTaskData(prev => ({ ...prev, statusId: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select status</option>
                  {filteredStatuses.map((status) => (
                    <option key={status.id} value={status.id}>
                      {status.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Assigned To */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Assign To *
                </label>
                <select
                  value={createTaskData.assignedToId || ''}
                  onChange={(e) => setCreateTaskData(prev => ({ ...prev, assignedToId: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select assignee</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.firstName} {user.lastName} ({user.email})
                    </option>
                  ))}
                </select>
              </div>

              {/* Due Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Due Date *
                </label>
                <input
                  type="date"
                  value={createTaskData.dueDate || ''}
                  onChange={(e) => setCreateTaskData(prev => ({ ...prev, dueDate: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Tags */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tags
                </label>
                <select
                  multiple
                  value={createTaskData.taskTagIds || []}
                  onChange={(e) => {
                    const selectedTags = Array.from(e.target.selectedOptions, option => option.value);
                    setCreateTaskData(prev => ({ ...prev, taskTagIds: selectedTags }));
                  }}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                  size={3}
                >
                  {tags.map((tag) => (
                    <option key={tag.id} value={tag.id}>
                      {tag.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Note */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Note
                </label>
                <textarea
                  value={createTaskData.note || ''}
                  onChange={(e) => setCreateTaskData(prev => ({ ...prev, note: e.target.value }))}
                  rows={3}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter task note..."
                />
              </div>
            </div>
          </div>

          <div className="p-6 border-t flex items-center justify-end gap-3">
            <button
              onClick={resetCreateModal}
              className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateTask}
              disabled={createLoading || !createTaskData.patientName || !createTaskData.taskTypeId || !createTaskData.statusId || !createTaskData.assignedToId || !createTaskData.dueDate}
              className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {createLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Creating...
                </>
              ) : (
                'Create Task'
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Task Management</h1>
          <p className="text-gray-600 mt-1">Manage and organize your tasks</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create Task
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'lab', label: 'Lab Tasks', count: tabCounts.lab },
            { key: 'non-lab', label: 'Non-Lab Tasks', count: tabCounts.nonLab }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as TabType)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === tab.key
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span className="ml-2 bg-gray-100 text-gray-600 py-0.5 px-2 rounded-full text-xs">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800"
          >
            <Filter className="w-4 h-4" />
            Filters
            <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={clearFilters}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            Clear all
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search
              </label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  placeholder="Search tasks..."
                  className="pl-10 w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">All Statuses</option>
                {getFilteredStatuses().map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type
              </label>
              <select
                value={filters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">All Types</option>
                {getFilteredTypes().map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tags
              </label>
              <select
                multiple
                value={filters.tags}
                onChange={(e) => {
                  const selectedTags = Array.from(e.target.selectedOptions, option => option.value);
                  handleFilterChange('tags', selectedTags);
                }}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                size={3}
              >
                {tags.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Tasks List */}
      <div className="bg-white rounded-lg border border-gray-200">
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-500 mt-4">Loading tasks...</p>
          </div>
        ) : tasks.length > 0 ? (
          <div className="divide-y divide-gray-200">
            <div className="p-4 bg-gray-50">
              <p className="text-sm text-gray-600">
                Showing {tasks.length} of {pagination.total} tasks
              </p>
            </div>
            <div className="p-4 space-y-4">
              {tasks.map(renderTaskCard)}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="p-4 border-t flex items-center justify-between">
                <button
                  onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                  disabled={pagination.page <= 1}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
                  disabled={pagination.page >= pagination.totalPages}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12">
            <CheckSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No tasks found</h3>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              Create First Task
            </button>
          </div>
        )}
      </div>

      {showTaskModal && renderTaskModal()}
      {showCreateModal && renderCreateTaskModal()}
    </div>
  );
};

export default Tasks;