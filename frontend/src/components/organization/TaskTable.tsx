import React from 'react';
import {
  Clock,
  Edit3,
  Trash2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileSpreadsheet,
  ImageIcon,
  File,
  Paperclip,
  CheckCircle2,
  ChevronDown
} from 'lucide-react';
import { Task } from '@/lib/api/types';

type TabType = 'all-tasks' | 'general' | 'lab' | 'imaging' | 'my-tasks';

interface TaskTableProps {
  tasks: Task[];
  isLoading: boolean;
  activeTab: TabType;
  currentPage: number;
  totalPages: number;
  totalTasks: number;
  itemsPerPage: number;
  updatingStatus: string | null;
  showStatusDropdown: string | null;
  canEditTask: (task: Task) => boolean;
  canDeleteTask: (task: Task) => boolean;
  showAssignToSelfButton: (task: Task) => boolean;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onAssignToSelf: (task: Task) => void;
  onViewComments: (task: Task) => void;
  onStatusClick: (task: Task, event: React.MouseEvent) => void;
  onPageChange: (page: number) => void;
  formatDate: (dateString: string) => string;
  hexToRgba: (hex: string, opacity?: number) => string;
  getFileIcon: (url: string) => React.ReactNode;
  handleFileDownload: (url: string) => void;
}

