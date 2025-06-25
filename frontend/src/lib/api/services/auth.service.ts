import { apiClient } from '../client'
import {
  AuthResponse,
  SignUpData,
  SignInData,
  GoogleSignInData,
  VerifyEmailData,
  ResendVerificationData,
  ForgotPasswordData,
  ResetPasswordData,
  User,
} from '../types'

export class AuthService {
  async signUp(data: SignUpData): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/signup', data)
    return response.data!
  }

  async signIn(data: SignInData): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/signin', data)
    
    if (response.data?.tokens) {
      apiClient.setToken(response.data.tokens.accessToken)
      apiClient.setRefreshToken(response.data.tokens.refreshToken)
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(response.data.user))
      }
    }
    
    return response.data!
  }

  async googleSignIn(data: GoogleSignInData): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/google-signin', data)
    
    if (response.data?.tokens) {
      apiClient.setToken(response.data.tokens.accessToken)
      apiClient.setRefreshToken(response.data.tokens.refreshToken)
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(response.data.user))
      }
    }
    
    return response.data!
  }

  async signOut(): Promise<void> {
    try {
      await apiClient.post('/auth/signout')
    } finally {
      // Always clear tokens, even if the request fails
      apiClient.removeTokens()
    }
  }

  async verifyEmail(data: VerifyEmailData): Promise<any> {
    const response = await apiClient.post('/auth/verify-email', data)
    return response.data
  }

  async resendVerification(data: ResendVerificationData): Promise<void> {
    await apiClient.post('/auth/resend-verification', data)
  }

  async forgotPassword(data: ForgotPasswordData): Promise<void> {
    await apiClient.post('/auth/forgot-password', data)
  }

  async resetPassword(data: ResetPasswordData): Promise<void> {
    await apiClient.post('/auth/reset-password', data)
  }

  async refreshToken(): Promise<AuthResponse> {
    const refreshToken = apiClient.getRefreshToken()

    if (!refreshToken) {
      throw new Error('No refresh token available')
    }

    const response = await apiClient.post<AuthResponse>(
      '/auth/refresh-token',
      { refreshToken }
    )

    // Update tokens
    if (response.data?.tokens) {
      apiClient.setToken(response.data.tokens.accessToken)
      apiClient.setRefreshToken(response.data.tokens.refreshToken)
    }

    return response.data!
  }

  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get<{ user: User }>('/auth/me')
    return response.data!.user
  }

  async googleOAuthCallback(code: string, state: string): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/google-oauth-callback', { 
      code, 
      state 
    })
    
    if (response.data?.tokens) {
      apiClient.setToken(response.data.tokens.accessToken)
      apiClient.setRefreshToken(response.data.tokens.refreshToken)
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(response.data.user))
      }
    }
    
    return response.data!
  }

  // Utility methods
  isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false
    const token = localStorage.getItem('accessToken')
    const user = localStorage.getItem('user')
    return !!(token && user)
  }

  getCurrentUserFromStorage(): User | null {
    if (typeof window === 'undefined') return null
    
    try {
      const userString = localStorage.getItem('user')
      return userString ? JSON.parse(userString) : null
    } catch (error) {
      console.error('Failed to parse user from storage:', error)
      return null
    }
  }

  updateUserInStorage(user: User): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(user))
    }
  }

  clearStorage(): void {
    apiClient.removeTokens()
  }
}

export const authService = new AuthService()