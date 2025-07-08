'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { stripeService } from '@/lib/api/services/stripe.service'

export default function SubscriptionCheckout() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [userDetails, setUserDetails] = useState<any>(null)
  const [isPersonalAccount, setIsPersonalAccount] = useState(false)
  const [organizationName, setOrganizationName] = useState('')
  const [showPromoCode, setShowPromoCode] = useState(false)
  const [promoCode, setPromoCode] = useState('')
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
    
    if (!isPersonal && currentUser?.organization?.name) {
      setOrganizationName(currentUser.organization.name)
    }
  }, [router])

  const handleSubscription = async () => {
    setLoading(true)
    setError('')

    try {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
      const successUrl = `${baseUrl}/dashboard?subscription=success`
      const cancelUrl = `${baseUrl}/subscription-checkout?cancelled=true`

      let session;

      if (isPersonalAccount) {
        session = await stripeService.createIndividualCheckout({
          successUrl,
          cancelUrl
        })
      } else {
        if (!organizationName.trim()) {
          setError('Organization name is required')
          return
        }

        session = await stripeService.createOrganizationCheckout({
          organizationName: organizationName.trim(),
          successUrl,
          cancelUrl
        })
      }

      if (session.url) {
        window.location.href = session.url
      } else {
        setError('Failed to create checkout session')
      }
    } catch (err: any) {
      console.error('Subscription error:', err)
      setError(err.message || 'Failed to start subscription process')
    } finally {
      setLoading(false)
    }
  }

  const handleSkipForNow = () => {
    router.push('/dashboard')
  }

  if (!userDetails) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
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
        <div className="max-w-2xl w-full">
          <div className="backdrop-blur-lg bg-white/10 rounded-2xl shadow-2xl border border-white/20 p-8">
            
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-400 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">
                Welcome, {userDetails.firstName}!
              </h1>
              <p className="text-white/70 text-lg">
                Let's set up your {isPersonalAccount ? 'individual' : 'organization'} subscription
              </p>
            </div>

            {error && (
              <div className="bg-red-500/20 border border-red-400/50 text-red-100 px-4 py-3 rounded-lg text-sm backdrop-blur-sm mb-6">
                {error}
              </div>
            )}

            <div className="space-y-6">
              
              <div className="backdrop-blur-lg bg-white/5 rounded-xl border border-white/20 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">
                      {isPersonalAccount ? 'Individual Plan' : 'Organization Owner Plan'}
                    </h3>
                    <p className="text-white/70">
                      {isPersonalAccount 
                        ? 'Perfect for personal use and freelancers'
                        : 'Manage your team and organization'
                      }
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-white">
                      ${isPersonalAccount ? '19' : '29'}
                      <span className="text-lg font-normal text-white/70">/month</span>
                    </div>
                    {isPersonalAccount && (
                      <div className="text-sm text-green-300 mt-1">
                        50% off with promo code
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <ul className="space-y-3">
                    <li className="flex items-center text-white/80">
                      <svg className="w-4 h-4 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Full AI Modules Access
                    </li>
                    <li className="flex items-center text-white/80">
                      <svg className="w-4 h-4 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Complete ZipTasks Suite
                    </li>
                    <li className="flex items-center text-white/80">
                      <svg className="w-4 h-4 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Priority Support
                    </li>
                  </ul>
                  <ul className="space-y-3">
                    <li className="flex items-center text-white/80">
                      <svg className="w-4 h-4 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Advanced Analytics
                    </li>
                    {!isPersonalAccount && (
                      <>
                        <li className="flex items-center text-white/80">
                          <svg className="w-4 h-4 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Team Management
                        </li>
                        <li className="flex items-center text-white/80">
                          <svg className="w-4 h-4 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Purchase Team Seats
                        </li>
                      </>
                    )}
                  </ul>
                </div>

                {!isPersonalAccount && (
                  <div className="mb-6">
                    <label className="block text-white/80 text-sm font-medium mb-2">
                      Organization Name
                    </label>
                    <input
                      type="text"
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm"
                      placeholder="Enter your organization name"
                    />
                  </div>
                )}

                {isPersonalAccount && (
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <label className="block text-white/80 text-sm font-medium">
                        Promo Code (Optional)
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPromoCode(!showPromoCode)}
                        className="text-blue-400 hover:text-blue-300 text-sm"
                      >
                        {showPromoCode ? 'Hide' : 'Have a promo code?'}
                      </button>
                    </div>
                    
                    {showPromoCode && (
                      <div className="flex gap-3">
                        <input
                          type="text"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                          className="flex-1 px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent backdrop-blur-sm"
                          placeholder="Enter promo code (e.g., INDIVIDUAL50)"
                        />
                        <button
                          type="button"
                          onClick={() => setPromoCode('INDIVIDUAL50')}
                          className="px-4 py-3 bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg border border-green-400/50 transition-colors text-sm"
                        >
                          Apply 50% OFF
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {!isPersonalAccount && (
                <div className="backdrop-blur-lg bg-white/5 rounded-xl border border-white/20 p-6">
                  <h4 className="text-lg font-semibold text-white mb-3">After Setup</h4>
                  <p className="text-white/70 text-sm mb-4">
                    Once your organization subscription is active, you'll be able to:
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="flex items-center text-white/70 text-sm">
                      <svg className="w-4 h-4 text-blue-400 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                      </svg>
                      Purchase Advanced seats ($29/mo)
                    </div>
                    <div className="flex items-center text-white/70 text-sm">
                      <svg className="w-4 h-4 text-blue-400 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      Purchase Limited seats ($15/mo)
                    </div>
                    <div className="flex items-center text-white/70 text-sm">
                      <svg className="w-4 h-4 text-blue-400 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                      </svg>
                      Assign seats to team members
                    </div>
                    <div className="flex items-center text-white/70 text-sm">
                      <svg className="w-4 h-4 text-blue-400 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 00-2-2z" />
                      </svg>
                      Manage organization settings
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={handleSubscription}
                  disabled={loading || (!isPersonalAccount && !organizationName.trim())}
                  className="flex-1 py-4 px-6 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Setting up subscription...
                    </div>
                  ) : (
                    `Start ${isPersonalAccount ? 'Individual' : 'Organization'} Subscription`
                  )}
                </button>
                
                <button
                  onClick={handleSkipForNow}
                  disabled={loading}
                  className="flex-1 sm:flex-none sm:px-8 py-4 border border-white/30 hover:bg-white/10 text-white font-semibold rounded-lg transition-all duration-200 disabled:opacity-50"
                >
                  Skip for Now
                </button>
              </div>

              <div className="text-center text-white/60 text-sm">
                <p>
                  You can always upgrade or change your subscription later in your dashboard.
                </p>
                <p className="mt-2">
                  <span className="text-white/80">💳</span> Secure payment powered by Stripe
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}