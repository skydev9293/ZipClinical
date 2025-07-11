import { apiClient } from '../client'
import { ApiResponse } from '../types'

export interface Organization {
  id: string
  name: string
  description?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  users?: {
    id: string
    firstName: string
    lastName: string
    email: string
    isActive?: boolean
  }[]
  promptOrganizations?: {
    prompt: {
      id: string
      title: string
      category: string
      isActive: boolean
    }
  }[]
  _count?: {
    users: number
    promptOrganizations: number
  }
}

export interface CompanyMember {
  id: string
  email: string
  firstName: string
  lastName: string
  avatar?: string
  isActive: boolean
  isAdmin: boolean
  createdAt: string
  organizationId?: string
  seatType: 'ADVANCED' | 'LIMITED'
  organization?: {
    id: string
    name: string
  }
  role: {
    id: string
    name: string
    displayName: string
    description?: string
  }
}

export interface CompanyRole {
  id: string
  name: string
  displayName: string
  description?: string
  permissions: Record<string, boolean>
  isSystem: boolean
  _count: {
    users: number
  }
}

export interface CreateOrganizationData {
  name: string
  description?: string
  isActive?: boolean
}

export interface UpdateOrganizationData {
  id: string
  name: string
  description?: string
  weekdayStartTime?: string
  weekdayEndTime?: string
  weekendStartTime?: string
  weekendEndTime?: string
  timezone?: string
  defaultDueTimeOffset?: number
  isActive?: boolean
}

export interface UpdateMemberRoleData {
  memberId: string
  roleId: string
}

export interface AssignUsersData {
  organizationId: string
  userIds: string[]
}

export interface ToggleStatusData {
  organizationId: string
}

export interface OrganizationProfile {
  id: string
  name: string
  description?: string
  weekdayStartTime?: string
  weekdayEndTime?: string
  weekendStartTime?: string
  weekendEndTime?: string
  timezone?: string
  defaultDueTimeOffset?: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export class OrganizationService {
  async getAllOrganizations(): Promise<Organization[]> {
    const response = await apiClient.get<{ organizations: Organization[] }>('/organizations')
    return response.data!.organizations
  }

  async getOrganizationById(id: string): Promise<Organization> {
    const response = await apiClient.get<{ organization: Organization }>(`/organizations/${id}`)
    return response.data!.organization
  }

  async createOrganization(data: CreateOrganizationData): Promise<Organization> {
    const response = await apiClient.post<{ organization: Organization }>('/organizations', data)
    return response.data!.organization
  }

  async updateOrganization(data: UpdateOrganizationData): Promise<Organization> {
    const response = await apiClient.put<{ organization: Organization }>('/organizations', data)
    return response.data!.organization
  }

  async deleteOrganization(id: string): Promise<void> {
    await apiClient.delete(`/organizations/${id}`)
  }

  async toggleOrganizationStatus(data: ToggleStatusData): Promise<Organization> {
    const response = await apiClient.put<{ organization: Organization }>('/organizations/toggle-status', data)
    return response.data!.organization
  }

  async assignUsersToOrganization(data: AssignUsersData): Promise<void> {
    await apiClient.put('/organizations/assign-users', data)
  }

  // Organization owner routes for member management
  async getOrganizationMembers(): Promise<CompanyMember[]> {
    const response = await apiClient.get<{ members: CompanyMember[] }>('/organizations/my/members')
    return response.data!.members
  }

  async updateOrganizationMemberRole(memberId: string, roleId: string): Promise<CompanyMember> {
    const response = await apiClient.put<{ member: CompanyMember }>(
      '/organizations/my/members/role',
      { memberId, roleId }
    )
    return response.data!.member
  }

  async removeOrganizationMember(memberId: string): Promise<void> {
    await apiClient.delete(`/organizations/my/members/${memberId}`)
  }

  async getOrganizationRoles(): Promise<CompanyRole[]> {
    const response = await apiClient.get<{ roles: CompanyRole[] }>('/organizations/my/roles')
    return response.data!.roles
  }

  async inviteOrganizationMember(email: string, roleId: string, firstName: string, lastName: string, seatType: string): Promise<void> {
    await apiClient.post('/organizations/send-invitation', { email, roleId, firstName, lastName, seatType })
  }

  async updateOrganizationProfile(data: Omit<UpdateOrganizationData, 'id'>): Promise<OrganizationProfile> {
    const response = await apiClient.put<{ organization: OrganizationProfile }>('/organizations/my/profile', data)
    return response.data!.organization
  }

  async getCompanyMembers(): Promise<CompanyMember[]> {
    return this.getOrganizationMembers()
  }

  async getCompanyRoles(): Promise<CompanyRole[]> {
    return this.getOrganizationRoles()
  }

  async updateMemberRole(memberId: string, roleId: string): Promise<CompanyMember> {
    return this.updateOrganizationMemberRole(memberId, roleId)
  }

  async removeMember(memberId: string): Promise<void> {
    return this.removeOrganizationMember(memberId)
  }

  async getOrganizationProfile(): Promise<OrganizationProfile> {
    const response = await apiClient.get<{ organization: OrganizationProfile }>('/organizations/my/profile')
    return response.data!.organization
  }
}

export const organizationService = new OrganizationService()