const TaskTable: React.FC<TaskTableProps> = ({
  tasks,
  isLoading,
  activeTab,
  currentPage,
  totalPages,
  totalTasks,
  itemsPerPage,
  updatingStatus,
  canEditTask,
  canDeleteTask,
  showAssignToSelfButton,
  onEditTask,
  onDeleteTask,
  onAssignToSelf,
  onViewComments,
  onStatusClick,
  onPageChange,
  formatDate,
  hexToRgba,
  getFileIcon,
  handleFileDownload
}) => {
  const isTaskCompleted = (task: Task) => {
    return task.status?.name?.toLowerCase().includes('completed') ||
      task.status?.name?.toLowerCase().includes('done') ||
      task.status?.name?.toLowerCase().includes('finished');
  };

  const getEmptyStateMessage = () => {
    switch (activeTab) {
      case 'general':
        return 'No general tasks found';
      case 'lab':
        return 'No lab tasks found';
      case 'imaging':
        return 'No imaging tasks found';
      case 'my-tasks':
        return 'No tasks assigned to you';
      case 'all-tasks':
        return 'No tasks found';
      default:
        return 'No tasks found';
    }
  };

  const truncateText = (text: string, maxLength: number) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  };

  const createNameDisplay = (fullName: string, maxLength: number) => {
    const truncated = truncateText(fullName, maxLength);
    if (truncated !== fullName) {
      return (
        <span title={fullName} className="cursor-help">
          {truncated}
        </span>
      );
    }
    return fullName;
  };

  // Format name as "F. Lastname" according to spec
  const formatNameAsInitialLastname = (firstName?: string, lastName?: string, maxLength: number = 10) => {
    if (!firstName && !lastName) return 'System';
    
    const initial = firstName ? firstName.charAt(0).toUpperCase() + '.' : '';
    const lastNamePart = lastName || '';
    const fullFormatted = initial ? `${initial} ${lastNamePart}` : lastNamePart;
    
    const truncated = truncateText(fullFormatted, maxLength);
    if (truncated !== fullFormatted) {
      return (
        <span title={`${firstName || ''} ${lastName || ''}`.trim()} className="cursor-help">
          {truncated}
        </span>
      );
    }
    return fullFormatted;
  };

  return (
    <div>
      <div className="overflow-x-auto overflow-y-visible">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '10%'}}>
                Date
              </th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '8%'}}>
                Type
              </th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '12%'}}>
                Patient
              </th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '8%'}}>
                Author
              </th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '8%'}}>
                Assignee
              </th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '8%'}}>
                Due
              </th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '12%'}}>
                Status
              </th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '22%'}}>
                Description
              </th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '12%'}}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center">
                  <div className="flex items-center justify-center space-x-2">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                    <span className="text-gray-600">Loading tasks...</span>
                  </div>
                </td>
              </tr>
            ) : tasks.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-gray-500">
                  {getEmptyStateMessage()}
                </td>
              </tr>
            ) : (
              tasks.map((task) => {
                const isCompleted = isTaskCompleted(task);
                const patientName = task.patientName || 'N/A';
                const description = task.description || task.note || '';
                const hasFiles = task.fileUrls && task.fileUrls.length > 0;

                return (
                  <tr key={task.id} className={`hover:bg-gray-50 ${isCompleted ? 'opacity-75' : ''}`}>
                    <td className={`px-2 py-3 whitespace-nowrap text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`}>
                      <div className="flex items-center gap-1">
                        {isCompleted && <CheckCircle2 className="w-3 h-3 text-green-500" />}
                        <span className="text-xs">{formatDate(task.createdAt)}</span>
                      </div>
                    </td>
                    <td className="px-2 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium ${isCompleted ? 'line-through' : ''}`}
                        style={{
                          backgroundColor: task.taskType?.color ? hexToRgba(task.taskType.color, 0.15) : hexToRgba('#6B7280', 0.15),
                          color: task.taskType?.color || '#6B7280'
                        }}
                        title={task.taskType?.name || 'Unknown'}
                      >
                        {truncateText(task.taskType?.name || 'Unknown', 12)}
                      </span>
                    </td>
                    <td className="px-2 py-3 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className={`text-sm font-medium text-gray-900 flex items-center gap-1 ${isCompleted ? 'line-through' : ''}`}>
                          {createNameDisplay(patientName, 16)}
                          {task.patientDob && (
                            <span
                              className="cursor-help"
                              title={`Birthday: ${formatDate(task.patientDob)}`}
                            >
                              <img src="/birth.png" alt="DOB" className="w-3 h-3 object-contain" />
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className={`px-2 py-3 whitespace-nowrap text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`}>
                      {formatNameAsInitialLastname(task.assignedBy?.firstName, task.assignedBy?.lastName, 10)}
                    </td>
                    <td className={`px-2 py-3 whitespace-nowrap text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`}>
                      {task.assignedTo ? 
                        formatNameAsInitialLastname(task.assignedTo.firstName, task.assignedTo.lastName, 10) : 
                        'Unassigned'
                      }
                    </td>
                    <td className={`px-2 py-3 whitespace-nowrap text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`}>
                      <div className="flex items-center text-xs">
                        <Clock className="h-3 w-3 text-gray-400 mr-1" />
                        {task.dueDate ? formatDate(task.dueDate) : 'Not assigned'}
                      </div>
                    </td>
                    <td className="px-2 py-3 whitespace-nowrap relative status-dropdown-container" style={{ overflow: 'visible' }}>
                      <button
                        onClick={(e) => onStatusClick(task, e)}
                        disabled={updatingStatus === task.id}
                        className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium cursor-pointer hover:opacity-80 transition-opacity disabled:opacity-50"
                        style={{
                          backgroundColor: task.status?.color ? hexToRgba(task.status.color, 0.15) : hexToRgba('#6B7280', 0.15),
                          color: task.status?.color || '#6B7280'
                        }}
                        title={task.status?.name || 'Unknown'}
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
                    <td className={`px-2 py-3 text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`} style={{maxWidth: '320px'}}>
                      {description ? (
                        <div 
                          className="truncate cursor-help" 
                          title={description}
                          style={{maxWidth: '300px'}}
                        >
                          {truncateText(description, 40)}
                        </div>
                      ) : (
                        <span className="text-gray-400 italic text-xs">No description</span>
                      )}
                    </td>
                    <td className="px-2 py-3 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2 justify-start">
                        {/* Edit Action */}
                        {canEditTask(task) && (
                          <button
                            onClick={() => onEditTask(task)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Edit Task"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}

                        {/* Delete Action */}
                        {canDeleteTask(task) && (
                          <button
                            onClick={() => onDeleteTask(task.id)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete Task"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}

                        {/* PDF/File Icons if attached */}
                        {hasFiles && (
                          <div className="flex items-center space-x-1">
                            {task.fileUrls!.slice(0, 3).map((url, index) => (
                              <button
                                key={index}
                                onClick={() => handleFileDownload(url)}
                                className="hover:scale-110 transition-transform"
                                title={`Download ${url.split('/').pop()}`}
                              >
                                {getFileIcon(url)}
                              </button>
                            ))}
                            {task.fileUrls!.length > 3 && (
                              <span className="text-xs text-gray-500" title={`${task.fileUrls!.length - 3} more files`}>
                                +{task.fileUrls!.length - 3}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Comments/Notes indicator */}
                        {(task.description || task.note || (task._count && task._count.comments > 0)) && (
                          <button
                            onClick={() => onViewComments(task)}
                            className="text-blue-600 hover:text-blue-900"
                            title="View Comments/Notes"
                          >
                            <img src="/note.png" alt="Notes" className="w-4 h-4 object-contain" />
                          </button>
                        )}

                        {/* Assign to Self Action - Only show if needed */}
                        {showAssignToSelfButton(task) && (
                          <button
                            onClick={() => onAssignToSelf(task)}
                            className="text-green-600 hover:text-green-900 text-xs px-1 py-0.5 border border-green-300 rounded hover:bg-green-50"
                            title="Assign to me"
                          >
                            Assign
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
              onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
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
                    onClick={() => onPageChange(page)}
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
              onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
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
  );
};

export default TaskTable; 