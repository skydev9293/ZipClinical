export const ROLES = {
  OWNER: 'owner',
  ADMIN: 'admin',
  DEVELOPER: 'developer',
  USER: 'owner',
  VIEWER: 'viewer'
} as const;

export const PERMISSIONS = {
  USERS_CREATE: 'users.create',
  USERS_READ: 'users.read',
  USERS_UPDATE: 'users.update',
  USERS_DELETE: 'users.delete',
  USERS_INVITE: 'users.invite',
  USERS_ROLES_UPDATE: 'users.roles.update',

  COMPANY_READ: 'company.read',
  COMPANY_UPDATE: 'company.update',
  COMPANY_DELETE: 'company.delete',
  COMPANY_BILLING: 'company.billing',
  COMPANY_SETTINGS: 'company.settings',

  PROJECTS_CREATE: 'projects.create',
  PROJECTS_READ: 'projects.read',
  PROJECTS_UPDATE: 'projects.update',
  PROJECTS_DELETE: 'projects.delete',
  PROJECTS_MANAGE: 'projects.manage',

  ADMIN_DASHBOARD: 'admin.dashboard',
  ADMIN_ANALYTICS: 'admin.analytics',
  ADMIN_REPORTS: 'admin.reports',
  ADMIN_AUDIT: 'admin.audit',

  TEAM_VIEW: 'team.view',
  TEAM_INVITE: 'team.invite',
  TEAM_REMOVE: 'team.remove',
  TEAM_ROLES: 'team.roles'
} as const;

export const TOKEN_TYPES = {
  EMAIL_VERIFICATION: 'EMAIL_VERIFICATION',
  PASSWORD_RESET: 'PASSWORD_RESET',
  TEAM_INVITATION: 'TEAM_INVITATION'
} as const;

export const TOKEN_EXPIRY = {
  ACCESS_TOKEN: '7d',
  REFRESH_TOKEN: '30d',
  EMAIL_VERIFICATION: '24h',
  PASSWORD_RESET: '1h',
  TEAM_INVITATION: '7d'
} as const;

export const RATE_LIMITS = {
  LOGIN: {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_ATTEMPTS: 5
  },
  FORGOT_PASSWORD: {
    WINDOW_MS: 60 * 60 * 1000, // 1 hour
    MAX_ATTEMPTS: 3
  },
  RESEND_VERIFICATION: {
    WINDOW_MS: 10 * 60 * 1000, // 10 minutes
    MAX_ATTEMPTS: 3
  },
  GENERAL: {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_ATTEMPTS: 100
  }
} as const;

export const PASSWORD_REQUIREMENTS = {
  MIN_LENGTH: 8,
  REQUIRES_UPPERCASE: true,
  REQUIRES_LOWERCASE: true,
  REQUIRES_NUMBER: true,
  REQUIRES_SPECIAL_CHAR: true,
  REGEX: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/
} as const;

export const NAME_VALIDATION = {
  MIN_LENGTH: 1,
  MAX_LENGTH: 50,
  REGEX: /^[a-zA-Z\s-']+$/
} as const;

export const COMPANY_VALIDATION = {
  NAME_MIN_LENGTH: 1,
  NAME_MAX_LENGTH: 100,
  DESCRIPTION_MAX_LENGTH: 500
} as const;

export const FILE_UPLOAD = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_IMAGE_TYPES: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp'
  ],
  ALLOWED_DOCUMENT_TYPES: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
} as const;

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500
} as const;

export const MESSAGES = {
  SUCCESS: {
    USER_CREATED: 'Account created successfully. Please check your email to verify your account.',
    USER_LOGGED_IN: 'Signed in successfully',
    USER_LOGGED_OUT: 'Signed out successfully',
    EMAIL_VERIFIED: 'Email verified successfully',
    PASSWORD_RESET: 'Password reset successfully',
    PASSWORD_RESET_EMAIL_SENT: 'If an account with that email exists, we have sent a password reset link.',
    VERIFICATION_EMAIL_SENT: 'Verification email sent successfully',
    INVITATION_SENT: 'Team invitation sent successfully',
    INVITATION_ACCEPTED: 'Invitation accepted successfully',
    MEMBER_ROLE_UPDATED: 'Member role updated successfully',
    MEMBER_REMOVED: 'Team member removed successfully',
    PROFILE_UPDATED: 'Profile updated successfully',
    COMPANY_UPDATED: 'Company information updated successfully'
  },

  // Error messages
  ERROR: {
    INVALID_CREDENTIALS: 'Invalid email or password',
    ACCOUNT_DEACTIVATED: 'Account has been deactivated',
    EMAIL_NOT_VERIFIED: 'Please verify your email before signing in',
    EMAIL_ALREADY_VERIFIED: 'Email is already verified',
    USER_NOT_FOUND: 'User not found',
    USER_ALREADY_EXISTS: 'User with this email already exists',
    COMPANY_MEMBER_EXISTS: 'User is already a member of this company',
    INVALID_TOKEN: 'Invalid or expired token',
    INVALID_INVITATION: 'Invalid or expired invitation token',
    INVITATION_EXPIRED: 'Invitation has expired',
    INVITATION_ALREADY_SENT: 'An invitation has already been sent to this email',
    INSUFFICIENT_PERMISSIONS: 'Insufficient permissions',
    OWNER_REQUIRED: 'Owner privileges required',
    ADMIN_REQUIRED: 'Administrator privileges required',
    EMAIL_VERIFICATION_REQUIRED: 'Email verification required',
    CANNOT_MODIFY_SELF: 'You cannot modify your own account in this way',
    ROLE_NOT_FOUND: 'Role not found',
    INVALID_ROLE: 'Invalid role specified',
    ONLY_OWNERS_INVITE_OWNERS: 'Only owners can invite other owners',
    INTERNAL_SERVER_ERROR: 'Internal server error',
    VALIDATION_FAILED: 'Validation failed',
    TOO_MANY_REQUESTS: 'Too many requests, please try again later',
    ROUTE_NOT_FOUND: 'Route not found'
  }
} as const;

export const COLLECTIONS = {
  USERS: 'users',
  COMPANIES: 'companies',
  ROLES: 'roles',
  TOKENS: 'tokens'
} as const;

export const ENVIRONMENTS = {
  DEVELOPMENT: 'development',
  PRODUCTION: 'production',
  TESTING: 'testing'
} as const;

export const COMPANY_PLANS = {
  FREE: 'free',
  PRO: 'pro',
  ENTERPRISE: 'enterprise'
} as const;

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100
} as const;

export const CACHE_KEYS = {
  USER_PERMISSIONS: (userId: string) => `user:${userId}:permissions`,
  COMPANY_MEMBERS: (companyId: string) => `company:${companyId}:members`,
  USER_PROFILE: (userId: string) => `user:${userId}:profile`
} as const;

export const EMAIL_TEMPLATES = {
  VERIFICATION: 'verification',
  PASSWORD_RESET: 'password-reset',
  TEAM_INVITATION: 'team-invitation',
  WELCOME: 'welcome'
} as const;

export const BCRYPT_SALT_ROUNDS = 12;

export const TOKEN_LENGTHS = {
  VERIFICATION: 32,
  RESET: 32,
  INVITATION: 32
} as const;