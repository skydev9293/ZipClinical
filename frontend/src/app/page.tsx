'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { authService, SignUpData, SignInData } from '@/lib/api/services'
import GoogleSignInButton from '@/components/GoogleSignInButton'

export default function Home() {
  const [isLogin, setIsLogin] = useState(false)
  const [accountType, setAccountType] = useState<'organization' | 'personal'>('organization')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [companyDescription, setCompanyDescription] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const router = useRouter()

  const resetForm = () => {
    setFirstName('')
    setLastName('')
    setEmail('')
    setCompanyName('')
    setCompanyDescription('')
    setPassword('')
    setConfirmPassword('')
    setAccountType('organization')
  }

  const clearMessages = () => {
    setError('')
    setSuccess('')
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
        if (password !== confirmPassword) {
          setError('Passwords do not match')
          return
        }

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
          accountType
        }

        await authService.signUp(signUpData)
        
        setSuccess('Account created successfully!')

        resetForm()
        
        setTimeout(() => {
          setIsLogin(true)
          setSuccess('')
        }, 1000)

      } else {
        const signInData: SignInData = {
          email,
          password
        }

        const response = await authService.signIn(signInData)
        
        setSuccess('Signed in successfully! Redirecting...')
        
        setTimeout(() => {
          router.push('/dashboard')
        }, 500)
      }
    } catch (err) {
      console.error('Authentication error:', err)
      setError(formatErrorMessage(err))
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

      <div className="relative z-20 min-h-screen flex">
        <div className="flex-1 flex flex-col justify-center px-8 lg:px-16 xl:px-24">
          <div className="max-w-2xl">
            <div className="mb-8">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-400 to-purple-600 rounded-lg flex items-center justify-center mr-4">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <span className="text-white/80 text-lg font-medium">AI Assistant Platform</span>
              </div>

              <h1 className="text-5xl lg:text-7xl font-bold text-white mb-6 leading-tight">
                Work Smarter
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                  Not Harder
                </span>
              </h1>

              <p className="text-xl lg:text-2xl text-white/80 mb-8 leading-relaxed">
                Skip the prompt engineering. Access powerful AI tools designed specifically
                for your tasks. Simply input your details and get professional results instantly.
              </p>

              <div className="flex flex-wrap gap-4 mb-12">
                <div className="flex items-center text-white/70">
                  <svg className="w-5 h-5 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Task-Specific Tools
                </div>
                <div className="flex items-center text-white/70">
                  <svg className="w-5 h-5 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  No Prompt Engineering
                </div>
                <div className="flex items-center text-white/70">
                  <svg className="w-5 h-5 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Professional Results
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-[600px] xl:w-[680px] flex items-center justify-center p-8">
          <div className="w-full max-w-lg">
            <div className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-2xl border border-white/20 p-8">

              <div className="flex bg-white/5 rounded-lg p-1 mb-6">
                <button
                  type="button"
                  onClick={handleToggleMode}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all duration-200 ${!isLogin
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                    }`}
                >
                  Register
                </button>
                <button
                  type="button"
                  onClick={handleToggleMode}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all duration-200 ${isLogin
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                    }`}
                >
                  Sign In
                </button>
              </div>

              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">
                  {isLogin ? 'Welcome Back' : 'Join Our Platform'}
                </h2>
                <p className="text-white/70">
                  {isLogin ? 'Access your AI-powered workspace' : 'Start using smarter AI tools today'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="bg-red-500/20 border border-red-400/50 text-red-100 px-4 py-3 rounded-lg text-sm backdrop-blur-sm">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="bg-green-500/20 border border-green-400/50 text-green-100 px-4 py-3 rounded-lg text-sm backdrop-blur-sm">
                    {success}
                  </div>
                )}

                {!isLogin && (
                  <>
                    <div>
                      <label className="block text-white/80 text-sm font-medium mb-3">Account Type</label>
                      <div className="flex bg-white/5 rounded-lg p-1">
                        <button
                          type="button"
                          onClick={() => setAccountType('organization')}
                          className={`flex-1 py-3 px-4 rounded-md text-sm font-medium transition-all duration-200 ${
                            accountType === 'organization'
                              ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                              : 'text-white/70 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center justify-center">
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            Organization Owner
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAccountType('personal')}
                          className={`flex-1 py-3 px-4 rounded-md text-sm font-medium transition-all duration-200 ${
                            accountType === 'personal'
                              ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                              : 'text-white/70 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center justify-center">
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            Personal Account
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <input
                          type="text"
                          required
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="w-full px-5 py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-lg"
                          placeholder="First Name"
                        />
                      </div>
                      <div>
                        <input
                          type="text"
                          required
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="w-full px-5 py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-lg"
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
                          className="w-full px-5 py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-lg"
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
                          className="w-full px-5 py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-lg"
                          placeholder="Organization Description (optional)"
                        />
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
                    className="w-full px-5 py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-lg"
                    placeholder="Email Address"
                  />
                </div>

                <div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-5 py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-lg"
                    placeholder="Password"
                  />
                </div>

                {!isLogin && (
                  <div>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-5 py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm text-lg"
                      placeholder="Confirm Password"
                    />
                  </div>
                )}

                {isLogin && (
                  <div className="flex items-center justify-between text-sm">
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
                    <a href="#" className="font-medium text-blue-400 hover:text-blue-300 transition-colors">
                      Forgot password?
                    </a>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed backdrop-blur-sm"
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

                {isLogin && (
                  <>
                    <div className="relative my-6">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-white/20"></div>
                      </div>
                      <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-transparent text-white/70">or continue with</span>
                      </div>
                    </div>

                    <GoogleSignInButton
                      onSuccess={handleGoogleSignInSuccess}
                      onError={handleGoogleSignInError}
                      disabled={loading}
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