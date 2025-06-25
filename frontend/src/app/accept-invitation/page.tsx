'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { authService } from '@/lib/api/services'

function AcceptInvitationContent() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'expired'>('loading')
  const [message, setMessage] = useState('')
  const [invitationData, setInvitationData] = useState<any>(null)
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const token = searchParams.get('token')
    if (token) {
      // For now, we'll show a simple redirect to sign up
      // In a full implementation, you'd validate the invitation token
      setStatus('success')
      setMessage('Please sign up or sign in to join the team')
    } else {
      setStatus('error')
      setMessage('Invalid invitation link')
    }
  }, [searchParams])

  const handleSignUp = () => {
    router.push('/')
  }

  const handleSignIn = () => {
    router.push('/')
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/90 via-purple-900/80 to-indigo-900/90 z-10"></div>
        <img
          src="https://images.unsplash.com/photo-1551434678-e076c223a692?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80"
          alt="Professional AI Background"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="relative z-20 min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-2xl border border-white/20 p-8">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-400 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                {status === 'loading' && (
                  <svg className="w-8 h-8 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                )}
                {status === 'success' && (
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                )}
                {(status === 'error' || status === 'expired') && (
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </div>
              
              <h1 className="text-2xl font-bold text-white mb-2">
                {status === 'loading' && 'Processing Invitation...'}
                {status === 'success' && 'Team Invitation'}
                {(status === 'error' || status === 'expired') && 'Invalid Invitation'}
              </h1>
              
              <p className="text-white/70">
                {message}
              </p>
            </div>

            {status === 'success' && (
              <div className="space-y-4">
                <p className="text-white/80 text-center text-sm">
                  You've been invited to join a team! Please sign up for a new account or sign in with your existing account to continue.
                </p>
                
                <div className="space-y-3">
                  <button
                    onClick={handleSignUp}
                    className="w-full py-3 px-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
                  >
                    Create New Account
                  </button>
                  
                  <button
                    onClick={handleSignIn}
                    className="w-full py-3 px-4 text-white border border-white/20 hover:border-white/40 hover:bg-white/5 rounded-lg transition-all duration-200"
                  >
                    Sign In to Existing Account
                  </button>
                </div>
              </div>
            )}

            {(status === 'error' || status === 'expired') && (
              <div className="text-center">
                <p className="text-white/60 text-sm mb-6">
                  The invitation link appears to be invalid or has expired. Please contact your team administrator for a new invitation.
                </p>
                
                <button
                  onClick={() => router.push('/')}
                  className="py-3 px-6 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
                >
                  Go to Home Page
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AcceptInvitationPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    }>
      <AcceptInvitationContent />
    </Suspense>
  )
} 