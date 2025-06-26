export { authService, AuthService } from './auth.service'
export { userService, UserService } from './user.service'
export { organizationService, OrganizationService } from './organization.service'

export type {
  ApiResponse,
  ApiError,
  User,
  Role,
  Tokens,
  AuthResponse,
  SignUpData,
  SignInData,
  UpdateProfileData,
  ChangePasswordData,
  TeamMember,
  InviteTeamMemberData,
  UpdateMemberRoleData,
} from '../types'

// Export organization service types
export type {
  CompanyMember,
  CompanyRole,
  UpdateMemberRoleData as UpdateCompanyMemberRoleData,
  UpdateOrganizationData,
  OrganizationProfile,
} from './organization.service'

export { apiClient } from '../client'