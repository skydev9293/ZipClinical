import React, { useEffect, useState } from 'react';
import { useGetCallback, usePostCallback, useDeleteCallback, usePutCallback } from '../hooks/useHttp';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Tag,
  X,
  Save,
  FlaskConical
} from 'lucide-react';

interface TaskStatus {
  id: string;
  name: string;
  color: string;
  isActive: boolean;
  isLab: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TaskStatusForm {
  name: string;
  color: string;
  isActive: boolean;
  isLab: boolean;
}

const TaskStatuses: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [labFilter, setLabFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTaskStatus, setSelectedTaskStatus] = useState<TaskStatus | null>(null);
  const [formData, setFormData] = useState<TaskStatusForm>({
    name: '',
    color: '#3B82F6',
    isActive: true,
    isLab: false
  });
  const [taskStatuses, setTaskStatuses] = useState<TaskStatus[]>([]);

  const [isLoading, fetchTaskStatuses] = useGetCallback('/task-meta/statuses', {
    errorMessage: 'Failed to fetch task statuses'
  });

  const [isCreating, createTaskStatus] = usePostCallback('/task-meta/statuses', {
    successMessage: 'Task status created successfully',
    onSuccess: () => {
      fetchTaskStatusList();
      setShowAddModal(false);
      resetForm();
    }
  });

  const [isUpdating, updateTaskStatus] = usePutCallback('/task-meta/statuses', {
    successMessage: 'Task status updated successfully',
    onSuccess: () => {
      fetchTaskStatusList();
      setShowEditModal(false);
      resetForm();
    }
  });

  const [isDeleting, deleteTaskStatus] = useDeleteCallback('/task-meta/statuses', {
    successMessage: 'Task status deleted successfully',
    onSuccess: () => {
      fetchTaskStatusList();
    }
  });

  const [isToggling, toggleTaskStatusStatus] = usePutCallback('/task-meta/statuses/toggle-status', {
    onSuccess: () => {
      fetchTaskStatusList();
    }
  });

  const fetchTaskStatusList = () => {
    fetchTaskStatuses().then(({ data }) => {
      setTaskStatuses(data.statuses);
    });
  };

  useEffect(() => {
    fetchTaskStatusList();
  }, []);

  const resetForm = () => {
    setFormData({
      name: '',
      color: '#3B82F6',
      isActive: true,
      isLab: false
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (showEditModal && selectedTaskStatus) {
      await updateTaskStatus({ id: selectedTaskStatus.id, ...formData });
    } else {
      await createTaskStatus(formData);
    }
  };

  const handleEdit = (taskStatus: TaskStatus) => {
    setSelectedTaskStatus(taskStatus);
    setFormData({
      name: taskStatus.name,
      color: taskStatus.color,
      isActive: taskStatus.isActive,
      isLab: taskStatus.isLab
    });
    setShowEditModal(true);
  };

  const handleToggleStatus = async (statusId: string) => {
    await toggleTaskStatusStatus({ statusId });
  };

  const handleDeleteTaskStatus = async (statusId: string) => {
    if (window.confirm('Are you sure you want to delete this task status?')) {
      await deleteTaskStatus(statusId);
    }
  };

  const filteredTaskStatuses = taskStatuses.filter(status => {
    const matchesSearch = status.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && status.isActive) ||
                         (statusFilter === 'inactive' && !status.isActive);
    const matchesLab = labFilter === 'all' ||
                      (labFilter === 'lab' && status.isLab) ||
                      (labFilter === 'non-lab' && !status.isLab);
    
    return matchesSearch && matchesStatus && matchesLab;
  });

  return (
    <div className="p-6">
      <div className={`transition-all duration-300 ${(showAddModal || showEditModal) ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>

      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Task Statuses</h1>
          <p className="text-gray-600 mt-2">Manage task status configurations</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Task Status
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search task statuses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select
            value={labFilter}
            onChange={(e) => setLabFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Types</option>
            <option value="lab">Lab Statuses</option>
            <option value="non-lab">Non-Lab Statuses</option>
          </select>
        </div>
      </div>

      {/* Task Statuses List */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Color
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Created
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                  Loading task statuses...
                </td>
              </tr>
            ) : filteredTaskStatuses.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                  No task statuses found
                </td>
              </tr>
            ) : (
              filteredTaskStatuses.map((status) => (
                <tr key={status.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div 
                        className="w-4 h-4 rounded-full mr-3" 
                        style={{ backgroundColor: status.color }}
                      ></div>
                      <div className="text-sm font-medium text-gray-900">
                        {status.name}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 font-mono">
                      {status.color}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {status.isLab && (
                        <FlaskConical className="w-4 h-4 text-blue-600 mr-2"/>
                      )}
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          status.isLab
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {status.isLab ? 'Lab' : 'Non-Lab'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        status.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {status.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(status.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => handleToggleStatus(status.id)}
                        className={`p-1 rounded-full ${
                          status.isActive
                            ? 'text-green-600 hover:bg-green-100'
                            : 'text-red-600 hover:bg-red-100'
                        }`}
                        title={status.isActive ? 'Deactivate' : 'Activate'}
                        disabled={isToggling}
                      >
                        {status.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleEdit(status)}
                        className="text-indigo-600 hover:text-indigo-900 p-1 rounded-full hover:bg-indigo-100"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteTaskStatus(status.id)}
                        className="text-red-600 hover:text-red-900 p-1 rounded-full hover:bg-red-100"
                        title="Delete"
                        disabled={isDeleting}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      </div>
      {(showAddModal || showEditModal) && (
        <div className="fixed inset-0 flex items-center justify-center p-4 z-50">
          <div className="relative top-20 mx-auto p-5 w-96 shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {showEditModal ? 'Edit Task Status' : 'Add Task Status'}
              </h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setShowEditModal(false);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter status name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Color
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({...formData, color: e.target.value})}
                    className="w-12 h-10 border border-gray-300 rounded-md cursor-pointer"
                  />
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({...formData, color: e.target.value})}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                    placeholder="#000000"
                    pattern="^#[0-9A-Fa-f]{6}$"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
                    Active
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isLab"
                    checked={formData.isLab}
                    onChange={(e) => setFormData({...formData, isLab: e.target.checked})}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isLab" className="ml-2 block text-sm text-gray-900 flex items-center">
                    <FlaskConical className="w-4 h-4 mr-1" />
                    Lab Status
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setShowEditModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 flex items-center"
                >
                  {(isCreating || isUpdating) && (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  )}
                  <Save className="w-4 h-4 mr-2" />
                  {showEditModal ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskStatuses; 