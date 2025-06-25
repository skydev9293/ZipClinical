export interface ApiResponse<T = any> {
  success: boolean
  message?: string
  data?: T
  error?: any
  stack?: string
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: any
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export interface PaginationParams {
  page?: number
  limit?: number
  sort?: string
  order?: 'asc' | 'desc'
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  avatar?: string
  emailVerified: boolean
  isActive: boolean
  isAdmin: boolean
  createdAt: string
  updatedAt?: string
  organization: Organization
  role: Role
}

export interface Organization {
  id: string
  name: string
  description?: string
  website?: string
  logo?: string
  plan?: string
}

export interface Role {
  id: string
  name: string
  displayName: string
  description?: string
  permissions: Record<string, boolean>
}

export interface Tokens {
  accessToken: string
  refreshToken: string
}

export interface AuthResponse {
  user: User
  tokens: Tokens
}

export interface SignUpData {
  firstName: string
  lastName: string
  email: string
  password: string
  companyName: string
  companyDescription?: string
  accountType: 'organization' | 'personal'
}

export interface SignInData {
  email: string
  password: string
}

export interface GoogleSignInData {
  googleToken: string
}

export interface VerifyEmailData {
  token: string
}

export interface ResendVerificationData {
  email: string
}

export interface ForgotPasswordData {
  email: string
}

export interface ResetPasswordData {
  token: string
  newPassword: string
}

export interface RefreshTokenData {
  refreshToken: string
}

export interface UpdateProfileData {
  firstName?: string
  lastName?: string
  avatar?: string
}

export interface ChangePasswordData {
  currentPassword: string
  newPassword: string
}

export interface UpdateEmailData {
  newEmail: string
  password: string
}

export interface TeamMember {
  id: string
  email: string
  firstName: string
  lastName: string
  avatar?: string
  isActive: boolean
  role: Role
  invitedAt?: string
  joinedAt?: string
}

export interface InviteTeamMemberData {
  email: string
  roleId: string
}

export interface UpdateMemberRoleData {
  roleId: string
}

export interface HealthStatus {
  status: string
  message: string
  timestamp: string
  version: string
}

export interface ServerStatus extends HealthStatus {
  environment: string
  uptime: number
  memory: {
    rss: number
    heapTotal: number
    heapUsed: number
    external: number
    arrayBuffers: number
  }
  endpoints: {
    auth: string
    users: string
    company: string
  }
}

export interface RequestUser {
  userId: string
  email: string
  organizationId: string
  roleId: string
  roleName: string
  isAdmin: boolean
  permissions: Record<string, boolean>
}