import { apiClient } from '../client'
import {
  User,
  UpdateProfileData,
  ChangePasswordData,
  TeamMember,
  InviteTeamMemberData,
  UpdateMemberRoleData,
} from '../types'

export class UserService {
  async getProfile(): Promise<User> {
    const response = await apiClient.get<{ user: User }>('/users/profile')
    return response.data!.user
  }

  async updateProfile(data: UpdateProfileData): Promise<User> {
    const response = await apiClient.put<{ user: User }>('/users/profile', data)
    return response.data!.user
  }

  async changePassword(data: ChangePasswordData): Promise<void> {
    await apiClient.put('/users/change-password', data)
  }

  async deleteAccount(): Promise<void> {
    await apiClient.delete('/users/account')
  }

  async getTeamMembers(): Promise<TeamMember[]> {
    const response = await apiClient.get<{ members: TeamMember[] }>('/auth/team/members')
    return response.data!.members
  }

  async inviteTeamMember(data: InviteTeamMemberData): Promise<TeamMember> {
    const response = await apiClient.post<{ member: TeamMember }>('/auth/team/invite', data)
    return response.data!.member
  }

  async updateMemberRole(memberId: string, data: UpdateMemberRoleData): Promise<TeamMember> {
    const response = await apiClient.put<{ member: TeamMember }>(
      `/auth/team/members/${memberId}/role`,
      data
    )
    return response.data!.member
  }

  async removeMember(memberId: string): Promise<void> {
    await apiClient.delete(`/auth/team/members/${memberId}`)
  }

  async transferToOrganization(
    companyName: string, 
    companyDescription?: string,
    timeSettings?: {
      weekdayStartTime?: string
      weekdayEndTime?: string
      weekendStartTime?: string
      weekendEndTime?: string
      timezone?: string
      defaultDueTimeOffset?: number
    }
  ): Promise<User> {
    const response = await apiClient.post<{ user: User, organization: any }>('/users/transfer-to-organization', { 
      companyName, 
      companyDescription,
      ...timeSettings
    })
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(response.data!.user))
    }
    
    return response.data!.user
  }

  async refreshUserData(): Promise<User> {
    try {
      const user = await this.getProfile()
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(user))
      }
      return user
    } catch (error) {
      console.error('Failed to refresh user data:', error)
      throw error
    }
  }
}

export const userService = new UserService()