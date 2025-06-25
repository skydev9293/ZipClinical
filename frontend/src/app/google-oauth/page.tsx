'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { authService } from '@/lib/api/services'

function GoogleOAuthCallbackContent() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const handleGoogleCallback = async () => {
      try {
        const code = searchParams.get('code')
        const state = searchParams.get('state')
        const error = searchParams.get('error')

        if (error) {
          setError('Google OAuth authorization was denied or failed')
          setLoading(false)
          return
        }

        if (!code) {
          setError('No authorization code received from Google')
          setLoading(false)
          return
        }

        const savedState = sessionStorage.getItem('google_oauth_state')
        if (!savedState || savedState !== state) {
          setError('Invalid state parameter - possible CSRF attack')
          setLoading(false)
          return
        }
        console.log('code', code);
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/google-oauth-callback`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            code: code,
            state: state
          }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.message || 'Failed to authenticate with Google')
        }

        const result = await response.json()

        if (result.data?.tokens) {
          localStorage.setItem('accessToken', result.data.tokens.accessToken)
          localStorage.setItem('refreshToken', result.data.tokens.refreshToken)
          localStorage.setItem('user', JSON.stringify(result.data.user))
        }

        sessionStorage.removeItem('google_oauth_state')
        
        router.push('/dashboard')
        
      } catch (err: any) {
        console.error('Google OAuth callback error:', err)
        setError(err.message || 'Failed to process Google OAuth callback')
        setLoading(false)
      }
    }

    handleGoogleCallback()
  }, [searchParams, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900/90 via-purple-900/80 to-indigo-900/90">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white text-lg">Processing Google authentication...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900/90 via-purple-900/80 to-indigo-900/90">
        <div className="max-w-md w-full mx-4">
          <div className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-2xl border border-white/20 p-8 text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Authentication Error</h2>
            <p className="text-white/70 mb-6">{error}</p>
            <button
              onClick={() => router.push('/')}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold rounded-lg transition-all duration-200"
            >
              Back to Sign In
            </button>
          </div>
        </div>
      </div>
    )
  }

  return null
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900/90 via-purple-900/80 to-indigo-900/90">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
        <p className="text-white text-lg">Loading Google OAuth...</p>
      </div>
    </div>
  )
}

export default function GoogleOAuthCallback() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <GoogleOAuthCallbackContent />
    </Suspense>
  )
} 