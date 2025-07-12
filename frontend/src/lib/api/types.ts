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
  subscriptionType: string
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
  weekdayStartTime?: string
  weekdayEndTime?: string
  weekendStartTime?: string
  weekendEndTime?: string
  timezone?: string
  defaultDueTimeOffset?: number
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
// Task-related types
export interface Task {
  id: string
  patientName: string
  fileUrls?: string[]
  taskTypeId: string
  assignedById: string
  assignedToId: string
  statusId: string
  dueDate: string
  description?: string
  note?: string // Backward compatibility - will be removed after migration
  createdAt: string
  updatedAt: string
  patientDob?: string
  category: number // 0: General, 1: Lab, 2: Imaging
  taskType: {
    id: string
    name: string
    color: string
    category: number // 0: General, 1: Lab, 2: Imaging
  }
  status: {
    id: string
    name: string
    color: string
    isFinal: boolean
  }
  assignedBy: {
    id: string
    firstName: string
    lastName: string
    email: string
  }
  assignedTo: {
    id: string
    firstName: string
    lastName: string
    email: string
  }
  tags: {
    id: string
    name: string
    color: string
  }[]
  comments?: TaskComment[]
  _count?: {
    comments: number
  }
}

export interface CreateTaskData {
  patientName: string
  fileUrls?: string[]
  taskTypeId: string
  assignedToId: string
  statusId: string
  dueDate?: string
  taskTagIds?: string[]
  description?: string
  patientDob?: string
}

export interface UpdateTaskData {
  patientName?: string
  fileUrls?: string[]
  taskTypeId?: string
  assignedToId?: string
  statusId?: string
  dueDate?: string
  taskTagIds?: string[]
  description?: string
  patientDob?: string
}

export interface TaskComment {
  id: string
  description: string
  fileUrl?: string
  taskId: string
  createdById: string
  createdAt: string
  updatedAt: string
  createdBy: {
    id: string
    firstName: string
    lastName: string
    email: string
    avatar?: string
  }
}

export interface CreateCommentData {
  description: string
  fileUrl?: string
}

export interface GetTasksQuery {
  status?: string
  type?: string
  assignedTo?: string
  assignedBy?: string
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  search?: string
  category?: number // 0: General, 1: Lab, 2: Imaging
}

export interface TaskStats {
  totalTasks: number
  myTasks: number
  completedTasks: number
  overdueTasks: number
  tasksByStatus: {
    name: string
    color: string
    count: number
  }[]
  tasksByType: {
    name: string
    color: string
    count: number
  }[]
  recentTasks: Task[]
}

export interface ActivityLog {
  id: string
  userId: string
  taskId: string
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'ASSIGN' | 'UNASSIGN' | 'STATUS_CHANGE' | 'COMMENT_ADD'
  description: string
  changes?: any
  metadata?: any
  ipAddress?: string
  userAgent?: string
  createdAt: string
  user: {
    id: string
    firstName: string
    lastName: string
    email: string
  }
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface Comment {
  id: string
  description: string
  fileUrl?: string
  taskId: string
  createdById: string
  createdAt: string
  updatedAt: string
  createdBy: {
    id: string
    firstName: string
    lastName: string
    email: string
    avatar?: string
  }
  task?: {
    id: string
    patientName: string
    assignedTo?: {
      id: string
      firstName: string
      lastName: string
      email: string
    }
    assignedBy?: {
      id: string
      firstName: string
      lastName: string
      email: string
    }
  }
}

export interface CreateCommentData {
  description: string
  fileUrl?: string
  taskId: string
}

export interface UpdateCommentData {
  description?: string
  fileUrl?: string
}

export interface GetCommentsQuery {
  taskId?: string
  userId?: string
  page?: string
  limit?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  search?: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

export interface GetCommentsResponse {
  comments: Comment[]
  pagination: Pagination
}

// Admin Audit Dashboard Types
export interface AuditUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface UserStats {
  tasksCreated: number;
  tasksCompleted: number;
  tasksAssigned: number;
  completionRatio: number;
  creationVsCompletionRatio: number;
}

export interface AuditUserStat {
  user: AuditUser;
  stats: UserStats;
}

export interface AuditStatsResponse {
  dateRange: {
    from: string;
    to: string;
    days: number;
  };
  overallStats: {
    totalTasksCreated: number;
    totalTasksCompleted: number;
    totalTasksAssigned: number;
    overallCompletionRate: number;
  };
  userStats: AuditUserStat[];
}

export interface TopPerformer {
  user: AuditUser;
  completedTasks: number;
  taskTypes: Record<string, number>;
}

export interface TopPerformersResponse {
  period: string;
  topPerformers: TopPerformer[];
}

export interface TaskCreator {
  user: AuditUser;
  createdTasks: number;
  taskTypes: Record<string, number>;
}

export interface TaskCreatorsResponse {
  period: string;
  mostCreators: TaskCreator[];
}

export interface UserWithNoCompletions {
  user: AuditUser;
  completedTasks: number;
  createdTasks: number;
}

export interface NoCompletionsResponse {
  period: string;
  usersWithNoCompletions: UserWithNoCompletions[];
}

export interface LeaderboardEntry {
  rank: number;
  user: AuditUser;
  performance: {
    completedTasks: number;
    totalAssignedTasks: number;
    createdTasks: number;
    completionRate: number;
    efficiency: number;
  };
}

export interface LeaderboardResponse {
  period: string;
  leaderboard: LeaderboardEntry[];
}

export interface AuditSummaryResponse {
  period: string;
  summary: {
    totalTasks: number;
    completedTasks: number;
    activeTasks: number;
    overdueTasks: number;
    completionRate: number;
    tasksByType: Array<{
      name: string;
      color: string;
      count: number;
    }>;
    tasksByStatus: Array<{
      name: string;
      color: string;
      isFinal: boolean;
      count: number;
    }>;
    recentActivity: Array<{
      id: string;
      action: string;
      description: string;
      user: string;
      taskId: string;
      createdAt: string;
    }>;
  };
}