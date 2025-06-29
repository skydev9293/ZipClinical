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
  Task,
  TaskComment,
  GetTasksQuery,
  Comment,
  GetCommentsQuery,
  GetCommentsResponse,
} from '../types'

export type {
  CompanyMember,
  CompanyRole,
  UpdateMemberRoleData as UpdateCompanyMemberRoleData,
  UpdateOrganizationData,
  OrganizationProfile,
} from './organization.service'
export { TaskService } from './task.service'
export { TaskMetaService } from './taskmeta.service'
export { CommentService } from './comment.service'
export { fileService, FileService } from './file.service'

export { apiClient } from '../client'