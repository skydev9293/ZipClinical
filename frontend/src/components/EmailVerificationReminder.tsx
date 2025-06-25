'use client'

import { useState } from 'react'
import { authService } from '@/lib/api/services'

interface EmailVerificationReminderProps {
  email: string
  onClose: () => void
}

export default function EmailVerificationReminder({ email, onClose }: EmailVerificationReminderProps) {
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState(false)
  const [error, setError] = useState('')

  const handleResendVerification = async () => {
    setResending(true)
    setError('')

    try {
      await authService.resendVerification({ email })
      setResent(true)
    } catch (err: any) {
      console.error('Resend verification error:', err)
      setError(err.message || 'Failed to resend verification email')
    } finally {
      setResending(false)
    }
  }

  if (resent) {
    return (
      <div className="bg-green-500/20 border border-green-400/50 text-green-100 px-4 py-4 rounded-lg backdrop-blur-sm">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <h3 className="text-sm font-medium text-green-100">
              Verification email sent!
            </h3>
            <p className="mt-1 text-sm text-green-200">
              We've sent a new verification link to <strong>{email}</strong>. Please check your inbox and follow the instructions.
            </p>
            <div className="mt-4">
              <button
                onClick={onClose}
                className="text-sm bg-green-600/20 hover:bg-green-600/30 text-green-100 px-3 py-2 rounded-md transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-yellow-500/20 border border-yellow-400/50 text-yellow-100 px-4 py-4 rounded-lg backdrop-blur-sm">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3 flex-1">
          <h3 className="text-sm font-medium text-yellow-100">
            Email verification required
          </h3>
          <p className="mt-1 text-sm text-yellow-200">
            Please verify your email address before signing in. Check your inbox for the verification link.
          </p>
          
          {error && (
            <p className="mt-2 text-sm text-red-300">
              {error}
            </p>
          )}
          
          <div className="mt-4 flex flex-col sm:flex-row gap-2">
            <button
              onClick={handleResendVerification}
              disabled={resending}
              className="text-sm bg-yellow-600/20 hover:bg-yellow-600/30 text-yellow-100 px-3 py-2 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {resending ? (
                <div className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-yellow-100" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Sending...
                </div>
              ) : (
                'Resend verification email'
              )}
            </button>
            <button
              onClick={onClose}
              className="text-sm text-yellow-100/70 hover:text-yellow-100 px-3 py-2 transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  )
} 