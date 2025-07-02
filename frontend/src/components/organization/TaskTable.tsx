import React from 'react';
import {
  Clock,
  Edit3,
  Trash2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ChevronDown
} from 'lucide-react';
import { Task } from '@/lib/api/types';
import Tooltip from '../Tooltip';
import { formatDueDateForDisplay, shouldHideCompletedTask, getTaskStatusColor } from '@/utils/dateTimeUtils';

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
  isPersonalAccount: boolean;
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
  handleFileDownload,
  isPersonalAccount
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
        <Tooltip content={fullName}>
          <span>
            {truncated}
          </span>
        </Tooltip>
      );
    }
    return fullName;
  };

  const formatDueDate = (dateString?: string | null) => {
    return formatDueDateForDisplay(dateString);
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
        <Tooltip content={`${firstName || ''} ${lastName || ''}`.trim()}>
          <span>
            {truncated}
          </span>
        </Tooltip>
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
              {!isPersonalAccount && (<><th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '8%'}}>
                Author
              </th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '8%'}}>
                Assignee
              </th></>)}
              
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
                      <Tooltip content={task.taskType?.name || 'Unknown'}>
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium ${isCompleted ? 'line-through' : ''}`}
                          style={{
                            backgroundColor: task.taskType?.color ? hexToRgba(task.taskType.color, 0.15) : hexToRgba('#6B7280', 0.15),
                            color: task.taskType?.color || '#6B7280'
                          }}
                        >
                          {truncateText(task.taskType?.name || 'Unknown', 12)}
                        </span>
                      </Tooltip>
                    </td>
                    <td className="px-2 py-3 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className={`text-sm font-medium text-gray-900 flex items-center gap-1 ${isCompleted ? 'line-through' : ''}`}>
                          {createNameDisplay(patientName, 16)}
                          {task.patientDob && (
                            <Tooltip content={`Birthday: ${formatDate(task.patientDob)}`}>
                              <span>
                                <img src="/birth.png" alt="DOB" className="w-3 h-3 object-contain" />
                              </span>
                            </Tooltip>
                          )}
                        </div>
                      </div>
                    </td>
                    {!isPersonalAccount && (
                      <>
                    <td className={`px-2 py-3 whitespace-nowrap text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`}>
                      {formatNameAsInitialLastname(task.assignedBy?.firstName, task.assignedBy?.lastName, 10)}
                    </td>
                    <td className={`px-2 py-3 whitespace-nowrap text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`}>
                      {task.assignedTo ? 
                        formatNameAsInitialLastname(task.assignedTo.firstName, task.assignedTo.lastName, 10) : 
                        'Unassigned'
                      }
                    </td>
                    </>
                    )}
                    <td className={`px-2 py-3 whitespace-nowrap text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`}>
                      <div className="flex items-center text-xs">
                        <Clock className="h-3 w-3 text-gray-400 mr-1" />
                        {(() => {
                          const dueDateInfo = formatDueDate(task.dueDate);
                          const colorClass = isCompleted 
                            ? 'text-green-600' // Green for completed
                            : dueDateInfo.color === 'danger' 
                              ? 'text-red-600' // Red for overdue
                              : dueDateInfo.color === 'warning'
                                ? 'text-yellow-600' // Yellow for within 4 hours
                                : 'text-gray-900'; // Default color
                          
                          return dueDateInfo.tooltip ? (
                            <Tooltip content={dueDateInfo.tooltip}>
                              <span className={colorClass}>{dueDateInfo.display}</span>
                            </Tooltip>
                          ) : (
                            <span className={colorClass}>{dueDateInfo.display}</span>
                          );
                        })()}
                      </div>
                    </td>
                    <td className="px-2 py-3 whitespace-nowrap relative status-dropdown-container" style={{ overflow: 'visible' }}>
                      <Tooltip content={task.status?.name || 'Unknown'}>
                        <button
                          onClick={(e) => onStatusClick(task, e)}
                          disabled={updatingStatus === task.id}
                          className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium cursor-pointer hover:opacity-80 transition-opacity disabled:opacity-50"
                          style={{
                            backgroundColor: task.status?.color ? hexToRgba(task.status.color, 0.15) : hexToRgba('#6B7280', 0.15),
                            color: task.status?.color || '#6B7280'
                          }}
                        >
                          {updatingStatus === task.id ? (
                            <Loader2 className="w-3 h-3 animate-spin mr-1" />
                          ) : null}
                          {task.status?.name || 'Unknown'}
                          {updatingStatus !== task.id && (
                            <ChevronDown className="w-3 h-3 ml-1" />
                          )}
                        </button>
                      </Tooltip>
                    </td>
                    <td className={`px-2 py-3 text-sm text-gray-900 ${isCompleted ? 'line-through' : ''}`} style={{maxWidth: '320px'}}>
                      {description ? (
                        <Tooltip content={description}>
                          <div 
                            className="truncate" 
                            style={{maxWidth: '300px'}}
                          >
                            {truncateText(description, 40)}
                          </div>
                        </Tooltip>
                      ) : (
                        <span className="text-gray-400 italic text-xs">No description</span>
                      )}
                    </td>
                    <td className="px-2 py-3 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2 justify-start">
                        {/* Edit Action */}
                        {canEditTask(task) && (
                          <Tooltip content="Edit Task">
                            <button
                              onClick={() => onEditTask(task)}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          </Tooltip>
                        )}

                        {canDeleteTask(task) && (
                          <Tooltip content="Delete Task">
                            <button
                              onClick={() => onDeleteTask(task.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </Tooltip>
                        )}

                        {hasFiles && (
                          <div className="flex items-center space-x-1">
                            {task.fileUrls!.slice(0, 3).map((url, index) => (
                              <Tooltip key={index} content={`Download ${url.split('/').pop()}`}>
                                <button
                                  onClick={() => handleFileDownload(url)}
                                  className="hover:scale-110 transition-transform"
                                >
                                  {getFileIcon(url)}
                                </button>
                              </Tooltip>
                            ))}
                            {task.fileUrls!.length > 3 && (
                              <Tooltip content={`${task.fileUrls!.length - 3} more files`}>
                                <span className="text-xs text-gray-500">
                                  +{task.fileUrls!.length - 3}
                                </span>
                              </Tooltip>
                            )}
                          </div>
                        )}

                        {(task.description || task.note || (task._count && task._count.comments > 0)) && (
                          <Tooltip content="View Comments/Notes">
                            <button
                              onClick={() => onViewComments(task)}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              <img src="/note.png" alt="Notes" className="w-4 h-4 object-contain" />
                            </button>
                          </Tooltip>
                        )}

                        {/* Assign to Self Action - Only show if needed */}
                        {showAssignToSelfButton(task) && (
                          <Tooltip content="Assign to me">
                            <button
                              onClick={() => onAssignToSelf(task)}
                              className="text-green-600 hover:text-green-900 text-xs px-1 py-0.5 border border-green-300 rounded hover:bg-green-50"
                            >
                              Assign
                            </button>
                          </Tooltip>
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