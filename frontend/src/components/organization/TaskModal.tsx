'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  AlertCircle,
  Loader2,
  MessageCircle,
  History,
  FileText,
  ChevronDown
} from 'lucide-react';
import { Task, CreateTaskData, UpdateTaskData } from '@/lib/api/types';
import { TaskStatus, TaskType, TaskTag, taskMetaService } from '@/lib/api/services/taskmeta.service';
import { taskService } from '@/lib/api/services/task.service';
import { fileService } from '@/lib/api/services/file.service';
import { commentService } from '@/lib/api/services/comment.service';
import { useNotification } from '../NotificationContainer';
import { CompanyMember, organizationService } from '@/lib/api/services/organization.service';
import FileUpload from '../FileUpload';
import TaskComments from './TaskComments';
import TaskActivityLogs from './TaskActivityLogs';
import { parseDateTimeForInput, calculateDefaultDueTime, combineDateTime, OrganizationHours, isWeekend } from '@/utils/dateTimeUtils';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  task?: Task | null;
  category?: number;
  canEdit?: boolean;
  isMyTask?: boolean;
  currentUserId?: string;
  initialTab?: 'details' | 'comments' | 'activity';
}

interface FormData {
  patientName: string;
  patientDob: string;
  taskTypeId: string;
  assignedToId: string;
  statusId: string;
  dueDate: string;
  description: string;
  taskTagIds: string[];
  fileUrls: string[];
}

interface GroupedTaskType {
  id: string;
  name: string;
  emoji: React.ReactNode;
  category: number;
}

