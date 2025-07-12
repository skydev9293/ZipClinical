import { apiClient } from '../client'
import {
  Task,
  CreateTaskData,
  UpdateTaskData,
  TaskStats,
  GetTasksQuery,
  PaginatedResponse,
  ActivityLog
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
    if (query?.category !== undefined) params.append('category', query.category.toString())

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

  async getTaskStats(timeframe = 30): Promise<TaskStats> {
    const response = await apiClient.get<{ stats: TaskStats }>(`/tasks/stats?timeframe=${timeframe}`)
    return response.data!.stats
  }

  async getTaskActivityLogs(taskId: string, page = 1, limit = 20): Promise<PaginatedResponse<ActivityLog>> {
    const response = await apiClient.get<{
      logs: ActivityLog[]
      pagination: {
        page: number
        limit: number
        total: number
        totalPages: number
        hasNext: boolean
        hasPrev: boolean
      }
    }>(`/tasks/${taskId}/activity-logs?page=${page}&limit=${limit}`)
    
    return {
      items: response.data!.logs,
      total: response.data!.pagination.total,
      page: response.data!.pagination.page,
      limit: response.data!.pagination.limit,
      totalPages: response.data!.pagination.totalPages
    }
  }

  // Admin Audit Dashboard Methods
  async getAdminAuditStats(params?: {
    userId?: string;
    dateFrom?: string;
    dateTo?: string;
    taskTypeId?: string;
    days?: string;
  }): Promise<import('../types').AuditStatsResponse> {
    const queryParams = new URLSearchParams();
    if (params?.userId) queryParams.append('userId', params.userId);
    if (params?.dateFrom) queryParams.append('dateFrom', params.dateFrom);
    if (params?.dateTo) queryParams.append('dateTo', params.dateTo);
    if (params?.taskTypeId) queryParams.append('taskTypeId', params.taskTypeId);
    if (params?.days) queryParams.append('days', params.days);

    const response = await apiClient.get<import('../types').AuditStatsResponse>(`/tasks/admin/audit/stats?${queryParams}`);
    return response.data!;
  }

  async getTopPerformers(days?: string): Promise<import('../types').TopPerformersResponse> {
    const queryParams = new URLSearchParams();
    if (days) queryParams.append('days', days);

    const response = await apiClient.get<import('../types').TopPerformersResponse>(`/tasks/admin/audit/top-performers?${queryParams}`);
    return response.data!;
  }

  async getMostTaskCreators(days?: string): Promise<import('../types').TaskCreatorsResponse> {
    const queryParams = new URLSearchParams();
    if (days) queryParams.append('days', days);

    const response = await apiClient.get<import('../types').TaskCreatorsResponse>(`/tasks/admin/audit/most-creators?${queryParams}`);
    return response.data!;
  }

  async getUsersWithNoCompletions(days?: string): Promise<import('../types').NoCompletionsResponse> {
    const queryParams = new URLSearchParams();
    if (days) queryParams.append('days', days);

    const response = await apiClient.get<import('../types').NoCompletionsResponse>(`/tasks/admin/audit/no-completions?${queryParams}`);
    return response.data!;
  }

  async getCompletionLeaderboard(days?: string): Promise<import('../types').LeaderboardResponse> {
    const queryParams = new URLSearchParams();
    if (days) queryParams.append('days', days);

    const response = await apiClient.get<import('../types').LeaderboardResponse>(`/tasks/admin/audit/leaderboard?${queryParams}`);
    return response.data!;
  }

  async getAuditSummary(days?: string): Promise<import('../types').AuditSummaryResponse> {
    const queryParams = new URLSearchParams();
    if (days) queryParams.append('days', days);

    const response = await apiClient.get<import('../types').AuditSummaryResponse>(`/tasks/admin/audit/summary?${queryParams}`);
    return response.data!;
  }
}

export const taskService = new TaskService()