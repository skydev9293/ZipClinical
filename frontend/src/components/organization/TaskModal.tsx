'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  AlertCircle,
  Loader2,
  MessageCircle
} from 'lucide-react';
import { Task, CreateTaskData, UpdateTaskData } from '@/lib/api/types';
import { TaskStatus, TaskType, TaskTag, taskMetaService } from '@/lib/api/services/taskmeta.service';
import { taskService } from '@/lib/api/services/task.service';
import { fileService } from '@/lib/api/services/file.service';
import { useNotification } from '../NotificationContainer';
import { CompanyMember, organizationService } from '@/lib/api/services/organization.service';
import FileUpload from '../FileUpload';
import TaskComments from './TaskComments';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  task?: Task | null;
  isLab: boolean;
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
}

const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  task,
  isLab
}) => {
  const { addNotification } = useNotification();
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasUploadingFiles, setHasUploadingFiles] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'comments'>('details');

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
    fileUrls: []
  });

  const isEditMode = !!task;

  useEffect(() => {
    if (isOpen) {
      loadMetadata();
      loadUsers();
      if (task) {
        populateFormData(task);
      } else {
        resetForm();
      }
    }
  }, [isOpen, task, isLab]);

  const loadMetadata = async () => {
    setIsLoadingData(true);
    try {
      const metadata = await taskMetaService.getAllTaskMetadata();

      const filteredStatuses = metadata.statuses.filter(status =>
        isLab ? status.isLab : !status.isLab
      );
      const filteredTypes = metadata.types.filter(type =>
        isLab ? type.isLab : !type.isLab
      );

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
      fileUrls: task.fileUrls || []
    });
  };

  const resetForm = () => {
    setFormData({
      patientName: '',
      patientDob: '',
      taskTypeId: '',
      assignedToId: '',
      statusId: taskStatuses[0]?.id || '',
      dueDate: '',
      note: '',
      taskTagIds: [],
      fileUrls: []
    });
    setErrors({});
    setHasUploadingFiles(false);
    setActiveTab('details');
  };

  const formatDateForInput = (dateString: string) => {
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.patientName.trim()) {
      newErrors.patientName = 'Patient name is required';
    }

    if (!formData.taskTypeId) {
      newErrors.taskTypeId = 'Task type is required';
    }

    if (!formData.assignedToId) {
      newErrors.assignedToId = 'Assigned to is required';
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
          note: formData.note || undefined,
          taskTagIds: formData.taskTagIds.length > 0 ? formData.taskTagIds : undefined,
          fileUrls: formData.fileUrls.length > 0 ? formData.fileUrls : undefined
        };

        await taskService.createTask(createData);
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

  const handleInputChange = (field: keyof FormData, value: string | string[]) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  // File upload handlers
  const handleFilesChange = (fileUrls: string[]) => {
    setFormData(prev => ({
      ...prev,
      fileUrls
    }));
  };

  const handleFileUpload = async (files: File[]): Promise<{ fileUrls: string[] }> => {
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
              {isEditMode ? 'Edit Task' : 'Create New Task'}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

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
              {/* Task Details Tab */}
              {activeTab === 'details' && (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Task Type *
                      </label>
                      <div className="mt-1 relative">
                        <select
                          value={formData.taskTypeId}
                          onChange={(e) => handleInputChange('taskTypeId', e.target.value)}
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.taskTypeId ? 'border-red-300' : 'border-gray-300'
                          }`}
                        >
                          <option value="">Select task type</option>
                          {taskTypes.map((type) => (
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
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.patientName ? 'border-red-300' : 'border-gray-300'
                          }`}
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
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.patientDob ? 'border-red-300' : 'border-gray-300'
                          }`}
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
                      </label>
                      <div className="mt-1 relative">
                        <select
                          value={formData.assignedToId}
                          onChange={(e) => handleInputChange('assignedToId', e.target.value)}
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.assignedToId ? 'border-red-300' : 'border-gray-300'
                          }`}
                        >
                          <option value="">Staff Of the Day</option>
                          {users.map((user) => (
                            <option key={user.id} value={user.id}>
                              {user.firstName} {user.lastName}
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
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.dueDate ? 'border-red-300' : 'border-gray-300'
                          }`}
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
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${
                            errors.statusId ? 'border-red-300' : 'border-gray-300'
                          }`}
                        >
                          <option value="">Select status</option>
                          {taskStatuses.map((status) => (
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

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Note
                    </label>
                    <div className="mt-1">
                      <textarea
                        value={formData.note}
                        onChange={(e) => handleInputChange('note', e.target.value)}
                        rows={4}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:border-blue-500"
                        placeholder="Add any additional notes..."
                      />
                    </div>
                  </div>

                  {/* File Upload Component */}
                  <FileUpload
                    currentFiles={formData.fileUrls}
                    onFilesChange={handleFilesChange}
                    uploadFunction={handleFileUpload}
                    deleteFunction={handleFileDelete}
                    onNotification={handleFileNotification}
                    maxFiles={10}
                    maxSize={50 * 1024 * 1024} // 50MB
                    label="Attachments"
                    description="Images, PDFs, Office documents"
                    disabled={isLoading}
                  />

                  <div className="flex justify-end space-x-3 pt-6 border-t">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading || hasUploadingFiles}
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                      {hasUploadingFiles ? 'Uploading files...' : 
                       isEditMode ? 'Update Task' : 'Create Task'}
                    </button>
                  </div>
                </form>
              )}

              {activeTab === 'comments' && isEditMode && (
                <TaskComments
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