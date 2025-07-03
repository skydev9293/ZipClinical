import React, { useState } from 'react';
import {
  Edit3,
  Trash2,
  User,
  Paperclip,
  Loader2
} from 'lucide-react';
import { TaskComment as TaskCommentType } from '@/lib/api/types';

interface TaskCommentProps {
  comment: TaskCommentType;
  currentUserId?: string;
  onEdit: (commentId: string, newText: string) => Promise<void>;
  onDelete: (commentId: string) => Promise<void>;
  isUpdating?: boolean;
}

const TaskComment: React.FC<TaskCommentProps> = ({
  comment,
  currentUserId,
  onEdit,
  onDelete,
  isUpdating = false
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.description);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOwner = currentUserId === comment.createdBy?.id;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleEdit = async () => {
    if (!editText.trim() || editText === comment.description) {
      setIsEditing(false);
      setEditText(comment.description);
      return;
    }

    setIsSubmitting(true);
    try {
      await onEdit(comment.id, editText.trim());
      setIsEditing(false);
    } catch (error) {
      setEditText(comment.description);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditText(comment.description);
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this comment?')) {
      await onDelete(comment.id);
    }
  };

  const handleFileDownload = () => {
    if (comment.fileUrl) {
      try {
        window.open(comment.fileUrl, '_blank');
      } catch (error) {
        console.error('Error opening file:', error);
        // Fallback: try to navigate to the file directly
        window.location.href = comment.fileUrl;
      }
    }
  };

  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-4 transition-opacity ${
      isUpdating ? 'opacity-50' : 'opacity-100'
    }`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
            {comment.createdBy?.avatar ? (
              <img 
                src={comment.createdBy.avatar} 
                alt={`${comment.createdBy.firstName} ${comment.createdBy.lastName}`}
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <User className="w-4 h-4 text-gray-600" />
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">
              {comment.createdBy 
                ? `${comment.createdBy.firstName} ${comment.createdBy.lastName}`
                : 'Unknown User'
              }
            </p>
            <p className="text-xs text-gray-500">
              {formatDate(comment.createdAt)}
              {comment.updatedAt !== comment.createdAt && (
                <span className="ml-1 text-gray-400">(edited)</span>
              )}
            </p>
          </div>
        </div>
        
        {isOwner && !isEditing && (
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setIsEditing(true)}
              className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
              title="Edit comment"
              disabled={isUpdating}
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              onClick={handleDelete}
              className="p-1 text-gray-400 hover:text-red-600 transition-colors"
              title="Delete comment"
              disabled={isUpdating}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="mt-3">
        {isEditing ? (
          <div className="space-y-3">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              placeholder="Edit your comment..."
              disabled={isSubmitting}
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={handleCancel}
                className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 transition-colors"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                onClick={handleEdit}
                disabled={isSubmitting || !editText.trim()}
                className="px-3 py-1.5 text-sm text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
              >
                {isSubmitting && <Loader2 className="w-3 h-3 animate-spin" />}
                Save
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
              {comment.description}
            </p>

            {comment.fileUrl && (
              <div className="mt-3">
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Paperclip className="w-4 h-4 text-gray-500" />
                      <span className="text-sm text-gray-700 font-medium">
                        {comment.fileUrl.split('/').pop() || 'Attachment'}
                      </span>
                    </div>
                    <button
                      onClick={handleFileDownload}
                      className="text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors"
                    >
                      Download
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default TaskComment;