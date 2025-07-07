import React, { useEffect, useState } from 'react';
import { useGetCallback, usePostCallback, useDeleteCallback, usePutCallback } from '../hooks/useHttp';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Tag,
  BarChart3,
  FileText,
  Zap,
  Settings,
  X,
  Save
} from 'lucide-react';

interface Organization {
  id: string;
  name: string;
  description?: string;
}

interface Prompt {
  id: string;
  title: string;
  content: string;
  category: string;
  description?: string;
  temperature: number;
  isActive: boolean;
  isSystem: boolean;
  version: string;
  usageCount: number;
  tags: string[];
  isGlobal: boolean;
  promptOrganizations?: {
    organization: Organization;
  }[];
  createdAt: string;
  updatedAt: string;
}

interface PromptForm {
  title: string;
  content: string;
  category: string;
  description: string;
  temperature: number;
  isActive: boolean;
  isSystem: boolean;
  version: string;
  tags: string[];
  isGlobal: boolean;
  organizationIds: string[];
}

const categories = [
  'URGENT_CARE',
  'PRIMARY_CARE',
  'BILLING_CODING'
];

const Prompts: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
  const [formData, setFormData] = useState<PromptForm>({
    title: '',
    content: '',
    category: 'URGENT_CARE',
    description: '',
    temperature: 0.7,
    isActive: true,
    isSystem: false,
    version: '1.0',
    tags: [],
    isGlobal: false,
    organizationIds: []
  });
  const [tagInput, setTagInput] = useState('');
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);

  const [isLoading, fetchPromptList] = useGetCallback('/prompts', {
    errorMessage: 'Failed to fetch prompts'
  });

  const [, fetchOrganizationList] = useGetCallback('/organizations', {
    errorMessage: 'Failed to fetch organizations'
  });

  const [isCreating, createPrompt] = usePostCallback('/prompts', {
    successMessage: 'Prompt created successfully',
    onSuccess: () => {
      fetchPrompts();
      setShowAddModal(false);
      resetForm();
    }
  });

  const [isUpdating, updatePrompt] = usePutCallback('/prompts', {
    successMessage: 'Prompt updated successfully',
    onSuccess: () => {
      fetchPrompts();
      setShowEditModal(false);
      resetForm();
    }
  });

  const [isDeleting, deletePrompt] = useDeleteCallback('/prompts', {
    successMessage: 'Prompt deleted successfully',
    onSuccess: () => {
      fetchPrompts();
    }
  });

  const [isToggling, togglePromptStatus] = usePutCallback('/prompts/toggle-status', {
    onSuccess: () => {
      fetchPrompts();
    }
  });

  const mockPrompts: Prompt[] = [
    {
      id: '1',
      title: 'Medical Report Analysis',
      content: 'Analyze the following medical report and provide a comprehensive summary highlighting key findings, diagnoses, and recommendations.',
      category: 'MEDICAL_ANALYSIS',
      description: 'Comprehensive medical report analysis with key insights',
      temperature: 0.7,
      isActive: true,
      isSystem: true,
      version: '2.1',
      usageCount: 245,
      tags: ['medical', 'analysis', 'report'],
      isGlobal: false,
      promptOrganizations: [],
      createdAt: '2024-01-15T10:30:00Z',
      updatedAt: '2024-01-20T14:45:00Z'
    }
  ];
  const fetchPrompts = () => {
    fetchPromptList().then(({data}) => {
      setPrompts(data.prompts);
    })
  }

  const fetchOrganizations = () => {
    fetchOrganizationList().then(({data}) => {
      setOrganizations(data.organizations);
    })
  }

  useEffect(() => {
    fetchPrompts();
    fetchOrganizations();
  }, []);

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      category: 'URGENT_CARE',
      description: '',
      temperature: 0.7,
      isActive: true,
      isSystem: false,
      version: '1.0',
      tags: [],
      isGlobal: false,
      organizationIds: []
    });
    setTagInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (showEditModal && selectedPrompt) {
      await updatePrompt({ id: selectedPrompt.id, ...formData });
    } else {
      await createPrompt(formData);
    }
  };

  const handleEdit = (prompt: Prompt) => {
    setSelectedPrompt(prompt);
    setFormData({
      title: prompt.title,
      content: prompt.content,
      category: prompt.category,
      description: prompt.description || '',
      temperature: prompt.temperature,
      isActive: prompt.isActive,
      isSystem: prompt.isSystem,
      version: prompt.version,
      tags: prompt.tags,
      isGlobal: prompt.isGlobal || false,
      organizationIds: prompt.promptOrganizations?.map(po => po.organization.id) || []
    });
    setShowEditModal(true);
  };

  const handleView = (prompt: Prompt) => {
    setSelectedPrompt(prompt);
    setShowViewModal(true);
  };

  const handleToggleStatus = async (promptId: string) => {
    await togglePromptStatus({ promptId });
  };

  const handleDeletePrompt = async (promptId: string) => {
    if (window.confirm('Are you sure you want to delete this prompt?')) {
      await deletePrompt(promptId);
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const filteredPrompts = (prompts || mockPrompts).filter((prompt: Prompt) => {
    const matchesSearch = prompt.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prompt.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prompt.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = categoryFilter === 'all' || prompt.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'active' && prompt.isActive) ||
      (statusFilter === 'inactive' && !prompt.isActive);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'MEDICAL_ANALYSIS': return <BarChart3 className="h-4 w-4" />;
      case 'CLINICAL_NOTES': return <FileText className="h-4 w-4" />;
      case 'PATIENT_COMMUNICATION': return <Zap className="h-4 w-4" />;
      default: return <Settings className="h-4 w-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'MEDICAL_ANALYSIS': return 'bg-blue-100 text-blue-800';
      case 'CLINICAL_NOTES': return 'bg-green-100 text-green-800';
      case 'PATIENT_COMMUNICATION': return 'bg-purple-100 text-purple-800';
      case 'REPORT_GENERATION': return 'bg-orange-100 text-orange-800';
      case 'DATA_EXTRACTION': return 'bg-yellow-100 text-yellow-800';
      case 'DIAGNOSTIC_SUPPORT': return 'bg-red-100 text-red-800';
      case 'RESEARCH_ANALYSIS': return 'bg-indigo-100 text-indigo-800';
      case 'ADMINISTRATIVE': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Main content with conditional opacity */}
      <div className={`transition-all duration-300 ${(showAddModal || showEditModal || showViewModal) ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Prompts Management</h1>
            <p className="text-gray-600 mt-1">Manage AI prompts and templates</p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center transition-colors"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Prompt
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
              <div className="relative flex-1 max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search prompts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="flex items-center space-x-3">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Categories</option>
                  {categories.map(category => (
                    <option key={category} value={category}>
                      {category.replace('_', ' ')}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Prompt
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Organizations
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Usage
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Version
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      </div>
                    </td>
                  </tr>
                ) : filteredPrompts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                      No prompts found matching your criteria
                    </td>
                  </tr>
                ) : (
                  filteredPrompts.map((prompt) => (
                    <tr key={prompt.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm font-medium text-gray-900 mb-1">
                            {prompt.title}
                          </div>
                          <div className="text-sm text-gray-500 line-clamp-2">
                            {prompt.description}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {prompt.tags.slice(0, 3).map((tag, index) => (
                              <span key={index} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                                <Tag className="h-3 w-3 mr-1" />
                                {tag}
                              </span>
                            ))}
                            {prompt.tags.length > 3 && (
                              <span className="text-xs text-gray-500">+{prompt.tags.length - 3}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(prompt.category)}`}>
                          {getCategoryIcon(prompt.category)}
                          <span className="ml-1">{prompt.category.replace('_', ' ')}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {prompt.isGlobal ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                              Global
                            </span>
                          ) : prompt.promptOrganizations && prompt.promptOrganizations.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {prompt.promptOrganizations.slice(0, 2).map((po, index) => (
                                <span key={index} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                  {po.organization.name}
                                </span>
                              ))}
                              {prompt.promptOrganizations.length > 2 && (
                                <span className="text-xs text-gray-500">+{prompt.promptOrganizations.length - 2}</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-500 italic">No organizations</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-900">
                          <BarChart3 className="h-4 w-4 mr-2 text-gray-400" />
                          {prompt.usageCount}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col space-y-1">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${prompt.isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                            }`}>
                            {prompt.isActive ? 'Active' : 'Inactive'}
                          </span>
                          {prompt.isSystem && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              System
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        v{prompt.version}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleEdit(prompt)}
                            className="text-purple-600 hover:text-purple-900 p-1 rounded"
                            title="Edit Prompt"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(prompt.id)}
                            disabled={isToggling}
                            className={`p-1 rounded ${prompt.isActive
                                ? 'text-red-600 hover:text-red-900'
                                : 'text-green-600 hover:text-green-900'
                              }`}
                            title={prompt.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {prompt.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                          <button
                            onClick={() => handleDeletePrompt(prompt.id)}
                            disabled={isDeleting}
                            className="text-red-600 hover:text-red-900 p-1 rounded"
                            title="Delete Prompt"
                          >
                            <Trash2 className="h-4 w-4" />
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
      </div>

      {/* Modal overlays - positioned absolutely to show over dimmed background */}
      {(showAddModal || showEditModal) && (
        <div className="fixed inset-0 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-300">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  {showEditModal ? 'Edit Prompt' : 'Add New Prompt'}
                </h3>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setShowEditModal(false);
                    resetForm();
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Title
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    required
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter prompt title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {categories.map(category => (
                      <option key={category} value={category}>
                        {category.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter prompt description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Content
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  required
                  rows={8}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter the prompt content..."
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Temperature
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="2"
                    step="0.1"
                    value={formData.temperature}
                    onChange={(e) => setFormData(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Version
                  </label>
                  <input
                    type="text"
                    value={formData.version}
                    onChange={(e) => setFormData(prev => ({ ...prev, version: e.target.value }))}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="1.0"
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={formData.isActive}
                      onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="isActive" className="ml-2 text-sm text-gray-700">
                      Active
                    </label>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isSystem"
                      checked={formData.isSystem}
                      onChange={(e) => setFormData(prev => ({ ...prev, isSystem: e.target.checked }))}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="isSystem" className="ml-2 text-sm text-gray-700">
                      System Prompt
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tags
                </label>
                <div className="flex items-center space-x-2 mb-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Add a tag"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag, index) => (
                    <span key={index} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="ml-1 text-blue-600 hover:text-blue-800"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Organization Assignment */}
              <div>
                <div className="flex items-center space-x-4 mb-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isGlobal"
                      checked={formData.isGlobal}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        isGlobal: e.target.checked,
                        organizationIds: e.target.checked ? [] : prev.organizationIds 
                      }))}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="isGlobal" className="ml-2 text-sm font-medium text-gray-700">
                      Global Prompt (Available to all organizations)
                    </label>
                  </div>
                </div>

                {!formData.isGlobal && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Assign to Organizations
                    </label>
                    <div className="max-h-48 overflow-y-auto border border-gray-300 rounded-lg">
                      {organizations.map((org) => (
                        <div key={org.id} className="flex items-center p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0">
                          <input
                            type="checkbox"
                            id={`org-${org.id}`}
                            checked={formData.organizationIds.includes(org.id)}
                            onChange={(e) => {
                              const isChecked = e.target.checked;
                              setFormData(prev => ({
                                ...prev,
                                organizationIds: isChecked
                                  ? [...prev.organizationIds, org.id]
                                  : prev.organizationIds.filter(id => id !== org.id)
                              }));
                            }}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <label htmlFor={`org-${org.id}`} className="ml-3 text-sm text-gray-900 flex-1">
                            {org.name}
                          </label>
                        </div>
                      ))}
                    </div>
                    {organizations.length === 0 && (
                      <p className="text-sm text-gray-500 italic mt-2">
                        No organizations available. Create organizations first.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setShowEditModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center"
                >
                  {(isCreating || isUpdating) ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  {showEditModal ? 'Update' : 'Create'} Prompt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showViewModal && selectedPrompt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Prompt Details</h3>
                <button
                  onClick={() => setShowViewModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">{selectedPrompt.title}</h4>
                  <p className="text-gray-600 mb-4">{selectedPrompt.description}</p>

                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Category:</span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(selectedPrompt.category)}`}>
                        {getCategoryIcon(selectedPrompt.category)}
                        <span className="ml-1">{selectedPrompt.category.replace('_', ' ')}</span>
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Version:</span>
                      <span className="font-medium">v{selectedPrompt.version}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Temperature:</span>
                      <span className="font-medium">{selectedPrompt.temperature}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Usage Count:</span>
                      <span className="font-medium">{selectedPrompt.usageCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Status:</span>
                      <div className="flex space-x-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${selectedPrompt.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                          {selectedPrompt.isActive ? 'Active' : 'Inactive'}
                        </span>
                        {selectedPrompt.isSystem && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            System
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Created:</span>
                      <span className="font-medium">{new Date(selectedPrompt.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Updated:</span>
                      <span className="font-medium">{new Date(selectedPrompt.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Tags</h5>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {selectedPrompt.tags.map((tag, index) => (
                      <span key={index} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        <Tag className="h-3 w-3 mr-1" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-sm font-medium text-gray-700">Prompt Content</h5>
                  <button
                    onClick={() => navigator.clipboard.writeText(selectedPrompt.content)}
                    className="text-blue-600 hover:text-blue-800 text-sm flex items-center"
                  >
                    <Copy className="h-4 w-4 mr-1" />
                    Copy
                  </button>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 border">
                  <pre className="whitespace-pre-wrap text-sm text-gray-800 font-mono">
                    {selectedPrompt.content}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Prompts;