'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Tag,
  AlertCircle,
  Loader2,
  Upload,
  File,
  Trash2,
  Eye
} from 'lucide-react';
import { Task, CreateTaskData, UpdateTaskData } from '@/lib/api/types';
import { TaskStatus, TaskType, TaskTag, taskMetaService } from '@/lib/api/services/taskmeta.service';
import { taskService } from '@/lib/api/services/task.service';
import { fileService } from '@/lib/api/services/file.service';
import { useNotification } from '../NotificationContainer';
import { CompanyMember, organizationService } from '@/lib/api/services/organization.service';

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

// Add upload tracking interface
interface UploadingFile {
  file: File;
  progress: number;
  status: 'uploading' | 'completed' | 'error';
  url?: string;
  error?: string;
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
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);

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
      console.log('users', users);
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
    setUploadingFiles([]);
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

    if (!formData.dueDate) {
      newErrors.dueDate = 'Due date is required';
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

    // Check if there are any files still uploading
    const stillUploading = uploadingFiles.some(f => f.status === 'uploading');
    if (stillUploading) {
      addNotification({
        type: 'warning',
        title: 'Files Uploading',
        message: 'Please wait for all files to finish uploading before submitting.'
      });
      return;
    }

    setIsLoading(true);
    try {
      // Use existing file URLs (files were already uploaded)
      const allFileUrls = formData.fileUrls;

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
          fileUrls: allFileUrls.length > 0 ? allFileUrls : undefined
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
          fileUrls: allFileUrls.length > 0 ? allFileUrls : undefined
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

  const handleTagToggle = (tagId: string) => {
    const currentTags = formData.taskTagIds;
    const newTags = currentTags.includes(tagId)
      ? currentTags.filter(id => id !== tagId)
      : [...currentTags, tagId];

    handleInputChange('taskTagIds', newTags);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const validFiles: File[] = [];
    const errors: string[] = [];

    Array.from(files).forEach((file) => {
      if (!fileService.validateFileType(file)) {
        errors.push(`${file.name}: Unsupported file type`);
        return;
      }

      if (!fileService.validateFileSize(file)) {
        errors.push(`${file.name}: File too large (max 50MB)`);
        return;
      }

      validFiles.push(file);
    });

    if (errors.length > 0) {
      addNotification({
        type: 'error',
        title: 'File Validation Error',
        message: errors.join(', ')
      });
    }

    if (validFiles.length > 0) {
      // Initialize uploading files state
      const newUploadingFiles: UploadingFile[] = validFiles.map(file => ({
        file,
        progress: 0,
        status: 'uploading' as const
      }));

      setUploadingFiles(prev => [...prev, ...newUploadingFiles]);

      // Upload files one by one
      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        try {
          const response = await fileService.uploadFiles([file]);
          
          // Update the uploading file status to completed
          setUploadingFiles(prev => prev.map(uf => 
            uf.file.name === file.name && uf.file.size === file.size
              ? { ...uf, status: 'completed' as const, progress: 100, url: response.fileUrls[0] }
              : uf
          ));

          // Add the file URL to form data
          setFormData(prev => ({
            ...prev,
            fileUrls: [...prev.fileUrls, response.fileUrls[0]]
          }));

        } catch (error) {
          console.error('Error uploading file:', error);
          
          // Update the uploading file status to error
          setUploadingFiles(prev => prev.map(uf => 
            uf.file.name === file.name && uf.file.size === file.size
              ? { ...uf, status: 'error' as const, error: 'Upload failed' }
              : uf
          ));

          addNotification({
            type: 'error',
            title: 'Upload Failed',
            message: `Failed to upload ${file.name}. Please try again.`
          });
        }
      }
    }

    // Reset file input
    event.target.value = '';
  };

  const removeUploadedFile = async (fileUrl: string, index: number) => {
    try {
      await fileService.deleteFile(fileUrl);
      
      // Remove from form data
      setFormData(prev => ({
        ...prev,
        fileUrls: prev.fileUrls.filter((_, i) => i !== index)
      }));

      // Remove from uploading files if it exists there
      setUploadingFiles(prev => prev.filter(uf => uf.url !== fileUrl));
      
      addNotification({
        type: 'success',
        title: 'File Deleted',
        message: 'File has been deleted successfully.'
      });
    } catch (error) {
      console.error('Error deleting file:', error);
      addNotification({
        type: 'error',
        title: 'Delete Error',
        message: 'Failed to delete file. Please try again.'
      });
    }
  };

  const removeUploadingFile = (file: File) => {
    setUploadingFiles(prev => prev.filter(uf => 
      !(uf.file.name === file.name && uf.file.size === file.size)
    ));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={onClose} />

        <div className="inline-block w-full max-w-2xl p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-lg">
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

          {isLoadingData ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              <span className="ml-2 text-gray-600">Loading...</span>
            </div>
          ) : (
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
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${errors.taskTypeId ? 'border-red-300' : 'border-gray-300'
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
                    Date of Birth
                  </label>
                  <div className="mt-1 relative">
                    <input
                      type="date"
                      value={formData.patientDob}
                      onChange={(e) => handleInputChange('patientDob', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${errors.patientDob ? 'border-red-300' : 'border-gray-300'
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
                    Due Date *
                  </label>
                  <div className="mt-1 relative">
                    <input
                      type="date"
                      value={formData.dueDate}
                      onChange={(e) => handleInputChange('dueDate', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${errors.dueDate ? 'border-red-300' : 'border-gray-300'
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
                    Patient Name *
                  </label>
                  <div className="mt-1 relative">
                    <input
                      type="text"
                      value={formData.patientName}
                      onChange={(e) => handleInputChange('patientName', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${errors.patientName ? 'border-red-300' : 'border-gray-300'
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
                    Assigned To *
                  </label>
                  <div className="mt-1 relative">
                    <select
                      value={formData.assignedToId}
                      onChange={(e) => handleInputChange('assignedToId', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${errors.assignedToId ? 'border-red-300' : 'border-gray-300'
                        }`}
                    >
                      <option value="">Select assignee</option>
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
                    Status *
                  </label>
                  <div className="mt-1 relative">
                    <select
                      value={formData.statusId}
                      onChange={(e) => handleInputChange('statusId', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-1 focus:border-blue-500 ${errors.statusId ? 'border-red-300' : 'border-gray-300'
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

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Attachments
                  </label>
                  
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                    <input
                      type="file"
                      multiple
                      onChange={handleFileUpload}
                      className="hidden"
                      id="file-upload"
                      accept=".jpg,.jpeg,.png,.gif,.webp,.bmp,.tiff,.txt,.pdf,.csv,.json,.docx,.xlsx,.pptx,.doc,.xls,.ppt,.odt,.ods,.rtf"
                    />
                    <label
                      htmlFor="file-upload"
                      className="cursor-pointer flex flex-col items-center justify-center space-y-2"
                    >
                      <Upload className="w-8 h-8 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        Click to upload files or drag and drop
                      </span>
                      <span className="text-xs text-gray-500">
                        Images, PDFs, Office documents (max 50MB each)
                      </span>
                    </label>
                  </div>

                  {/* Existing Files */}
                  {formData.fileUrls.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Current Files</h4>
                      <div className="space-y-2">
                        {formData.fileUrls.map((fileUrl, index) => {
                          const filename = fileUrl.split('/').pop() || 'Unknown file';
                          return (
                            <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded border">
                              <div className="flex items-center space-x-2">
                                <File className="w-4 h-4 text-gray-500" />
                                <span className="text-sm text-gray-700">{filename}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <button
                                  type="button"
                                  onClick={() => window.open(fileUrl, '_blank')}
                                  className="p-1 text-blue-600 hover:text-blue-800"
                                  title="View file"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeUploadedFile(fileUrl, index)}
                                  className="p-1 text-red-600 hover:text-red-800"
                                  title="Delete file"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Uploading Files */}
                  {uploadingFiles.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Uploading Files</h4>
                      <div className="space-y-2">
                        {uploadingFiles.map((uploadFile, index) => (
                          <div key={index} className={`p-2 rounded border ${
                            uploadFile.status === 'completed' ? 'bg-green-50 border-green-200' :
                            uploadFile.status === 'error' ? 'bg-red-50 border-red-200' :
                            'bg-blue-50 border-blue-200'
                          }`}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-2 flex-1">
                                <File className={`w-4 h-4 ${
                                  uploadFile.status === 'completed' ? 'text-green-500' :
                                  uploadFile.status === 'error' ? 'text-red-500' :
                                  'text-blue-500'
                                }`} />
                                <span className="text-sm text-gray-700">{uploadFile.file.name}</span>
                                <span className="text-xs text-gray-500">
                                  ({fileService.formatFileSize(uploadFile.file.size)})
                                </span>
                                {uploadFile.status === 'uploading' && (
                                  <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                                )}
                                {uploadFile.status === 'completed' && (
                                  <span className="text-xs text-green-600 font-medium">✓ Uploaded</span>
                                )}
                                {uploadFile.status === 'error' && (
                                  <span className="text-xs text-red-600 font-medium">✗ Failed</span>
                                )}
                              </div>
                              <div className="flex items-center space-x-1">
                                {uploadFile.status === 'completed' && uploadFile.url && (
                                  <button
                                    type="button"
                                    onClick={() => window.open(uploadFile.url, '_blank')}
                                    className="p-1 text-blue-600 hover:text-blue-800"
                                    title="View file"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => removeUploadingFile(uploadFile.file)}
                                  className="p-1 text-red-600 hover:text-red-800"
                                  title="Remove file"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            {uploadFile.error && (
                              <div className="mt-1 text-xs text-red-600">
                                {uploadFile.error}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {taskTags.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tags
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {taskTags.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => handleTagToggle(tag.id)}
                        className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${formData.taskTagIds.includes(tag.id)
                          ? 'bg-blue-100 text-blue-800 border-blue-200'
                          : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'
                          }`}
                      >
                        <Tag className="w-3 h-3 mr-1" />
                        {tag.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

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
                  disabled={isLoading || uploadingFiles.some(f => f.status === 'uploading')}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {uploadingFiles.some(f => f.status === 'uploading') ? 'Uploading files...' : 
                   isEditMode ? 'Update Task' : 'Create Task'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskModal;