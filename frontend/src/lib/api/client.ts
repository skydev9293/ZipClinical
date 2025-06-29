import { ApiResponse, ApiError } from './types'

class ApiClient {
  private baseURL: string
  private defaultHeaders: Record<string, string>

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || 'https://api.zipclinical.com'
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}/api/v1${endpoint}`
    
    const token = this.getToken()
    
    const headers = {
      ...(options.body instanceof FormData ? {} : this.defaultHeaders),
      ...options.headers,
      ...(token && { Authorization: `Bearer ${token}` }),
    }
    
    const config: RequestInit = {
      ...options,
      headers,
    }

    try {
      const response = await fetch(url, config)
      const data = await response.json()

      if (!response.ok) {
        throw new ApiError(
          data.message || 'API Error', 
          response.status, 
          data
        )
      }

      return data
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      throw new ApiError('Network Error', 0, error)
    }
  }

  // Fixed streaming method
  private async streamRequest(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ReadableStreamDefaultReader<Uint8Array>> {
    const url = `${this.baseURL}/api/v1${endpoint}`
    const token = this.getToken()
    
    // Don't include Content-Type for FormData - let browser set it
    const headers = {
      ...(options.body instanceof FormData ? {} : this.defaultHeaders),
      ...options.headers,
      ...(token && { Authorization: `Bearer ${token}` }),
      // Add cache control to prevent caching of stream
      'Cache-Control': 'no-cache',
    }

    const config: RequestInit = {
      ...options,
      headers,
    }

    try {
      const response = await fetch(url, config)

      if (!response.ok) {
        // Try to get error message from response
        let errorMessage = 'API Error'
        try {
          const errorData = await response.json()
          errorMessage = errorData.message || errorMessage
        } catch {
          // If can't parse JSON, use status text
          errorMessage = response.statusText || errorMessage
        }
        
        throw new ApiError(errorMessage, response.status, null)
      }

      // Ensure we have a readable stream
      if (!response.body) {
        throw new Error('No response body available for streaming')
      }

      const reader = response.body.getReader()
      return reader
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      throw new ApiError('Network Error', 0, error)
    }
  }

  private getToken(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem('accessToken')
  }

  async get<T>(endpoint: string, params?: Record<string, any>): Promise<ApiResponse<T>> {
    const queryString = params ? `?${new URLSearchParams(params).toString()}` : ''
    return this.request<T>(`${endpoint}${queryString}`, { method: 'GET' })
  }

  async post<T>(endpoint: string, data?: any, options?: { headers?: Record<string, string> }): Promise<ApiResponse<T>> {
    const isFormData = data instanceof FormData
    
    return this.request<T>(endpoint, {
      method: 'POST',
      body: isFormData ? data : (data ? JSON.stringify(data) : undefined),
      headers: options?.headers,
    })
  }

  async postStream(
    endpoint: string, 
    data?: any, 
    signal?: AbortSignal
  ): Promise<ReadableStreamDefaultReader<Uint8Array>> {
    const isFormData = data instanceof FormData
    
    return this.streamRequest(endpoint, {
      method: 'POST',
      body: isFormData ? data : (data ? JSON.stringify(data) : undefined),
      signal,
    })
  }

  async put<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async patch<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE' })
  }

  setToken(token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', token)
    }
  }

  setRefreshToken(token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('refreshToken', token)
    }
  }

  getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem('refreshToken')
  }

  removeTokens(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('user')
    }
  }

  async healthCheck(): Promise<ApiResponse<any>> {
    return this.request('/health', { method: 'GET' })
  }

  async statusCheck(): Promise<ApiResponse<any>> {
    return this.request('/status', { method: 'GET' })
  }
}

export const apiClient = new ApiClient()