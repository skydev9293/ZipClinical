import { apiClient } from '../client'
import {
  Task,
  CreateTaskData,
  UpdateTaskData,
  TaskComment,
  CreateCommentData,
  TaskStats,
  GetTasksQuery,
  PaginatedResponse
} from '../types'

export class TaskService {
  async getTasks(query?: GetTasksQuery): Promise<PaginatedResponse<Task>> {
    const params = new URLSearchParams()
    
    if (query?.status) params.append('status', query.status)
    if (query?.type) params.append('type', query.type)
    if (query?.assignedTo) params.append('assignedTo', query.assignedTo)
    if (query?.assignedBy) params.append('assignedBy', query.assignedBy)
    if (query?.search) params.append('search', query.search)
    if (query?.page) params.append('page', query.page.toString())
    if (query?.limit) params.append('limit', query.limit.toString())
    if (query?.sortBy) params.append('sortBy', query.sortBy)
    if (query?.sortOrder) params.append('sortOrder', query.sortOrder)
    if (query?.isLab !== undefined) params.append('isLab', query.isLab.toString())

    const queryString = params.toString()
    const response = await apiClient.get<{
      tasks: Task[]
      pagination: {
        page: number
        limit: number
        total: number
        totalPages: number
        hasNext: boolean
        hasPrev: boolean
      }
    }>(`/tasks${queryString ? `?${queryString}` : ''}`)
    
    return {
      items: response.data!.tasks,
      total: response.data!.pagination.total,
      page: response.data!.pagination.page,
      limit: response.data!.pagination.limit,
      totalPages: response.data!.pagination.totalPages
    }
  }

  async getTask(id: string): Promise<Task> {
    const response = await apiClient.get<{ task: Task }>(`/tasks/${id}`)
    return response.data!.task
  }

  async createTask(data: CreateTaskData): Promise<Task> {
    const response = await apiClient.post<{ task: Task }>('/tasks', data)
    return response.data!.task
  }

  async updateTask(id: string, data: UpdateTaskData): Promise<Task> {
    const response = await apiClient.put<{ task: Task }>(`/tasks/${id}`, data)
    return response.data!.task
  }

  async deleteTask(id: string): Promise<void> {
    await apiClient.delete(`/tasks/${id}`)
  }

  async getMyTasks(query?: Omit<GetTasksQuery, 'assignedTo' | 'assignedBy'>): Promise<PaginatedResponse<Task>> {
    const params = new URLSearchParams()
    
    if (query?.status) params.append('status', query.status)
    if (query?.type) params.append('type', query.type)
    if (query?.page) params.append('page', query.page.toString())
    if (query?.limit) params.append('limit', query.limit.toString())
    if (query?.sortBy) params.append('sortBy', query.sortBy)
    if (query?.sortOrder) params.append('sortOrder', query.sortOrder)

    const queryString = params.toString()
    const response = await apiClient.get<{
      tasks: Task[]
      pagination: {
        page: number
        limit: number
        total: number
        totalPages: number
        hasNext: boolean
        hasPrev: boolean
      }
    }>(`/tasks/my-tasks${queryString ? `?${queryString}` : ''}`)
    
    return {
      items: response.data!.tasks,
      total: response.data!.pagination.total,
      page: response.data!.pagination.page,
      limit: response.data!.pagination.limit,
      totalPages: response.data!.pagination.totalPages
    }
  }

  async addComment(taskId: string, data: CreateCommentData): Promise<TaskComment> {
    const response = await apiClient.post<{ comment: TaskComment }>(`/tasks/${taskId}/comments`, data)
    return response.data!.comment
  }

  async getTaskComments(taskId: string, page = 1, limit = 20): Promise<PaginatedResponse<TaskComment>> {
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
    }>(`/tasks/${taskId}/comments?page=${page}&limit=${limit}`)
    
    return {
      items: response.data!.comments,
      total: response.data!.pagination.total,
      page: response.data!.pagination.page,
      limit: response.data!.pagination.limit,
      totalPages: response.data!.pagination.totalPages
    }
  }

  async getTaskStats(timeframe = 30): Promise<TaskStats> {
    const response = await apiClient.get<{ stats: TaskStats }>(`/tasks/stats?timeframe=${timeframe}`)
    return response.data!.stats
  }
}

export const taskService = new TaskService()