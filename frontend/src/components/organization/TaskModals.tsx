import React from 'react';
import {
  Trash2,
  Loader2
} from 'lucide-react';
import { Task } from '@/lib/api/types';
import { TaskStatus } from '@/lib/api/services/taskmeta.service';
import TaskModal from './TaskModal';

type TabType = 'all-tasks' | 'general' | 'lab' | 'imaging' | 'my-tasks';

interface TaskModalsProps {
  // Task Modal props
  isModalOpen: boolean;
  selectedTask: Task | null;
  activeTab: TabType;
  currentUser: any;
  taskModalInitialTab: 'details' | 'comments' | 'activity';
  canEditTask: (task: Task) => boolean;
  canCreateTask: () => boolean;
  onModalClose: () => void;
  onModalSuccess: () => void;
  
  // Status Dropdown props
  showStatusDropdown: string | null;
  dropdownPosition: { top: number; left: number } | null;
  tasks: Task[];
  getTaskSpecificStatuses: (task: Task) => TaskStatus[];
  onStatusSelect: (task: Task, statusId: string) => void;
  
  // Delete Confirmation props
  showDeleteConfirm: string | null;
  onDeleteConfirm: (taskId: string) => void;
  onDeleteCancel: () => void;
}

const TaskModals: React.FC<TaskModalsProps> = ({
  isModalOpen,
  selectedTask,
  activeTab,
  currentUser,
  taskModalInitialTab,
  canEditTask,
  canCreateTask,
  onModalClose,
  onModalSuccess,
  showStatusDropdown,
  dropdownPosition,
  tasks,
  getTaskSpecificStatuses,
  onStatusSelect,
  showDeleteConfirm,
  onDeleteConfirm,
  onDeleteCancel
}) => {
  return (
    <>
      {/* Task Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={onModalClose}
        onSuccess={onModalSuccess}
        task={selectedTask}
        category={activeTab === 'general' ? 0 : activeTab === 'lab' ? 1 : activeTab === 'imaging' ? 2 : undefined}
        canEdit={selectedTask ? canEditTask(selectedTask) : canCreateTask()}
        isMyTask={activeTab === 'my-tasks'}
        currentUserId={currentUser?.id}
        initialTab={taskModalInitialTab}
      />

      {/* Status Dropdown */}
      {showStatusDropdown && dropdownPosition && (() => {
        const currentTask = tasks.find(t => t.id === showStatusDropdown);
        const taskSpecificStatuses = currentTask ? getTaskSpecificStatuses(currentTask) : [];
        
        return (
          <div 
            className="fixed z-50 w-48 bg-white border border-gray-200 rounded-lg shadow-lg status-dropdown"
            style={{ 
              top: dropdownPosition.top,
              left: dropdownPosition.left,
              zIndex: 1000 
            }}
          >
            <div className="p-1">
              {taskSpecificStatuses.map((status) => (
                <button
                  key={status.id}
                  onClick={() => onStatusSelect(currentTask!, status.id)}
                  className={`w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 flex items-center ${
                    status.id === currentTask?.statusId ? 'bg-blue-50' : ''
                  }`}
                >
                  <div
                    className="w-3 h-3 rounded-full mr-2"
                    style={{ backgroundColor: status.color || '#6B7280' }}
                  />
                  {status.name}
                  {status.id === currentTask?.statusId && (
                    <span className="ml-auto text-blue-600">✓</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={onDeleteCancel} />

            <div className="inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-lg">
              <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>

              <div className="mt-3 text-center">
                <h3 className="text-lg font-medium text-gray-900">Delete Task</h3>
                <div className="mt-2">
                  <p className="text-sm text-gray-500">
                    Are you sure you want to delete this task? This action cannot be undone.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex justify-center space-x-3">
                <button
                  onClick={onDeleteCancel}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => onDeleteConfirm(showDeleteConfirm)}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-lg hover:bg-red-700"
                >
                  Delete Task
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default TaskModals; 