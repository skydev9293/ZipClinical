'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { stripeService } from '@/lib/api/services/stripe.service'
import { apiClient } from '@/lib/api/client'
import { userService } from '@/lib/api/services'

export default function SubscriptionSuccess() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [userDetails, setUserDetails] = useState<any>(null)
  const [isPersonalAccount, setIsPersonalAccount] = useState(false)
  const [subscriptionDetails, setSubscriptionDetails] = useState<any>(null)
  const [progress, setProgress] = useState(0)
  const [currentStep, setCurrentStep] = useState('Verifying payment...')
  
  const router = useRouter()

  useEffect(() => {
    const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    const currentUser = user ? JSON.parse(user) : null;
    
    if (!currentUser) {
      router.push('/')
      return
    }

    const isPersonal = !currentUser?.organizationId;
    setIsPersonalAccount(isPersonal);
    setUserDetails(currentUser)
    processSubscription()
  }, [router])

  useEffect(() => {
    console.log('error', error);
  } ,[error]);  

  const updateProgress = (step: string, progressValue: number) => {
    setCurrentStep(step)
    setProgress(progressValue)
  }

  const processSubscription = async () => {
    try {
      updateProgress('Verifying payment...', 20)
      await new Promise(resolve => setTimeout(resolve, 1000))

      updateProgress('Setting up your subscription...', 40)
      await new Promise(resolve => setTimeout(resolve, 1000))

      updateProgress('Configuring your account...', 60)
      const subscriptionData = await stripeService.getSubscriptionDetails()
      
      const { user } = subscriptionData;
      console.log('user info', user);
      if(user) {
        localStorage.setItem('user', JSON.stringify(user));
      }

      setSubscriptionDetails(subscriptionData)
      await new Promise(resolve => setTimeout(resolve, 1000))

      updateProgress('Finalizing setup...', 80)
      await new Promise(resolve => setTimeout(resolve, 1000))

      updateProgress('Complete!', 100)
      setSuccess(true)
      
      await new Promise(resolve => setTimeout(resolve, 1500))

    } catch (err: any) {
      console.error('Subscription processing error:', err)
      setError(err.message || 'Failed to process subscription')
    } finally {
      setLoading(false)
    }
  }

  const handleContinue = () => {
    router.push('/dashboard')
  }

  const handleRetry = () => {
    setError('')
    setLoading(true)
    setProgress(0)
    processSubscription()
  }

  if (error) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-br from-red-900/90 via-purple-900/80 to-indigo-900/90 z-10"></div>
          <img
            src="https://images.unsplash.com/photo-1551434678-e076c223a692?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80"
            alt="Professional AI Background"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="relative z-20 min-h-screen flex items-center justify-center p-4">
          <div className="max-w-md w-full">
            <div className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-2xl border border-red-400/50 p-8 text-center">
              <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              
              <h1 className="text-2xl font-bold text-white mb-4">
                Subscription Setup Failed
              </h1>
              
              <p className="text-white/70 mb-6">
                {error}
              </p>
              
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleRetry}
                  className="w-full py-3 px-6 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold rounded-lg transition-all duration-200"
                >
                  Try Again
                </button>
                
                <button
                  onClick={() => router.push('/dashboard')}
                  className="w-full py-3 px-6 border border-white/30 hover:bg-white/10 text-white font-semibold rounded-lg transition-all duration-200"
                >
                  Continue to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-br from-green-900/90 via-blue-900/80 to-purple-900/90 z-10"></div>
          <img
            src="https://images.unsplash.com/photo-1551434678-e076c223a692?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80"
            alt="Professional AI Background"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="relative z-20 min-h-screen flex items-center justify-center p-4">
          <div className="max-w-2xl w-full">
            <div className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-2xl border border-green-400/50 p-8 text-center">
              <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
                <svg className="w-10 h-10 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              
              <h1 className="text-3xl font-bold text-white mb-4">
                🎉 Welcome to Premium!
              </h1>
              
              <p className="text-xl text-white/80 mb-6">
                Your {isPersonalAccount ? 'individual' : 'organization'} subscription is now active
              </p>

              <div className="backdrop-blur-lg bg-white/5 rounded-xl border border-white/20 p-6 mb-8">
                <h3 className="text-lg font-semibold text-white mb-4">
                  {isPersonalAccount ? 'Individual Plan Active' : 'Organization Owner Plan Active'}
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="text-left">
                    <h4 className="text-white/80 font-medium mb-2">Now Available:</h4>
                    <ul className="space-y-2 text-sm">
                      <li className="flex items-center text-white/70">
                        <svg className="w-4 h-4 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Full AI Modules Access
                      </li>
                      <li className="flex items-center text-white/70">
                        <svg className="w-4 h-4 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Complete ZipTasks Suite
                      </li>
                      <li className="flex items-center text-white/70">
                        <svg className="w-4 h-4 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Priority Support
                      </li>
                    </ul>
                  </div>
                  
                  {!isPersonalAccount && (
                    <div className="text-left">
                      <h4 className="text-white/80 font-medium mb-2">Organization Features:</h4>
                      <ul className="space-y-2 text-sm">
                        <li className="flex items-center text-white/70">
                          <svg className="w-4 h-4 text-blue-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Team Management
                        </li>
                        <li className="flex items-center text-white/70">
                          <svg className="w-4 h-4 text-blue-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Purchase Team Seats
                        </li>
                        <li className="flex items-center text-white/70">
                          <svg className="w-4 h-4 text-blue-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Admin Dashboard
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {!isPersonalAccount && (
                <div className="backdrop-blur-lg bg-blue-500/10 rounded-xl border border-blue-400/30 p-4 mb-6">
                  <h4 className="text-white font-medium mb-2">🚀 Next Steps</h4>
                  <p className="text-white/70 text-sm">
                    Visit your dashboard to purchase team seats and invite members to your organization.
                  </p>
                </div>
              )}

              <button
                onClick={handleContinue}
                className="w-full py-4 px-8 bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                Continue to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    )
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
        <div className="max-w-lg w-full">
          <div className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-2xl border border-white/20 p-8 text-center">
            
            <div className="w-20 h-20 bg-gradient-to-r from-blue-400 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
              <svg className="w-10 h-10 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            
            <h1 className="text-2xl font-bold text-white mb-2">
              Setting Up Your Subscription
            </h1>
            
            <p className="text-white/70 mb-8">
              Please wait while we configure your {isPersonalAccount ? 'individual' : 'organization'} account...
            </p>

            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-white/70">{currentStep}</span>
                <span className="text-sm text-white/70">{progress}%</span>
              </div>
              
              <div className="w-full bg-white/20 rounded-full h-3 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-400 to-purple-600 transition-all duration-500 ease-out"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>

            <div className="space-y-3 text-left">
              <div className={`flex items-center ${progress >= 20 ? 'text-green-400' : 'text-white/50'}`}>
                <svg className={`w-4 h-4 mr-3 ${progress >= 20 ? 'text-green-400' : 'text-white/50'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm">Payment verification</span>
              </div>
              
              <div className={`flex items-center ${progress >= 40 ? 'text-green-400' : 'text-white/50'}`}>
                <svg className={`w-4 h-4 mr-3 ${progress >= 40 ? 'text-green-400' : 'text-white/50'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm">Subscription activation</span>
              </div>
              
              <div className={`flex items-center ${progress >= 60 ? 'text-green-400' : 'text-white/50'}`}>
                <svg className={`w-4 h-4 mr-3 ${progress >= 60 ? 'text-green-400' : 'text-white/50'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm">Account configuration</span>
              </div>
              
              <div className={`flex items-center ${progress >= 80 ? 'text-green-400' : 'text-white/50'}`}>
                <svg className={`w-4 h-4 mr-3 ${progress >= 80 ? 'text-green-400' : 'text-white/50'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm">Feature enablement</span>
              </div>
            </div>

            <div className="mt-8 p-4 bg-white/5 rounded-lg border border-white/20">
              <p className="text-white/60 text-xs">
                <span className="text-white/80">💡</span> This process usually takes less than 30 seconds
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}