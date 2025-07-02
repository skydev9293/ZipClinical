import React, { useState, useEffect } from 'react';
import {
  Send,
  MessageCircle,
  Loader2,
  Paperclip
} from 'lucide-react';
import { TaskComment as TaskCommentType } from '@/lib/api/types';
import { commentService } from '@/lib/api/services/comment.service';
import { fileService } from '@/lib/api/services/file.service';
import TaskComment from './TaskComment';
import CompactFileUpload from './CommentFileUpload';

interface TaskCommentsProps {
  taskId: string;
  onNotification: (notification: {
    type: 'success' | 'error' | 'warning';
    title: string;
    message: string;
  }) => void;
}

const TaskComments: React.FC<TaskCommentsProps> = ({
  taskId,
  onNotification
}) => {
  const [comments, setComments] = useState<TaskCommentType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [commentFiles, setCommentFiles] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updatingCommentId, setUpdatingCommentId] = useState<string | null>(null);

  const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
  const currentUser = user ? JSON.parse(user) : null;

  useEffect(() => {
    loadComments();
  }, [taskId]);

  const loadComments = async () => {
    setIsLoading(true);
    try {
      const response = await commentService.getCommentsByTask(taskId);
      setComments(response.items);
    } catch (error) {
      console.error('Error loading comments:', error);
      onNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load comments.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim() && commentFiles.length === 0) return;

    setIsSubmitting(true);
    try {
      const commentData = {
        description: newComment.trim() || 'File attachment',
        taskId: taskId,
        fileUrl: commentFiles.length > 0 ? commentFiles[0] : undefined
      };

      const newCommentObj = await commentService.createComment(commentData);
      setComments(prev => [newCommentObj, ...prev]);
      setNewComment('');
      setCommentFiles([]);
      
      onNotification({
        type: 'success',
        title: 'Comment Added',
        message: 'Your comment has been added successfully.'
      });
    } catch (error) {
      console.error('Error adding comment:', error);
      onNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to add comment. Please try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditComment = async (commentId: string, newText: string) => {
    setUpdatingCommentId(commentId);
    try {
      const updatedComment = await commentService.updateComment(commentId, {
        description: newText
      });

      setComments(prev => 
        prev.map(comment => 
          comment.id === commentId ? updatedComment : comment
        )
      );

      onNotification({
        type: 'success',
        title: 'Comment Updated',
        message: 'Comment has been updated successfully.'
      });
    } catch (error) {
      console.error('Error updating comment:', error);
      onNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to update comment. Please try again.'
      });
      throw error;
    } finally {
      setUpdatingCommentId(null);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    setUpdatingCommentId(commentId);
    try {
      await commentService.deleteComment(commentId);
      setComments(prev => prev.filter(comment => comment.id !== commentId));

      onNotification({
        type: 'success',
        title: 'Comment Deleted',
        message: 'Comment has been deleted successfully.'
      });
    } catch (error) {
      console.error('Error deleting comment:', error);
      onNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to delete comment. Please try again.'
      });
    } finally {
      setUpdatingCommentId(null);
    }
  };

  const handleCommentFileUpload = async (files: File[]): Promise<{ fileUrls: string[] }> => {
    const response = await fileService.uploadFiles(files);
    return response;
  };

  const handleFileDelete = async (fileUrl: string): Promise<void> => {
    await fileService.deleteFile(fileUrl);
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
        <h4 className="text-sm font-medium text-gray-900 mb-3">Add Comment</h4>
        <div className="space-y-3">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            placeholder="Write your comment here..."
            disabled={isSubmitting}
          />
          
          <div className="flex items-center justify-between">
            <CompactFileUpload
              currentFiles={commentFiles}
              onFilesChange={setCommentFiles}
              uploadFunction={handleCommentFileUpload}
              deleteFunction={handleFileDelete}
              onNotification={onNotification}
              maxFiles={1}
              maxSize={10 * 1024 * 1024}
              disabled={isSubmitting}
            />

            <button
              onClick={handleSubmitComment}
              disabled={(!newComment.trim() && commentFiles.length === 0) || isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Add Comment
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-gray-900 flex items-center gap-2">
            <MessageCircle className="w-4 h-4" />
            Comments & Attachments ({comments.length})
          </h4>
          
          {/* Show total attachments count */}
          {comments.filter(comment => comment.fileUrl).length > 0 && (
            <div className="text-xs text-gray-500 flex items-center gap-1">
              <Paperclip className="w-3 h-3" />
              {comments.filter(comment => comment.fileUrl).length} attachment(s)
            </div>
          )}
        </div>
        
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span className="ml-2 text-gray-600">Loading comments...</span>
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border border-gray-200">
            <MessageCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">No comments or attachments yet.</p>
            <p className="text-xs text-gray-400 mt-1">All task descriptions and file attachments will appear here with timestamps.</p>
          </div>
        ) : (
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {comments.map((comment) => (
              <TaskComment
                key={comment.id}
                comment={comment}
                currentUserId={currentUser?.id}
                onEdit={handleEditComment}
                onDelete={handleDeleteComment}
                isUpdating={updatingCommentId === comment.id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskComments;