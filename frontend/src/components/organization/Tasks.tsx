'use client';

import React from 'react';
import { CheckSquare } from 'lucide-react';

interface TasksProps {
  onBack?: () => void;
}

const Tasks: React.FC<TasksProps> = ({ onBack }) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Task Management</h1>
        <p className="text-gray-600 mt-1">Manage and organize your organization's tasks</p>
      </div>

      {/* Tasks Content */}
      <div className="bg-white rounded-lg shadow-sm p-8">
        <div className="text-center">
          <CheckSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Task Management</h3>
          <p className="text-gray-500">
            Task management features will be available soon.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Tasks;