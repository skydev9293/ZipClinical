import { apiClient } from '../client'
import {
  Comment,
  CreateCommentData,
  UpdateCommentData,
  GetCommentsQuery,
  GetCommentsResponse,
  PaginationParams,
} from '../types'

export class CommentService {
  async getComments(params?: GetCommentsQuery): Promise<GetCommentsResponse> {
    const response = await apiClient.get<GetCommentsResponse>('/comments', { params })
    return response.data!
  }

  async getComment(id: string): Promise<Comment> {
    const response = await apiClient.get<{ comment: Comment }>(`/comments/${id}`)
    return response.data!.comment
  }

  async createComment(data: CreateCommentData): Promise<Comment> {
    const response = await apiClient.post<{ comment: Comment }>('/comments', data)
    return response.data!.comment
  }

  async updateComment(id: string, data: UpdateCommentData): Promise<Comment> {
    const response = await apiClient.put<{ comment: Comment }>(`/comments/${id}`, data)
    return response.data!.comment
  }

  async deleteComment(id: string): Promise<void> {
    await apiClient.delete(`/comments/${id}`)
  }

  async getCommentsByTask(taskId: string, params?: PaginationParams): Promise<GetCommentsResponse> {
    const response = await apiClient.get<GetCommentsResponse>(`/comments/task/${taskId}`, { params })
    return response.data!
  }

  async getCommentsByUser(userId: string, params?: PaginationParams): Promise<GetCommentsResponse> {
    const response = await apiClient.get<GetCommentsResponse>(`/comments/user/${userId}`, { params })
    return response.data!
  }

  async refreshComments(params?: GetCommentsQuery): Promise<GetCommentsResponse> {
    try {
      const comments = await this.getComments(params)
      return comments
    } catch (error) {
      console.error('Failed to refresh comments:', error)
      throw error
    }
  }

  async refreshTaskComments(taskId: string, params?: PaginationParams): Promise<GetCommentsResponse> {
    try {
      const comments = await this.getCommentsByTask(taskId, params)
      return comments
    } catch (error) {
      console.error('Failed to refresh task comments:', error)
      throw error
    }
  }
}

export const commentService = new CommentService()