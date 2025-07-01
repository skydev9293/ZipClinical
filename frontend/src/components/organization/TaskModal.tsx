'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  AlertCircle,
  Loader2,
  MessageCircle,
  History,
  StickyNote,
  FileText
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

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  task?: Task | null;
  isLab: boolean;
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
  note: string;
  taskTagIds: string[];
  fileUrls: string[];
  isLabTask?: boolean;
}

const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  task,
  isLab,
  canEdit = true,
  isMyTask = false,
  currentUserId,
  initialTab = 'details'
}) => {
  const { addNotification } = useNotification();
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasUploadingFiles, setHasUploadingFiles] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'comments' | 'activity'>(initialTab);

  const [taskStatuses, setTaskStatuses] = useState<TaskStatus[]>([]);
  const [taskTypes, setTaskTypes] = useState<TaskType[]>([]);
  const [taskTags, setTaskTags] = useState<TaskTag[]>([]);
  const [users, setUsers] = useState<CompanyMember[]>([]);

  const [formData, setFormData] = useState<FormData>({
    patientName: '',
    patientDob: '',
    taskTypeId: '',
    assignedToId: '',
    statusId: '',
    dueDate: '',
    note: '',
    taskTagIds: [],
    fileUrls: [],
    isLabTask: undefined
  });

  const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
  const currentUser = user ? JSON.parse(user) : null;
  const isOwner = currentUser?.role?.name === 'owner';
  const isAdmin = currentUser?.role?.name === 'admin';
  const canManageAllTasks = isOwner || isAdmin;

  const isEditMode = !!task;
  const isViewOnlyMode = !canEdit && isEditMode;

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
      setActiveTab(initialTab);
      if (task) {
        populateFormData(task);
      } else {
        resetForm();
      }
    }
  }, [isOpen, task, isLab, initialTab]);

  const loadMetadata = async () => {
    setIsLoadingData(true);
    try {
      const metadata = await taskMetaService.getAllTaskMetadata();

      let filteredStatuses, filteredTypes;
      
      if (isMyTask && !isEditMode) {
        filteredStatuses = metadata.statuses;
        filteredTypes = metadata.types;
      } else if (isMyTask && isEditMode) {
        filteredStatuses = metadata.statuses;
        filteredTypes = metadata.types;
      } else {
        filteredStatuses = metadata.statuses.filter(status =>
          isLab ? status.isLab : !status.isLab
        );
        filteredTypes = metadata.types.filter(type =>
          isLab ? type.isLab : !type.isLab
        );
      }

      setTaskStatuses(filteredStatuses);
      setTaskTypes(filteredTypes);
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

  const populateFormData = (task: Task) => {
    setFormData({
      patientName: task.patientName || '',
      patientDob: task.patientDob ? formatDateForInput(task.patientDob) : '',
      taskTypeId: task.taskTypeId || '',
      assignedToId: task.assignedToId || '',
      statusId: task.statusId || '',
      dueDate: task.dueDate ? formatDateForInput(task.dueDate) : '',
      note: task.note || '',
      taskTagIds: task.tags?.map(tag => tag.id) || [],
      fileUrls: task.fileUrls || [],
      isLabTask: task.taskType?.isLab
    });
  };

  const resetForm = () => {
    const shouldAutoAssign = !canManageAllTasks && !isMyTask && currentUserId;
    const defaultAssignedTo = (isMyTask && currentUserId) || (shouldAutoAssign ? currentUserId : '');
    
    setFormData({
      patientName: '',
      patientDob: '',
      taskTypeId: '',
      assignedToId: defaultAssignedTo,
      statusId: '',
      dueDate: '',
      note: '',
      taskTagIds: [],
      fileUrls: [],
      isLabTask: isMyTask && !isEditMode ? undefined : (isLab || undefined)
    });
    setErrors({});
    setHasUploadingFiles(false);
    setActiveTab(initialTab);
  };

  const getFilteredTaskTypes = () => {
    if (!isMyTask || isEditMode) {
      return taskTypes;
    }
    
    if (formData.isLabTask === undefined) {
      return [];
    }
    
    return taskTypes.filter(type => type.isLab === formData.isLabTask);
  };

  const getFilteredTaskStatuses = () => {
    if (!isMyTask || isEditMode) {
      return taskStatuses;
    }
    
    if (formData.isLabTask === undefined) {
      return [];
    }
    
    return taskStatuses.filter(status => status.isLab === formData.isLabTask);
  };

  const formatDateForInput = (dateString: string) => {
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (isMyTask && !isEditMode && formData.isLabTask === undefined) {
      newErrors.isLabTask = 'Task category is required';
    }

    if (!formData.patientName.trim()) {
      newErrors.patientName = 'Patient name is required';
    }

    if (!formData.taskTypeId) {
      newErrors.taskTypeId = 'Task type is required';
    }

    if (!formData.statusId) {
      newErrors.statusId = 'Status is required';
    }

    if (formData.patientDob && new Date(formData.patientDob) > new Date()) {
      newErrors.patientDob = 'Date of birth cannot be in the future';
    }

    if (formData.dueDate && new Date(formData.dueDate) < new Date()) {
      newErrors.dueDate = 'Due date cannot be in the past';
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

    if (hasUploadingFiles) {
      addNotification({
        type: 'warning',
        title: 'Files Uploading',
        message: 'Please wait for all files to finish uploading before submitting.'
      });
      return;
    }

    setIsLoading(true);
    try {
      if (isEditMode) {
        const updateData: UpdateTaskData = {
          patientName: formData.patientName,
          patientDob: formData.patientDob || undefined,
          taskTypeId: formData.taskTypeId,
          assignedToId: formData.assignedToId,
          statusId: formData.statusId,
          dueDate: formData.dueDate,
          note: formData.note || undefined,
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
          assignedToId: formData.assignedToId,
          statusId: formData.statusId,
          dueDate: formData.dueDate,
          taskTagIds: formData.taskTagIds.length > 0 ? formData.taskTagIds : undefined,
          fileUrls: formData.fileUrls.length > 0 ? formData.fileUrls : undefined
        };

        const newTask = await taskService.createTask(createData);
        
        // If there's a note, create a comment for the task
        if (formData.note && formData.note.trim()) {
          try {
            await commentService.createComment({
              description: formData.note.trim(),
              taskId: newTask.id
            });
          } catch (commentError) {
            console.error('Error creating comment:', commentError);
            // Don't fail the task creation if comment creation fails
            addNotification({
              type: 'warning',
              title: 'Task Created',
              message: 'Task was created successfully, but failed to add the note as a comment.'
            });
          }
        }
        
        if (!formData.note || !formData.note.trim()) {
          addNotification({
            type: 'success',
            title: 'Task Created',
            message: 'Task has been created successfully.'
          });
        } else {
          addNotification({
            type: 'success',
            title: 'Task Created',
            message: 'Task has been created successfully with initial comment.'
          });
        }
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

  const handleInputChange = (field: keyof FormData, value: string | string[] | boolean) => {
    if (!canEditField(field)) return;

    setFormData(prev => {
      const newData = {
        ...prev,
        [field]: value
      };
      
      if (field === 'isLabTask' && isMyTask && !isEditMode) {
        newData.taskTypeId = '';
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
    
    setHasUploadingFiles(true);
    try {
      const response = await fileService.uploadFiles(files);
      setHasUploadingFiles(false);
      return response;
    } catch (error) {
      setHasUploadingFiles(false);
      throw error;
    }
  };

  const handleFileDelete = async (fileUrl: string): Promise<void> => {
    if (!canEditField('fileUrls')) {
      throw new Error('You do not have permission to delete files');
    }
    return await fileService.deleteFile(fileUrl);
  };

  const handleFileNotification = (notification: {
    type: 'success' | 'error' | 'warning';
    title: string;
    message: string;
  }) => {
    addNotification(notification);
  };

  if (!isOpen) return null;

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
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {isMyTask && !isEditMode && (
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-gray-700">
                          Task Category *
                        </label>
                        <div className="mt-1 relative">
                          <select
                            value={formData.isLabTask === undefined ? '' : formData.isLabTask ? 'lab' : 'non-lab'}
                            onChange={(e) => handleInputChange('isLabTask', e.target.value === 'lab')}
                            className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                              errors.isLabTask ? 'border-red-300' : 'border-gray-300'
                            }`}
                          >
                            <option value="">Select task category</option>
                            <option value="lab">Lab Task</option>
                            <option value="non-lab">Non-Lab Task</option>
                          </select>
                          {errors.isLabTask && (
                            <div className="flex items-center mt-1 text-sm text-red-600">
                              <AlertCircle className="w-4 h-4 mr-1" />
                              {errors.isLabTask}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Task Type *
                      </label>
                      <div className="mt-1 relative">
                        <select
                          value={formData.taskTypeId}
                          onChange={(e) => handleInputChange('taskTypeId', e.target.value)}
                          disabled={!canEditField('taskTypeId') || (isMyTask && !isEditMode && formData.isLabTask === undefined)}
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.taskTypeId ? 'border-red-300' : 'border-gray-300'
                          } ${(!canEditField('taskTypeId') || (isMyTask && !isEditMode && formData.isLabTask === undefined)) ? 'bg-gray-50 cursor-not-allowed' : ''}`}
                        >
                          <option value="">
                            {isMyTask && !isEditMode && formData.isLabTask === undefined 
                              ? 'Select category first' 
                              : 'Select task type'
                            }
                          </option>
                          {getFilteredTaskTypes().map((type) => (
                            <option key={type.id} value={type.id}>
                              {type.name}
                            </option>
                          ))}
                        </select>
                        {errors.taskTypeId && (
                          <div className="flex items-center mt-1 text-sm text-red-600">
                            <AlertCircle className="w-4 h-4 mr-1" />
                            {errors.taskTypeId}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Patient Name *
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
                          disabled={!canEditField('statusId') || (isMyTask && !isEditMode && formData.isLabTask === undefined)}
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.statusId ? 'border-red-300' : 'border-gray-300'
                          } ${(!canEditField('statusId') || (isMyTask && !isEditMode && formData.isLabTask === undefined)) ? 'bg-gray-50 cursor-not-allowed' : ''}`}
                        >
                          <option value="">
                            {isMyTask && !isEditMode && formData.isLabTask === undefined 
                              ? 'Select category first' 
                              : 'Select status'
                            }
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

                  {/* Enhanced Notes Section */}
                  <div className="bg-gray-50 p-4 rounded-lg border">
                    <div className="flex items-center gap-2 mb-3">
                      <StickyNote className="w-5 h-5 text-orange-500" />
                      <label className="block text-sm font-medium text-gray-700">
                        Task Notes
                      </label>
                      {isEditMode && (
                        <span className="text-xs text-gray-500">(Will be added as a comment)</span>
                      )}
                    </div>
                    
                    {/* Show existing note if in edit mode */}
                    {isEditMode && task?.note && (
                      <div className="mb-3 p-3 bg-white rounded border-l-4 border-blue-500">
                        <div className="flex items-start gap-2">
                          <FileText className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-700 mb-1">Original Task Note:</p>
                            <p className="text-sm text-gray-600 whitespace-pre-wrap">{task.note}</p>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Note input area */}
                    <div className="space-y-3">
                      <textarea
                        value={formData.note}
                        onChange={(e) => handleInputChange('note', e.target.value)}
                        disabled={!canEditField('note')}
                        rows={4}
                        className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:border-blue-500 resize-none ${
                          !canEditField('note') ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'
                        }`}
                        placeholder={isEditMode 
                          ? "Add additional notes or updates to this task..." 
                          : "Add detailed notes, instructions, or observations for this task..."
                        }
                      />
                      
                      {/* Note features */}
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center gap-4">
                          <span>📄 Supports rich text formatting</span>
                          <span>📎 Attach files below</span>
                        </div>
                        <span>{formData.note.length} characters</span>
                      </div>
                      
                      {/* Quick note templates for common scenarios */}
                      {!isEditMode && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleInputChange('note', 'Priority: High\nReason: ')}
                            className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                          >
                            🚨 Priority Task
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInputChange('note', 'Follow-up required:\nNext steps: ')}
                            className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                          >
                            📋 Follow-up
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInputChange('note', 'Lab results needed:\nSpecific tests: ')}
                            className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                          >
                            🧪 Lab Request
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInputChange('note', 'Patient contacted:\nDiscussion: ')}
                            className="px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded hover:bg-purple-200"
                          >
                            📞 Patient Contact
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <FileUpload
                    currentFiles={formData.fileUrls}
                    onFilesChange={handleFilesChange}
                    uploadFunction={handleFileUpload}
                    deleteFunction={handleFileDelete}
                    onNotification={handleFileNotification}
                    maxFiles={10}
                    maxSize={50 * 1024 * 1024}
                    label="Attachments"
                    description="Images, PDFs, Office documents"
                    disabled={isLoading || !canEditField('fileUrls')}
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
                        disabled={isLoading || hasUploadingFiles}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                        {hasUploadingFiles ? 'Uploading files...' : 
                         isEditMode ? 'Update Task' : 'Create Task'}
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