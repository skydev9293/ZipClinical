'use client';

import React, { useState, useEffect } from 'react';
import {
  Clock,
  User,
  FileText,
  UserCheck,
  UserX,
  RefreshCw,
  MessageCircle,
  Trash,
  Plus,
  Loader2
} from 'lucide-react';
import { ActivityLog, PaginatedResponse } from '@/lib/api/types';
import { taskService } from '@/lib/api/services/task.service';

interface TaskActivityLogsProps {
  taskId: string;
  onNotification: (notification: {
    type: 'success' | 'error' | 'warning';
    title: string;
    message: string;
  }) => void;
}

const TaskActivityLogs: React.FC<TaskActivityLogsProps> = ({
  taskId,
  onNotification
}) => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });


  useEffect(() => {
    if (taskId) {
      loadActivityLogs();
    }
  }, [taskId]);

  const loadActivityLogs = async (page = 1) => {
    setLoading(true);
    try {
      const response: PaginatedResponse<ActivityLog> = await taskService.getTaskActivityLogs(taskId, page, 20);
      setLogs(response.items);
      setPagination({
        page: response.page,
        limit: response.limit,
        total: response.total,
        totalPages: response.totalPages
      });
    } catch (error) {
      console.error('Error loading activity logs:', error);
      onNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load activity logs. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };



  const getActionIcon = (action: ActivityLog['action']) => {
    switch (action) {
      case 'CREATE':
        return <Plus className="w-4 h-4 text-green-600" />;
      case 'UPDATE':
        return <FileText className="w-4 h-4 text-blue-600" />;
      case 'DELETE':
        return <Trash className="w-4 h-4 text-red-600" />;
      case 'ASSIGN':
        return <UserCheck className="w-4 h-4 text-purple-600" />;
      case 'UNASSIGN':
        return <UserX className="w-4 h-4 text-orange-600" />;
      case 'STATUS_CHANGE':
        return <RefreshCw className="w-4 h-4 text-yellow-600" />;
      case 'COMMENT_ADD':
        return <MessageCircle className="w-4 h-4 text-indigo-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getActionColor = (action: ActivityLog['action']) => {
    switch (action) {
      case 'CREATE':
        return 'text-green-600 bg-green-50';
      case 'UPDATE':
        return 'text-blue-600 bg-blue-50';
      case 'DELETE':
        return 'text-red-600 bg-red-50';
      case 'ASSIGN':
        return 'text-purple-600 bg-purple-50';
      case 'UNASSIGN':
        return 'text-orange-600 bg-orange-50';
      case 'STATUS_CHANGE':
        return 'text-yellow-600 bg-yellow-50';
      case 'COMMENT_ADD':
        return 'text-indigo-600 bg-indigo-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };



  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      loadActivityLogs(newPage);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading activity logs...</span>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="text-center py-12">
        <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Activity Yet</h3>
        <p className="text-gray-500">
          Activity logs will appear here as changes are made to the task.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">Activity Timeline</h3>
        <span className="text-sm text-gray-500">
          {pagination.total} total activities
        </span>
      </div>

      <div className="space-y-3">
        {logs.map((log) => (
          <div key={log.id} className="border border-gray-200 rounded-lg p-4 bg-white">
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-full ${getActionColor(log.action)}`}>
                {getActionIcon(log.action)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-gray-400" />
                  <span className="text-sm font-medium text-gray-900">
                    {log.user.firstName} {log.user.lastName}
                  </span>
                  <span className="text-xs text-gray-500">
                    {formatDate(log.createdAt)}
                  </span>
                </div>

                <p className="text-sm text-gray-700 mt-1">
                  {log.description}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 pt-4">
          <div className="text-sm text-gray-700">
            Showing page {pagination.page} of {pagination.totalPages}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={pagination.page === 1}
              className="px-3 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={pagination.page === pagination.totalPages}
              className="px-3 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskActivityLogs; 