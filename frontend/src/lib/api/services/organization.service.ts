import { apiClient } from '../client'
import { ApiResponse } from '../types'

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

export interface UpdateMemberRoleData {
  memberId: string
  roleId: string
}

export interface UpdateOrganizationData {
  name?: string
  description?: string
}

export interface OrganizationProfile {
  id: string
  name: string
  description?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export class OrganizationService {
  // Company member management
  async getCompanyMembers(): Promise<CompanyMember[]> {
    const response = await apiClient.get<{ members: CompanyMember[] }>('/company/members')
    return response.data!.members
  }

  async getCompanyRoles(): Promise<CompanyRole[]> {
    const response = await apiClient.get<{ roles: CompanyRole[] }>('/company/roles')
    return response.data!.roles
  }

  async updateMemberRole(memberId: string, roleId: string): Promise<CompanyMember> {
    const response = await apiClient.put<{ member: CompanyMember }>(
      `/company/members/${memberId}/role`,
      { memberId, roleId }
    )
    return response.data!.member
  }

  async removeMember(memberId: string): Promise<void> {
    await apiClient.delete(`/company/members/${memberId}`)
  }

  // Organization profile management
  async getOrganizationProfile(): Promise<OrganizationProfile> {
    const response = await apiClient.get<{ organization: OrganizationProfile }>('/organizations/my/profile')
    return response.data!.organization
  }

  async updateOrganizationProfile(data: UpdateOrganizationData): Promise<OrganizationProfile> {
    const response = await apiClient.put<{ organization: OrganizationProfile }>('/organizations/my/profile', data)
    return response.data!.organization
  }

  // Organization member management (if needed for organization-specific operations)
  async getOrganizationMembers(): Promise<CompanyMember[]> {
    const response = await apiClient.get<{ members: CompanyMember[] }>('/organizations/my/members')
    return response.data!.members
  }

  async getOrganizationRoles(): Promise<CompanyRole[]> {
    const response = await apiClient.get<{ roles: CompanyRole[] }>('/organizations/my/roles')
    return response.data!.roles
  }

  async updateOrganizationMemberRole(memberId: string, roleId: string): Promise<CompanyMember> {
    const response = await apiClient.put<{ member: CompanyMember }>(
      `/organizations/my/members/${memberId}/role`,
      { memberId, roleId }
    )
    return response.data!.member
  }

  async removeOrganizationMember(memberId: string): Promise<void> {
    await apiClient.delete(`/organizations/my/members/${memberId}`)
  }
}

export const organizationService = new OrganizationService() 