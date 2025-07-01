import React, { useEffect, useState } from 'react';
import { useGetCallback, usePostCallback, useDeleteCallback, usePutCallback } from '../hooks/useHttp';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  FileText,
  X,
  Save,
  FlaskConical
} from 'lucide-react';

interface TaskType {
  id: string;
  name: string;
  color: string;
  isActive: boolean;
  category: number; // 0: General, 1: Lab, 2: Imaging
  createdAt: string;
  updatedAt: string;
}

interface TaskTypeForm {
  name: string;
  color: string;
  isActive: boolean;
  category: number; // 0: General, 1: Lab, 2: Imaging
}

const TaskTypes: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [labFilter, setLabFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTaskType, setSelectedTaskType] = useState<TaskType | null>(null);
  const [formData, setFormData] = useState<TaskTypeForm>({
    name: '',
    color: '#10B981',
    isActive: true,
    category: 0
  });
  const [taskTypes, setTaskTypes] = useState<TaskType[]>([]);

  const [isLoading, fetchTaskTypes] = useGetCallback('/task-meta/types', {
    errorMessage: 'Failed to fetch task types'
  });

  const [isCreating, createTaskType] = usePostCallback('/task-meta/types', {
    successMessage: 'Task type created successfully',
    onSuccess: () => {
      fetchTaskTypeList();
      setShowAddModal(false);
      resetForm();
    }
  });

  const [isUpdating, updateTaskType] = usePutCallback('/task-meta/types', {
    successMessage: 'Task type updated successfully',
    onSuccess: () => {
      fetchTaskTypeList();
      setShowEditModal(false);
      resetForm();
    }
  });

  const [isDeleting, deleteTaskType] = useDeleteCallback('/task-meta/types', {
    successMessage: 'Task type deleted successfully',
    onSuccess: () => {
      fetchTaskTypeList();
    }
  });

  const [isToggling, toggleTaskTypeStatus] = usePutCallback('/task-meta/types/toggle-status', {
    onSuccess: () => {
      fetchTaskTypeList();
    }
  });

  const fetchTaskTypeList = () => {
    fetchTaskTypes().then(({ data }) => {
      setTaskTypes(data.types);
    });
  };

  useEffect(() => {
    fetchTaskTypeList();
  }, []);

  const resetForm = () => {
    setFormData({
      name: '',
      color: '#10B981',
      isActive: true,
      category: 0
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (showEditModal && selectedTaskType) {
      await updateTaskType({ id: selectedTaskType.id, ...formData });
    } else {
      await createTaskType(formData);
    }
  };

  const handleEdit = (taskType: TaskType) => {
    setSelectedTaskType(taskType);
    setFormData({
      name: taskType.name,
      color: taskType.color,
      isActive: taskType.isActive,
      category: taskType.category
    });
    setShowEditModal(true);
  };

  const handleToggleStatus = async (typeId: string) => {
    await toggleTaskTypeStatus({ typeId });
  };

  const handleDeleteTaskType = async (typeId: string) => {
    if (window.confirm('Are you sure you want to delete this task type?')) {
      await deleteTaskType(typeId);
    }
  };

  const filteredTaskTypes = taskTypes.filter(type => {
    const matchesSearch = type.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'active' && type.isActive) ||
      (statusFilter === 'inactive' && !type.isActive);
    const matchesCategory = labFilter === 'all' ||
      (labFilter === 'general' && type.category === 0) ||
      (labFilter === 'lab' && type.category === 1) ||
      (labFilter === 'imaging' && type.category === 2);

    return matchesSearch && matchesStatus && matchesCategory;
  });

  return (
    <div className="p-6">
      <div className={`transition-all duration-300 ${(showAddModal || showEditModal) ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Task Types</h1>
            <p className="text-gray-600 mt-2">Manage task type configurations</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Task Type
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search task types..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <select
              value={labFilter}
              onChange={(e) => setLabFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="all">All Categories</option>
              <option value="general">General</option>
              <option value="lab">Lab</option>
              <option value="imaging">Imaging</option>
            </select>
          </div>
        </div>

        {/* Task Types List */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Color
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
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
                    Loading task types...
                  </td>
                </tr>
              ) : filteredTaskTypes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    No task types found
                  </td>
                </tr>
              ) : (
                filteredTaskTypes.map((type) => (
                  <tr key={type.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div
                          className="w-4 h-4 rounded-full mr-3"
                          style={{ backgroundColor: type.color }}
                        ></div>
                        <div className="text-sm font-medium text-gray-900">
                          {type.name}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 font-mono">
                        {type.color}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {type.category === 1 && (
                          <FlaskConical className="w-4 h-4 text-green-600 mr-2" />
                        )}
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            type.category === 0 ? 'bg-gray-100 text-gray-800' :
                            type.category === 1 ? 'bg-green-100 text-green-800' :
                            'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {type.category === 0 ? 'General' : 
                           type.category === 1 ? 'Lab' : 'Imaging'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${type.isActive
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                          }`}
                      >
                        {type.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(type.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleToggleStatus(type.id)}
                          className={`p-1 rounded-full ${type.isActive
                              ? 'text-green-600 hover:bg-green-100'
                              : 'text-red-600 hover:bg-red-100'
                            }`}
                          title={type.isActive ? 'Deactivate' : 'Activate'}
                          disabled={isToggling}
                        >
                          {type.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => handleEdit(type)}
                          className="text-indigo-600 hover:text-indigo-900 p-1 rounded-full hover:bg-indigo-100"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTaskType(type.id)}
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
                {showEditModal ? 'Edit Task Type' : 'Add Task Type'}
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
                  Type Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="Enter type name"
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
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-12 h-10 border border-gray-300 rounded-md cursor-pointer"
                  />
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 font-mono"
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
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
                    Active
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value={0}>General</option>
                    <option value={1}>Lab</option>
                    <option value={2}>Imaging</option>
                  </select>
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
                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 flex items-center"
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

export default TaskTypes; 