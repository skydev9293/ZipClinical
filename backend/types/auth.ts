export interface AuthenticatedUser {
  userId: string;
  email: string;
  companyId: string;
  organizationId: string;
  roleId: string;
  roleName: string;
  isAdmin: boolean;
  permissions: Record<string, boolean>;
}

export interface SignupRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  companyName: string;
  companyDescription?: string;
  accountType: 'organization' | 'personal';
  weekdayStartTime?: string;
  weekdayEndTime?: string;
  weekendStartTime?: string;
  weekendEndTime?: string;
  timezone?: string;
  defaultDueTimeOffset?: number;
}

export interface SigninRequest {
  email: string;
  password: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface EmailVerificationRequest {
  token: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface TeamInvitationRequest {
  email: string;
  roleId: string;
}

export interface AcceptInvitationRequest {
  token: string;
  firstName: string;
  lastName: string;
  password: string;
}

export interface UpdateMemberRoleRequest {
  roleId: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  errors?: ValidationError[];
}

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export enum TokenType {
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  PASSWORD_RESET = 'PASSWORD_RESET',
  TEAM_INVITATION = 'TEAM_INVITATION'
}

export interface JWTPayload {
  userId: string;
  email: string;
  organizationId?: string;
  roleId?: string;
  roleName?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}