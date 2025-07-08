'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { authService, SignUpData, SignInData } from '@/lib/api/services'
import GoogleSignInButton from '@/components/GoogleSignInButton'
import EmailVerificationReminder from '@/components/EmailVerificationReminder'

export default function Home() {
  const [isLogin, setIsLogin] = useState(false)
  const [accountType, setAccountType] = useState<'organization' | 'personal'>('personal')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [companyDescription, setCompanyDescription] = useState('')
  const [password, setPassword] = useState('')
  const [weekdayStartTime, setWeekdayStartTime] = useState('09:00')
  const [weekdayEndTime, setWeekdayEndTime] = useState('17:00')
  const [weekendStartTime, setWeekendStartTime] = useState('09:00')
  const [weekendEndTime, setWeekendEndTime] = useState('17:00')
  const [timezone, setTimezone] = useState('America/New_York')
  const [defaultDueTimeOffset, setDefaultDueTimeOffset] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showVerificationReminder, setShowVerificationReminder] = useState(false)
  const [showPricing, setShowPricing] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const checkUser = async () => {
      const currentUser = await authService.getCurrentUser()
      if (currentUser) {  
        router.push('/dashboard')
      }
    }
    checkUser()
  }, [])

  const resetForm = () => {
    setFirstName('')
    setLastName('')
    setEmail('')
    setCompanyName('')
    setCompanyDescription('')
    setPassword('')
    setWeekdayStartTime('09:00')
    setWeekdayEndTime('17:00')
    setWeekendStartTime('09:00')
    setWeekendEndTime('17:00')
    setTimezone('America/New_York')
    setDefaultDueTimeOffset(0)
    setAccountType('personal')
  }

  const clearMessages = () => {
    setError('')
    setSuccess('')
    setShowVerificationReminder(false)
  }

  const formatErrorMessage = (error: unknown): string => {
    if (error instanceof Error) {
      return error.message
    }
    if (typeof error === 'string') {
      return error
    }
    return 'An unexpected error occurred'
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    clearMessages()

    try {
      if (!isLogin) {
        if (password.length < 6) {
          setError('Password must be at least 6 characters long')
          return
        }

        const signUpData: SignUpData = {
          firstName,
          lastName,
          email,
          password,
          companyName: accountType === 'organization' ? companyName : `${firstName} ${lastName}`,
          companyDescription: accountType === 'organization' ? companyDescription : undefined,
          accountType,
          ...(accountType === 'organization' && {
            weekdayStartTime,
            weekdayEndTime,
            weekendStartTime,
            weekendEndTime,
            timezone,
            defaultDueTimeOffset
          })
        }

        await authService.signUp(signUpData)
        
        if (accountType === 'personal') {
          setSuccess('Account created successfully! Please check your email to verify your account. Redirecting to dashboard...')
          try {
            await authService.signIn({
              email,
              password
            })
            
            setTimeout(() => {
              router.push('/billing')
            }, 1500)
          } catch (autoSignInError) {
            setSuccess('Account created successfully! Please check your email to verify your account and then sign in.')
            setTimeout(() => {
              setIsLogin(true)
              setSuccess('')
            }, 3000)
          }
        } else {
          setSuccess('Account created successfully! Please check your email to verify your account before signing in.')
          
          resetForm()
          
          setTimeout(() => {
            setIsLogin(true)
            setSuccess('')
          }, 3000)
        }

      } else {
        const signInData: SignInData = {
          email,
          password
        }

        const response = await authService.signIn(signInData)
        console.log('response', response);
        setSuccess('Signed in successfully! Redirecting...')
        
        setTimeout(() => {
          if(response.user.subscriptionType.toLowerCase() === "free") {
            router.push('/billing');
          } else {
            router.push('/dashboard');
          }
        }, 500)
      }
    } catch (err) {
      console.error('Authentication error:', err)
      const errorMessage = formatErrorMessage(err)
      
      if (errorMessage.includes('verify your email') || errorMessage.includes('email address before signing in')) {
        setShowVerificationReminder(true)
        setError('')
      } else {
        setError(errorMessage)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleToggleMode = () => {
    setIsLogin(!isLogin)
    resetForm()
    clearMessages()
  }

  const handleGoogleSignInSuccess = (response: any) => {
    setSuccess('Signed in successfully with Google! Redirecting...')
    setTimeout(() => {
      router.push('/dashboard')
    }, 500)
  }

  const handleGoogleSignInError = (error: string) => {
    setError(error)
  }

  if (showPricing) {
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

        <div className="relative z-20 min-h-screen flex flex-col">
          <div className="flex justify-between items-center p-6">
            <button
              onClick={() => setShowPricing(false)}
              className="flex items-center text-white/80 hover:text-white transition-colors"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Sign Up
            </button>
            <div className="flex items-center">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-400 to-purple-600 rounded-lg flex items-center justify-center mr-3">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <span className="text-white/80 text-lg font-medium">AI Assistant Platform</span>
            </div>
          </div>

          <div className="flex-1 px-6 py-12">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-16">
                <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
                  Choose Your
                  <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                    Perfect Plan
                  </span>
                </h1>
                <p className="text-xl text-white/80 max-w-3xl mx-auto leading-relaxed">
                  Start for free or upgrade to unlock powerful AI tools and team collaboration features
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
                <div className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-2xl border border-white/20 p-8 relative">
                  <div className="text-center mb-8">
                    <h3 className="text-2xl font-bold text-white mb-2">Individual</h3>
                    <p className="text-white/70 mb-6">Perfect for personal use and freelancers</p>
                    <div className="flex items-center justify-center mb-4">
                      <span className="text-4xl font-bold text-white">$19</span>
                      <span className="text-white/70 ml-2">/month</span>
                    </div>
                    <div className="flex items-center justify-center">
                      <span className="bg-green-500/20 text-green-300 px-3 py-1 rounded-full text-sm font-medium">
                        50% OFF with promo code
                      </span>
                    </div>
                  </div>
                  
                  <ul className="space-y-4 mb-8">
                    <li className="flex items-center text-white/80">
                      <svg className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Full AI Modules Access
                    </li>
                    <li className="flex items-center text-white/80">
                      <svg className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Complete ZipTasks Suite
                    </li>
                    <li className="flex items-center text-white/80">
                      <svg className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Priority Support
                    </li>
                    <li className="flex items-center text-white/80">
                      <svg className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Advanced Analytics
                    </li>
                    <li className="flex items-center text-white/80">
                      <svg className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Custom Templates
                    </li>
                  </ul>
                  
                  <button 
                    onClick={() => {
                      setAccountType('personal');
                      setShowPricing(false);
                    }}
                    className="w-full py-3 px-6 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
                  >
                    Get Started
                  </button>
                </div>

                <div className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-2xl border-2 border-purple-400/50 p-8 relative transform scale-105">
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-full text-sm font-bold">
                      MOST POPULAR
                    </span>
                  </div>
                  
                  <div className="text-center mb-8">
                    <h3 className="text-2xl font-bold text-white mb-2">Organization Owner</h3>
                    <p className="text-white/70 mb-6">Perfect for team leaders and managers</p>
                    <div className="flex items-center justify-center mb-4">
                      <span className="text-4xl font-bold text-white">$29</span>
                      <span className="text-white/70 ml-2">/month</span>
                    </div>
                    <p className="text-sm text-white/60">+ seats for team members</p>
                  </div>
                  
                  <ul className="space-y-4 mb-8">
                    <li className="flex items-center text-white/80">
                      <svg className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Everything in Individual
                    </li>
                    <li className="flex items-center text-white/80">
                      <svg className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Organization Management
                    </li>
                    <li className="flex items-center text-white/80">
                      <svg className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Team Collaboration Tools
                    </li>
                    <li className="flex items-center text-white/80">
                      <svg className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Advanced Admin Dashboard
                    </li>
                    <li className="flex items-center text-white/80">
                      <svg className="w-5 h-5 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Purchase Team Seats
                    </li>
                  </ul>
                  
                  <button 
                    onClick={() => {
                      setAccountType('organization');
                      setShowPricing(false);
                    }}
                    className="w-full py-3 px-6 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
                  >
                    Start Organization
                  </button>
                </div>

                <div className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-2xl border border-white/20 p-8">
                  <div className="text-center mb-8">
                    <h3 className="text-2xl font-bold text-white mb-2">Team Seats</h3>
                    <p className="text-white/70 mb-6">For organization team members</p>
                    <p className="text-sm text-white/60 mb-4">Add seats to your organization</p>
                  </div>
                  
                  <div className="space-y-6 mb-8">
                    <div className="border border-white/20 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="text-lg font-semibold text-white">Advanced Seat</h4>
                        <span className="text-2xl font-bold text-white">$29<span className="text-sm font-normal text-white/70">/mo</span></span>
                      </div>
                      <ul className="space-y-2 text-sm">
                        <li className="flex items-center text-white/80">
                          <svg className="w-4 h-4 text-green-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Full AI Modules Access
                        </li>
                        <li className="flex items-center text-white/80">
                          <svg className="w-4 h-4 text-green-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Complete ZipTasks Suite
                        </li>
                      </ul>
                    </div>
                    
                    <div className="border border-white/20 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="text-lg font-semibold text-white">Limited Seat</h4>
                        <span className="text-2xl font-bold text-white">$15<span className="text-sm font-normal text-white/70">/mo</span></span>
                      </div>
                      <ul className="space-y-2 text-sm">
                        <li className="flex items-center text-white/80">
                          <svg className="w-4 h-4 text-green-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          ZipTasks Access Only
                        </li>
                        <li className="flex items-center text-white/80">
                          <svg className="w-4 h-4 text-red-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          No AI Modules
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-center mt-16">
                <div className="backdrop-blur-lg bg-white/5 rounded-2xl border border-white/20 p-8 max-w-4xl mx-auto">
                  <h3 className="text-2xl font-bold text-white mb-4">Why Choose Our Platform?</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                    <div>
                      <div className="w-12 h-12 bg-gradient-to-r from-blue-400 to-purple-600 rounded-lg flex items-center justify-center mx-auto mb-3">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      </div>
                      <h4 className="text-lg font-semibold text-white mb-2">Lightning Fast</h4>
                      <p className="text-white/70 text-sm">Get results in seconds, not hours</p>
                    </div>
                    <div>
                      <div className="w-12 h-12 bg-gradient-to-r from-blue-400 to-purple-600 rounded-lg flex items-center justify-center mx-auto mb-3">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <h4 className="text-lg font-semibold text-white mb-2">Professional Quality</h4>
                      <p className="text-white/70 text-sm">Enterprise-grade AI outputs</p>
                    </div>
                    <div>
                      <div className="w-12 h-12 bg-gradient-to-r from-blue-400 to-purple-600 rounded-lg flex items-center justify-center mx-auto mb-3">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                      </div>
                      <h4 className="text-lg font-semibold text-white mb-2">Team Collaboration</h4>
                      <p className="text-white/70 text-sm">Work together seamlessly</p>
                    </div>
                  </div>
                </div>
              </div>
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

      <div className="relative z-20 min-h-screen flex flex-col lg:flex-row">
        <div className="hidden lg:flex flex-1 flex-col justify-center px-4 sm:px-8 lg:px-16 xl:px-24 py-8 lg:py-0">
          <div className="max-w-2xl mx-auto lg:mx-0">
            <div className="mb-6 lg:mb-8">
              <div className="flex items-center justify-center lg:justify-start mb-4 lg:mb-6">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-blue-400 to-purple-600 rounded-lg flex items-center justify-center mr-3 sm:mr-4">
                  <svg className="w-5 h-5 sm:w-7 sm:h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <span className="text-white/80 text-base sm:text-lg font-medium">AI Assistant Platform</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-bold text-white mb-4 lg:mb-6 leading-tight text-center lg:text-left">
                Work Smarter
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                  Not Harder
                </span>
              </h1>

              <p className="text-lg sm:text-xl lg:text-2xl text-white/80 mb-6 lg:mb-8 leading-relaxed text-center lg:text-left">
                Skip the prompt engineering. Access powerful AI tools designed specifically
                for your tasks. Simply input your details and get professional results instantly.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4 mb-8 lg:mb-12 justify-center lg:justify-start">
                <div className="flex items-center text-white/70 justify-center lg:justify-start">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-green-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm sm:text-base">Task-Specific Tools</span>
                </div>
                <div className="flex items-center text-white/70 justify-center lg:justify-start">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-green-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm sm:text-base">No Prompt Engineering</span>
                </div>
                <div className="flex items-center text-white/70 justify-center lg:justify-start">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-green-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm sm:text-base">Professional Results</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <button
                  onClick={() => setShowPricing(true)}
                  className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-lg transition-all duration-200 border border-white/30 backdrop-blur-sm"
                >
                  View Pricing Plans
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-[600px] xl:w-[680px] flex items-center justify-center p-4 sm:p-6 lg:p-8 mt-auto mb-auto">
          <div className="w-full max-w-lg">
            <div className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-2xl border border-white/20 p-4 sm:p-6 lg:p-8">

              <div className="flex bg-white/5 rounded-lg p-1 mb-4 sm:mb-6">
                <button
                  type="button"
                  onClick={handleToggleMode}
                  className={`flex-1 py-2 sm:py-2 px-3 sm:px-4 rounded-md text-sm font-medium transition-all duration-200 ${!isLogin
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                    }`}
                >
                  Register
                </button>
                <button
                  type="button"
                  onClick={handleToggleMode}
                  className={`flex-1 py-2 sm:py-2 px-3 sm:px-4 rounded-md text-sm font-medium transition-all duration-200 ${isLogin
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                    }`}
                >
                  Sign In
                </button>
              </div>

              <div className="text-center mb-4 sm:mb-6">
                <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">
                  {isLogin ? 'Welcome Back' : 'Join Our Platform'}
                </h2>
                <p className="text-white/70 text-sm sm:text-base">
                  {isLogin ? 'Access your AI-powered workspace' : 'Start using smarter AI tools today'}
                </p>
                {!isLogin && (
                  <button
                    onClick={() => setShowPricing(true)}
                    className="text-blue-400 hover:text-blue-300 text-sm mt-2 underline"
                  >
                    View pricing plans
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                {showVerificationReminder && (
                  <EmailVerificationReminder
                    email={email}
                    onClose={() => setShowVerificationReminder(false)}
                  />
                )}

                {error && (
                  <div className="bg-red-500/20 border border-red-400/50 text-red-100 px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-sm backdrop-blur-sm">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="bg-green-500/20 border border-green-400/50 text-green-100 px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-sm backdrop-blur-sm">
                    {success}
                  </div>
                )}

                {!isLogin && (
                  <>
                    <div>
                      <label className="block text-white/80 text-sm font-medium mb-2 sm:mb-3">Account Type</label>
                      <div className="flex bg-white/5 rounded-lg p-1">
                        
                        <button
                          type="button"
                          onClick={() => setAccountType('personal')}
                          className={`flex-1 py-2 sm:py-3 px-2 sm:px-4 rounded-md text-xs sm:text-sm font-medium transition-all duration-200 ${
                            accountType === 'personal'
                              ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                              : 'text-white/70 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center justify-center">
                            <svg className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <span className="hidden sm:inline">Personal Account</span>
                            <span className="sm:hidden">Personal</span>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAccountType('organization')}
                          className={`flex-1 py-2 sm:py-3 px-2 sm:px-4 rounded-md text-xs sm:text-sm font-medium transition-all duration-200 ${
                            accountType === 'organization'
                              ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                              : 'text-white/70 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center justify-center">
                            <svg className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            <span className="hidden sm:inline">Organization Owner</span>
                            <span className="sm:hidden">Organization</span>
                          </div>
                        </button>
                      </div>
                      <p className="text-white/50 text-xs mt-2">
                        {accountType === 'organization' 
                          ? 'Create an organization and manage team members' 
                          : 'Create a personal account for individual use'
                        }
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <input
                          type="text"
                          required
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="w-full px-3 sm:px-5 py-3 sm:py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-base sm:text-lg"
                          placeholder="First Name"
                        />
                      </div>
                      <div>
                        <input
                          type="text"
                          required
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="w-full px-3 sm:px-5 py-3 sm:py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-base sm:text-lg"
                          placeholder="Last Name"
                        />
                      </div>
                    </div>

                    {accountType === 'organization' && (
                      <div>
                        <input
                          type="text"
                          required
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          className="w-full px-3 sm:px-5 py-3 sm:py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-base sm:text-lg"
                          placeholder="Organization Name"
                        />
                      </div>
                    )}

                    {accountType === 'organization' && (
                      <div>
                        <input
                          type="text"
                          value={companyDescription}
                          onChange={(e) => setCompanyDescription(e.target.value)}
                          className="w-full px-3 sm:px-5 py-3 sm:py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-base sm:text-lg"
                          placeholder="WebSite URL"
                        />
                      </div>
                    )}
                    {accountType === 'organization' && (
                      <div className="border-t border-white/20 pt-4">
                        <label className="block text-white/80 text-sm font-medium mb-3">Office Hours Configuration</label>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4">
                          <div>
                            <label className="block text-white/60 text-xs font-medium mb-2">Weekday Start Time</label>
                            <input
                              type="time"
                              value={weekdayStartTime}
                              onChange={(e) => setWeekdayStartTime(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-white/60 text-xs font-medium mb-2">Weekday End Time</label>
                            <input
                              type="time"
                              value={weekdayEndTime}
                              onChange={(e) => setWeekdayEndTime(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-white/60 text-xs font-medium mb-2">Weekend Start Time</label>
                            <input
                              type="time"
                              value={weekendStartTime}
                              onChange={(e) => setWeekendStartTime(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-white/60 text-xs font-medium mb-2">Weekend End Time</label>
                            <input
                              type="time"
                              value={weekendEndTime}
                              onChange={(e) => setWeekendEndTime(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-sm"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                          <div>
                            <label className="block text-white/60 text-xs font-medium mb-2">Timezone</label>
                            <select
                              value={timezone}
                              onChange={(e) => setTimezone(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-sm"
                            >
                              <option value="America/New_York" className="bg-gray-800">Eastern Time (ET)</option>
                              <option value="America/Chicago" className="bg-gray-800">Central Time (CT)</option>
                              <option value="America/Denver" className="bg-gray-800">Mountain Time (MT)</option>
                              <option value="America/Los_Angeles" className="bg-gray-800">Pacific Time (PT)</option>
                              <option value="America/Anchorage" className="bg-gray-800">Alaska Time (AKT)</option>
                              <option value="Pacific/Honolulu" className="bg-gray-800">Hawaii Time (HST)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-white/60 text-xs font-medium mb-2">Due Time Offset (minutes)</label>
                            <input
                              type="number"
                              min="0"
                              max="480"
                              value={defaultDueTimeOffset}
                              onChange={(e) => setDefaultDueTimeOffset(parseInt(e.target.value) || 0)}
                              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-sm"
                              placeholder="0"
                            />
                          </div>
                        </div>
                        
                        <p className="text-white/50 text-xs mt-2">
                          Configure your office hours for task due time calculations. Tasks will be due at closing time minus the offset.
                        </p>
                      </div>
                    )}
                  </>
                )}

                <div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 sm:px-5 py-3 sm:py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-base sm:text-lg"
                    placeholder="Email Address"
                  />
                </div>

                <div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 sm:px-5 py-3 sm:py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-base sm:text-lg"
                    placeholder="Password"
                  />
                </div>

                {isLogin && (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-sm gap-2 sm:gap-0">
                    <div className="flex items-center">
                      <input
                        id="remember-me"
                        name="remember-me"
                        type="checkbox"
                        className="h-4 w-4 text-blue-400 focus:ring-blue-400/50 border-white/20 rounded bg-white/10"
                      />
                      <label htmlFor="remember-me" className="ml-2 block text-white/70">
                        Remember me
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => router.push('/forgot-password')}
                      className="font-medium text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 sm:py-3 px-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed backdrop-blur-sm text-base sm:text-base"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      {isLogin ? 'Signing in...' : 'Creating Account...'}
                    </div>
                  ) : (
                    isLogin ? 'Sign In' : 'Get Started Now'
                  )}
                </button>

                {(isLogin || (!isLogin && accountType === 'personal')) && (
                  <>
                    <div className="relative my-4 sm:my-6">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-white/20"></div>
                      </div>
                      <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-transparent text-white/70">
                          {isLogin ? 'or continue with' : 'or sign up with'}
                        </span>
                      </div>
                    </div>

                    <GoogleSignInButton
                      onSuccess={handleGoogleSignInSuccess}
                      onError={handleGoogleSignInError}
                      disabled={loading}
                      isSignUp={!isLogin}
                    />
                  </>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}