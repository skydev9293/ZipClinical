import { apiClient } from '../client'

export interface TaskStatus {
  id: string
  name: string
  color: string
  isActive: boolean
  isFinal: boolean
  createdAt: string
  updatedAt: string
  category: number // 0: General, 1: Lab, 2: Imaging
}

export interface TaskType {
  id: string
  name: string
  color: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  category: number // 0: General, 1: Lab, 2: Imaging
}

export interface TaskTag {
  id: string
  name: string
  color: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export class TaskMetaService {
  async getTaskStatuses(): Promise<TaskStatus[]> {
    const response = await apiClient.get<{ statuses: TaskStatus[] }>('/task-meta/statuses')
    return response.data!.statuses
  }

  async getTaskTypes(): Promise<TaskType[]> {
    const response = await apiClient.get<{ types: TaskType[] }>('/task-meta/types')
    return response.data!.types
  }

  async getTaskTags(): Promise<TaskTag[]> {
    const response = await apiClient.get<{ templates: TaskTag[] }>('/task-meta/templates')
    return response.data!.templates
  }

  async getAllTaskMetadata(): Promise<{
    statuses: TaskStatus[]
    types: TaskType[]
    tags: TaskTag[]
  }> {
    const [statuses, types, tags] = await Promise.all([
      this.getActiveTaskStatuses(),
      this.getActiveTaskTypes(),
      this.getActiveTaskTags()
    ])

    return { statuses, types, tags }
  }

  async getActiveTaskStatuses(): Promise<TaskStatus[]> {
    const statuses = await this.getTaskStatuses()
    return statuses.filter(status => status.isActive)
  }

  async getActiveTaskTypes(): Promise<TaskType[]> {
    const types = await this.getTaskTypes()
    return types.filter(type => type.isActive)
  }

  async getActiveTaskTags(): Promise<TaskTag[]> {
    const tags = await this.getTaskTags()
    return tags.filter(tag => tag.isActive)
  }
}

export const taskMetaService = new TaskMetaService()