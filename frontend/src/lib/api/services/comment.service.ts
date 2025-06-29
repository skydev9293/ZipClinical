import { apiClient } from '../client'
import {
  TaskComment,
  CreateCommentData,
  UpdateCommentData,
  PaginatedResponse
} from '../types'

interface GetCommentsQuery {
  taskId?: string;
  userId?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
}

export class CommentService {
  async getComments(query?: GetCommentsQuery): Promise<PaginatedResponse<TaskComment>> {
    const params = new URLSearchParams()
    
    if (query?.taskId) params.append('taskId', query.taskId)
    if (query?.userId) params.append('userId', query.userId)
    if (query?.search) params.append('search', query.search)
    if (query?.page) params.append('page', query.page.toString())
    if (query?.limit) params.append('limit', query.limit.toString())
    if (query?.sortBy) params.append('sortBy', query.sortBy)
    if (query?.sortOrder) params.append('sortOrder', query.sortOrder)

    const queryString = params.toString()
    const response = await apiClient.get<{
      comments: TaskComment[]
      pagination: {
        page: number
        limit: number
        total: number
        totalPages: number
        hasNext: boolean
        hasPrev: boolean
      }
    }>(`/comments${queryString ? `?${queryString}` : ''}`)
    
    return {
      items: response.data!.comments,
      total: response.data!.pagination.total,
      page: response.data!.pagination.page,
      limit: response.data!.pagination.limit,
      totalPages: response.data!.pagination.totalPages
    }
  }

  async getComment(id: string): Promise<TaskComment> {
    const response = await apiClient.get<{ comment: TaskComment }>(`/comments/${id}`)
    return response.data!.comment
  }

  async createComment(data: CreateCommentData): Promise<TaskComment> {
    const response = await apiClient.post<{ comment: TaskComment }>('/comments', data)
    return response.data!.comment
  }

  async updateComment(id: string, data: UpdateCommentData): Promise<TaskComment> {
    const response = await apiClient.put<{ comment: TaskComment }>(`/comments/${id}`, data)
    return response.data!.comment
  }

  async deleteComment(id: string): Promise<void> {
    await apiClient.delete(`/comments/${id}`)
  }

  async getCommentsByTask(taskId: string, page = 1, limit = 20): Promise<PaginatedResponse<TaskComment>> {
    const response = await apiClient.get<{
      comments: TaskComment[]
      pagination: {
        page: number
        limit: number
        total: number
        totalPages: number
        hasNext: boolean
        hasPrev: boolean
      }
    }>(`/comments/task/${taskId}?page=${page}&limit=${limit}`)
    
    return {
      items: response.data!.comments,
      total: response.data!.pagination.total,
      page: response.data!.pagination.page,
      limit: response.data!.pagination.limit,
      totalPages: response.data!.pagination.totalPages
    }
  }

  async getCommentsByUser(userId: string, page = 1, limit = 20): Promise<PaginatedResponse<TaskComment>> {
    const response = await apiClient.get<{
      comments: TaskComment[]
      pagination: {
        page: number
        limit: number
        total: number
        totalPages: number
        hasNext: boolean
        hasPrev: boolean
      }
    }>(`/comments/user/${userId}?page=${page}&limit=${limit}`)
    
    return {
      items: response.data!.comments,
      total: response.data!.pagination.total,
      page: response.data!.pagination.page,
      limit: response.data!.pagination.limit,
      totalPages: response.data!.pagination.totalPages
    }
  }
}

export const commentService = new CommentService()