const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  task,
  category,
  canEdit = true,
  isMyTask = false,
  currentUserId,
  initialTab = 'details'
}) => {
  const { addNotification } = useNotification();
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasActiveFileOperations, setHasActiveFileOperations] = useState(false);

  const [activeTab, setActiveTab] = useState<'details' | 'comments' | 'activity'>(initialTab);
  const [isTaskTypeDropdownOpen, setIsTaskTypeDropdownOpen] = useState(false);
  const taskTypeDropdownRef = useRef<HTMLDivElement>(null);

  const [taskStatuses, setTaskStatuses] = useState<TaskStatus[]>([]);
  const [taskTypes, setTaskTypes] = useState<TaskType[]>([]);
  const [taskTags, setTaskTags] = useState<TaskTag[]>([]);
  const [users, setUsers] = useState<CompanyMember[]>([]);
  const [organizationHours, setOrganizationHours] = useState<OrganizationHours>({});

  const [formData, setFormData] = useState<FormData>({
    patientName: '',
    patientDob: '',
    taskTypeId: '',
    assignedToId: '',
    statusId: '',
    dueDate: '',
    description: '',
    taskTagIds: [],
    fileUrls: []
  });

  const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
  const currentUser = user ? JSON.parse(user) : null;
  const isOwner = currentUser?.role?.name === 'owner';
  const isAdmin = currentUser?.role?.name === 'admin';
  const canManageAllTasks = isOwner || isAdmin;
  const isPersonalAccount = !currentUser?.organizationId;

  const isEditMode = !!task;
  const isViewOnlyMode = !canEdit && isEditMode;

  const getGroupedTaskTypes = (): { diagnostic: GroupedTaskType[], administrative: GroupedTaskType[] } => {
    const diagnostic: GroupedTaskType[] = [];
    const administrative: GroupedTaskType[] = [];

    taskTypes.forEach(type => {
      let emoji = <img src="/category/lab.png" alt="lab" className="w-4 h-4 inline-block mr-1" />;
      
      const typeName = type.name.toLowerCase();
      
      if (typeName.includes('imaging')) {
        emoji = <img src="/category/lab.png" alt="imaging" className="w-4 h-4 inline-block mr-1" />;
      } else if (typeName.includes('labs') || typeName.includes('lab')) {
        emoji = <img src="/category/lab.png" alt="lab" className="w-4 h-4 inline-block mr-1" />;
      } else if (typeName.includes('meds') || typeName.includes('medication')) {
        emoji = <img src="/category/med.png" alt="medication" className="w-4 h-4 inline-block mr-1" />;
      } else if (typeName.includes('complaint')) {
        emoji = <img src="/category/lab.png" alt="complaint" className="w-4 h-4 inline-block mr-1" />;
      } else if (typeName.includes('referral')) {
        emoji = <img src="/category/referral.png" alt="referral" className="w-4 h-4 inline-block mr-1" />;
      } else if (typeName.includes('med records') || typeName.includes('medical records')) {
        emoji = <img src="/category/lab.png" alt="medical records" className="w-4 h-4 inline-block mr-1" />;
      } else if (typeName.includes('billing')) {
        emoji = <img src="/category/lab.png" alt="billing" className="w-4 h-4 inline-block mr-1" />;
      } else if (typeName.includes('follow up') || typeName.includes('followup')) {
        emoji = <img src="/category/lab.png" alt="follow up" className="w-4 h-4 inline-block mr-1" />;
      }

      const groupedType: GroupedTaskType = {
        id: type.id,
        name: type.name,
        emoji,
        category: type.category
      };

      if (type.category === 1 || type.category === 2) {
        diagnostic.push(groupedType);
      } else {
        administrative.push(groupedType);
      }
    });

    return { diagnostic, administrative };
  };

  const canEditField = (fieldName: string) => {
    if (!canEdit) return false;
    if (!isEditMode) {
      if (fieldName === 'assignedToId') {
        if (!isMyTask && !canManageAllTasks) {
          return false;
        }
      }
      return true;
    }
    
    if (isViewOnlyMode) return false;
    
    const isMyTaskOrAssignedToMe = isMyTask || task?.assignedTo?.id === currentUserId;
    
    if (isMyTaskOrAssignedToMe) {
      if (fieldName === 'assignedToId' && !canManageAllTasks) {
        return false;
      }
      return true;
    }
    
    return canManageAllTasks;
  };

  useEffect(() => {
    if (isOpen) {
      loadMetadata();
      loadUsers();
      loadOrganizationHours();
      setActiveTab(initialTab);
      if (task) {
        populateFormData(task);
      } else {
        resetForm();
      }
    }
  }, [isOpen, task, category, initialTab]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (taskTypeDropdownRef.current && !taskTypeDropdownRef.current.contains(event.target as Node)) {
        setIsTaskTypeDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const loadMetadata = async () => {
    setIsLoadingData(true);
    try {
      const metadata = await taskMetaService.getAllTaskMetadata();

      setTaskStatuses(metadata.statuses);
      setTaskTypes(metadata.types);
      setTaskTags(metadata.tags);
    } catch (error) {
      console.error('Error loading metadata:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load form data. Please try again.'
      });
    } finally {
      setIsLoadingData(false);
    }
  };

  const loadUsers = async () => {
    try {
      const users = await organizationService.getCompanyMembers();
      setUsers(users);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const loadOrganizationHours = async () => {
    try {
      if (!isPersonalAccount && currentUser?.organizationId) {
        const org = await organizationService.getOrganizationProfile();
        setOrganizationHours({
          weekdayStartTime: org.weekdayStartTime,
          weekdayEndTime: org.weekdayEndTime,
          weekendStartTime: org.weekendStartTime,
          weekendEndTime: org.weekendEndTime,
          timezone: org.timezone,
          defaultDueTimeOffset: org.defaultDueTimeOffset
        });
      }
    } catch (error) {
      console.error('Error loading organization hours:', error);
    }
  };

  const populateFormData = (task: Task) => {
    const dueDateTimeInfo = task.dueDate ? parseDateTimeForInput(task.dueDate) : { date: '', time: '' };
    setFormData({
      patientName: task.patientName || '',
      patientDob: task.patientDob ? formatDateForInput(task.patientDob) : '',
      taskTypeId: task.taskTypeId || '',
      assignedToId: task.assignedToId || '',
      statusId: task.statusId || '',
      dueDate: dueDateTimeInfo.date,
      description: task.description || task.note || '',
      taskTagIds: task.tags?.map(tag => tag.id) || [],
      fileUrls: task.fileUrls || []
    });
  };

  const resetForm = () => {
    let defaultAssignedTo = '';
    if (isPersonalAccount && currentUserId) {
      defaultAssignedTo = currentUserId;
    } else {
      const shouldAutoAssign = !canManageAllTasks && !isMyTask && currentUserId;
      defaultAssignedTo = (isMyTask && currentUserId) || (shouldAutoAssign ? currentUserId : '');
    }
    
    setFormData({
      patientName: '',
      patientDob: '',
      taskTypeId: '',
      assignedToId: defaultAssignedTo,
      statusId: '',
      dueDate: '',
      description: '',
      taskTagIds: [],
      fileUrls: []
    });
    setErrors({});
    setActiveTab(initialTab);
  };

  const handleFilesChange = (fileUrls: string[]) => {
    if (canEditField('fileUrls')) {
      setFormData(prev => ({
        ...prev,
        fileUrls
      }));
    }
  };

  const handleFileUpload = async (files: File[]): Promise<{ fileUrls: string[] }> => {
    if (!canEditField('fileUrls')) {
      throw new Error('You do not have permission to upload files');
    }
    
    setHasActiveFileOperations(true);
    try {
      const response = await fileService.uploadFiles(files);
      return response;
    } catch (error) {
      throw error;
    } finally {
      setHasActiveFileOperations(false);
    }
  };

  const handleFileDelete = async (fileUrl: string): Promise<void> => {
    if (!canEditField('fileUrls')) {
      throw new Error('You do not have permission to delete files');
    }
    
    setHasActiveFileOperations(true);
    try {
      return await fileService.deleteFile(fileUrl);
    } finally {
      setHasActiveFileOperations(false);
    }
  };

  const handleFileNotification = (notification: {
    type: 'success' | 'error' | 'warning';
    title: string;
    message: string;
  }) => {
    addNotification(notification);
  };

  const getFilteredTaskStatuses = () => {
    if (!formData.taskTypeId) return [];
    
    const selectedTaskType = taskTypes.find(type => type.id === formData.taskTypeId);
    if (!selectedTaskType) return taskStatuses;
    
    return taskStatuses.filter(status => status.category === selectedTaskType.category);
  };

  const getSelectedTaskType = () => {
    const groupedTypes = getGroupedTaskTypes();
    const allTypes = [...groupedTypes.diagnostic, ...groupedTypes.administrative];
    return allTypes.find(type => type.id === formData.taskTypeId);
  };

  const formatDateForInput = (dateString: string) => {
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.taskTypeId) {
      newErrors.taskTypeId = 'Task type is required';
    }

    if (!formData.statusId) {
      newErrors.statusId = 'Status is required';
    }

    if (formData.patientDob && new Date(formData.patientDob) > new Date()) {
      newErrors.patientDob = 'Date of birth cannot be in the future';
    }

    if (formData.dueDate) {
      // Validate that due date is not in the past
      const dueDateOnly = new Date(formData.dueDate + 'T00:00:00');
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (dueDateOnly < today) {
        newErrors.dueDate = 'Due date cannot be in the past';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isViewOnlyMode) {
      return;
    }

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      // Calculate the final due date
      let finalDueDate = '';
      if (formData.dueDate) {
        const defaultTime = calculateDefaultDueTime(formData.dueDate, organizationHours);
        finalDueDate = combineDateTime(formData.dueDate, defaultTime);
      }

      if (isEditMode) {
        const updateData: UpdateTaskData = {
          patientName: formData.patientName,
          patientDob: formData.patientDob || undefined,
          taskTypeId: formData.taskTypeId,
          assignedToId: isPersonalAccount ? (currentUserId || '') : formData.assignedToId,
          statusId: formData.statusId,
          dueDate: finalDueDate || undefined,
          description: formData.description || undefined,
          taskTagIds: formData.taskTagIds.length > 0 ? formData.taskTagIds : undefined,
          fileUrls: formData.fileUrls.length > 0 ? formData.fileUrls : undefined
        };
  
        await taskService.updateTask(task!.id, updateData);
        addNotification({
          type: 'success',
          title: 'Task Updated',
          message: 'Task has been updated successfully.'
        });
      } else {
        const createData: CreateTaskData = {
          patientName: formData.patientName,
          patientDob: formData.patientDob || undefined,
          taskTypeId: formData.taskTypeId,
          assignedToId: isPersonalAccount ? (currentUserId || '') : formData.assignedToId,
          statusId: formData.statusId,
          dueDate: finalDueDate || undefined,
          description: formData.description || undefined,
          taskTagIds: formData.taskTagIds.length > 0 ? formData.taskTagIds : undefined,
          fileUrls: formData.fileUrls.length > 0 ? formData.fileUrls : undefined
        };

        const newTask = await taskService.createTask(createData);
        
        addNotification({
          type: 'success',
          title: 'Task Created',
          message: 'Task has been created successfully.'
        });
      }

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error saving task:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: `Failed to ${isEditMode ? 'update' : 'create'} task. Please try again.`
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string | string[] | number) => {
    if (!canEditField(field)) return;

    setFormData(prev => {
      const newData = {
        ...prev,
        [field]: value
      };
      
      if (field === 'taskTypeId') {
        newData.statusId = '';
      }
      
      return newData;
    });

    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  if (!isOpen) return null;

  const groupedTypes = getGroupedTaskTypes();

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={onClose} />

        <div className="inline-block w-full max-w-4xl p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-lg">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-medium text-gray-900">
              {isEditMode ? (isViewOnlyMode ? 'View Task' : 'Edit Task') : 'Create New Task'}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {isViewOnlyMode && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center">
                <AlertCircle className="w-4 h-4 text-yellow-600 mr-2" />
                <span className="text-sm text-yellow-800">
                  You have read-only access to this task. You can only edit tasks assigned to you.
                </span>
              </div>
            </div>
          )}

          <div className="border-b border-gray-200 mb-6">
            <nav className="flex space-x-8" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('details')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'details'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Task Details
              </button>
              {isEditMode && (
                <>
                  <button
                    onClick={() => setActiveTab('comments')}
                    className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                      activeTab === 'comments'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    Comments
                  </button>
                  <button
                    onClick={() => setActiveTab('activity')}
                    className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                      activeTab === 'activity'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <History className="w-4 h-4" />
                    Activity
                  </button>
                </>
              )}
            </nav>
          </div>

          {isLoadingData ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              <span className="ml-2 text-gray-600">Loading...</span>
            </div>
          ) : (
            <div>
              {activeTab === 'details' && (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Task Type *
                    </label>
                    <div className="mt-1 relative" ref={taskTypeDropdownRef}>
                      <button
                        type="button"
                        onClick={() => setIsTaskTypeDropdownOpen(!isTaskTypeDropdownOpen)}
                        disabled={!canEditField('taskTypeId')}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 text-left flex items-center justify-between ${
                          errors.taskTypeId ? 'border-red-300' : 'border-gray-300'
                        } ${!canEditField('taskTypeId') ? 'bg-gray-50 cursor-not-allowed' : 'bg-white hover:bg-gray-50'}`}
                      >
                        <div className="flex items-center">
                          {formData.taskTypeId ? (
                            <>
                              {getSelectedTaskType()?.emoji}
                              <span className="ml-2">{getSelectedTaskType()?.name}</span>
                            </>
                          ) : (
                            <span className="text-gray-500">Select task type</span>
                          )}
                        </div>
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      </button>
                      
                      {isTaskTypeDropdownOpen && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                          <div className="px-3 py-2 bg-gray-50 border-b text-sm font-medium text-gray-700">
                            🩺 Diagnostic Tasks
                          </div>
                          {groupedTypes.diagnostic.map((type) => (
                            <button
                              key={type.id}
                              type="button"
                              onClick={() => {
                                handleInputChange('taskTypeId', type.id);
                                setIsTaskTypeDropdownOpen(false);
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center border-b border-gray-100 last:border-b-0"
                            >
                              {type.emoji}
                              <span className="ml-2">{type.name}</span>
                            </button>
                          ))}
                          
                          <div className="px-3 py-2 bg-gray-50 border-b text-sm font-medium text-gray-700">
                            📋 Administrative Tasks
                          </div>
                          {groupedTypes.administrative.map((type) => (
                            <button
                              key={type.id}
                              type="button"
                              onClick={() => {
                                handleInputChange('taskTypeId', type.id);
                                setIsTaskTypeDropdownOpen(false);
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center border-b border-gray-100 last:border-b-0"
                            >
                              {type.emoji}
                              <span className="ml-2">{type.name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      
                      {errors.taskTypeId && (
                        <div className="flex items-center mt-1 text-sm text-red-600">
                          <AlertCircle className="w-4 h-4 mr-1" />
                          {errors.taskTypeId}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Patient Name
                      </label>
                      <div className="mt-1 relative">
                        <input
                          type="text"
                          value={formData.patientName}
                          onChange={(e) => handleInputChange('patientName', e.target.value)}
                          disabled={!canEditField('patientName')}
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.patientName ? 'border-red-300' : 'border-gray-300'
                          } ${!canEditField('patientName') ? 'bg-gray-50 cursor-not-allowed' : ''}`}
                          placeholder="Enter patient name"
                        />
                        {errors.patientName && (
                          <div className="flex items-center mt-1 text-sm text-red-600">
                            <AlertCircle className="w-4 h-4 mr-1" />
                            {errors.patientName}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Date of Birth
                      </label>
                      <div className="mt-1 relative">
                        <input
                          type="date"
                          value={formData.patientDob}
                          onChange={(e) => handleInputChange('patientDob', e.target.value)}
                          disabled={!canEditField('patientDob')}
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.patientDob ? 'border-red-300' : 'border-gray-300'
                          } ${!canEditField('patientDob') ? 'bg-gray-50 cursor-not-allowed' : ''}`}
                        />
                        {errors.patientDob && (
                          <div className="flex items-center mt-1 text-sm text-red-600">
                            <AlertCircle className="w-4 h-4 mr-1" />
                            {errors.patientDob}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Hide Assigned To field for personal accounts */}
                    {!isPersonalAccount && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Assigned To *
                          {!canEditField('assignedToId') && isMyTask && (
                            <span className="text-xs text-gray-500 ml-1">(Cannot reassign your own tasks)</span>
                          )}
                          {!canEditField('assignedToId') && !isMyTask && !canManageAllTasks && (
                            <span className="text-xs text-gray-500 ml-1">(Auto-assigned to you)</span>
                          )}
                        </label>
                        <div className="mt-1 relative">
                          <select
                            value={formData.assignedToId}
                            onChange={(e) => handleInputChange('assignedToId', e.target.value)}
                            disabled={!canEditField('assignedToId')}
                            className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                              errors.assignedToId ? 'border-red-300' : 'border-gray-300'
                            } ${!canEditField('assignedToId') ? 'bg-gray-50 cursor-not-allowed' : ''}`}
                          >
                            <option value="">Staff Of the Day</option>
                            {users.map((user) => (
                              <option key={user.id} value={user.id}>
                                {user.firstName} {user.lastName}
                                {user.id === currentUserId ? ' (You)' : ''}
                              </option>
                            ))}
                          </select>
                          {errors.assignedToId && (
                            <div className="flex items-center mt-1 text-sm text-red-600">
                              <AlertCircle className="w-4 h-4 mr-1" />
                              {errors.assignedToId}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Due Date
                      </label>
                      <div className="mt-1 relative">
                        <input
                          type="date"
                          value={formData.dueDate}
                          onChange={(e) => handleInputChange('dueDate', e.target.value)}
                          disabled={!canEditField('dueDate')}
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.dueDate ? 'border-red-300' : 'border-gray-300'
                          } ${!canEditField('dueDate') ? 'bg-gray-50 cursor-not-allowed' : ''}`}
                        />
                        {errors.dueDate && (
                          <div className="flex items-center mt-1 text-sm text-red-600">
                            <AlertCircle className="w-4 h-4 mr-1" />
                            {errors.dueDate}
                          </div>
                        )}
                        {formData.dueDate && organizationHours.weekdayEndTime && (
                          <div className="mt-1 text-xs text-gray-500">
                            Will default to {isWeekend(new Date(formData.dueDate)) 
                              ? organizationHours.weekendEndTime || '17:00' 
                              : organizationHours.weekdayEndTime || '20:00'}
                            {organizationHours.defaultDueTimeOffset ? ` minus ${organizationHours.defaultDueTimeOffset} minutes` : ''}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Status *
                      </label>
                      <div className="mt-1 relative">
                        <select
                          value={formData.statusId}
                          onChange={(e) => handleInputChange('statusId', e.target.value)}
                          disabled={!canEditField('statusId') || !formData.taskTypeId}
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.statusId ? 'border-red-300' : 'border-gray-300'
                          } ${(!canEditField('statusId') || !formData.taskTypeId) ? 'bg-gray-50 cursor-not-allowed' : ''}`}
                        >
                          <option value="">
                            {!formData.taskTypeId ? 'Select task type first' : 'Select status'}
                          </option>
                          {getFilteredTaskStatuses().map((status) => (
                            <option key={status.id} value={status.id}>
                              {status.name}
                            </option>
                          ))}
                        </select>
                        {errors.statusId && (
                          <div className="flex items-center mt-1 text-sm text-red-600">
                            <AlertCircle className="w-4 h-4 mr-1" />
                            {errors.statusId}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-lg border">
                    <div className="flex items-center justify-between mb-3">
                      <label className="block text-sm font-medium text-gray-700">
                        Task Description
                      </label>
                      <span className="text-xs text-gray-500">
                        {formData.description.length}/80
                      </span>
                    </div>
                    
                    <div className="space-y-3">
                      <textarea
                        value={formData.description}
                        onChange={(e) => handleInputChange('description', e.target.value)}
                        disabled={!canEditField('description')}
                        maxLength={80}
                        rows={4}
                        className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:border-blue-500 resize-none ${
                          !canEditField('description') ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'
                        }`}
                        placeholder={isEditMode 
                          ? "Add additional description or updates to this task..." 
                          : "Add detailed description, instructions, or observations for this task..."
                        }
                      />

                    </div>
                  </div>

                  <FileUpload
                    currentFiles={formData.fileUrls}
                    onFilesChange={handleFilesChange}
                    uploadFunction={handleFileUpload}
                    deleteFunction={handleFileDelete}
                    onNotification={handleFileNotification}
                    maxFiles={1}
                    maxSize={10 * 1024 * 1024}
                    label="Attachment"
                    description="Single file that will appear with description as first comment"
                    disabled={isLoading || !canEditField('fileUrls') || hasActiveFileOperations}
                  />

                  <div className="flex justify-end space-x-3 pt-6 border-t">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      {isViewOnlyMode ? 'Close' : 'Cancel'}
                    </button>
                    {!isViewOnlyMode && (
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                        {isEditMode ? 'Update Task' : 'Create Task'}
                      </button>
                    )}
                  </div>
                </form>
              )}

              {activeTab === 'comments' && isEditMode && (
                <TaskComments
                  taskId={task.id}
                  onNotification={addNotification}
                />
              )}

              {activeTab === 'activity' && isEditMode && (
                <TaskActivityLogs
                  taskId={task.id}
                  onNotification={addNotification}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskModal;