import { Check, Loader2, Sparkles, X, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { apiUrl } from '../config/api'
import { useAuthStore } from '../store/authStore'

export interface PlanItem {
  id: number
  slug: string
  name: string
  description: string
  price_monthly: number
  price_yearly: number
  ai_credits_monthly: number
  sites_limit: number
  custom_domains_allowed: boolean
  remove_branding: boolean
  priority_support: boolean
  features: string[]
  is_featured: boolean
}

interface PricingModalProps {
  isOpen: boolean
  onClose: () => void
  onOpenAuth?: (mode: 'login' | 'register') => void
}

export function PricingModal({ isOpen, onClose, onOpenAuth }: PricingModalProps) {
  const { user, token, isAuthenticated } = useAuthStore()
  const [plans, setPlans] = useState<PlanItem[]>([])
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly')
  const [isLoading, setIsLoading] = useState(true)
  const [checkoutSlug, setCheckoutSlug] = useState<string | null>(null)
  const [stripeStatus, setStripeStatus] = useState<{ enabled: boolean; mode: string }>({
    enabled: false,
    mode: 'test',
  })
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      fetchPlans()
      fetchStripeConfig()
    }
  }, [isOpen])

  // Keyboard Escape key handler to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
    }
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  const fetchPlans = async () => {
    setIsLoading(true)
    try {
      const res = await fetch(apiUrl('/api/plans'))
      if (res.ok) {
        const data = await res.json()
        if (data.success && data.plans) {
          setPlans(data.plans)
        }
      }
    } catch {
      // Offline fallback
    } finally {
      setIsLoading(false)
    }
  }

  const fetchStripeConfig = async () => {
    try {
      const res = await fetch(apiUrl('/api/stripe/config'))
      if (res.ok) {
        const data = await res.json()
        if (data.success && data.stripe) {
          setStripeStatus({
            enabled: Boolean(data.stripe.enabled),
            mode: data.stripe.mode || 'test',
          })
        }
      }
    } catch {
      // Ignore network errors
    }
  }

  if (!isOpen) return null

  const handleSelectPlan = async (plan: PlanItem) => {
    if (!isAuthenticated) {
      onClose()
      onOpenAuth?.('register')
      return
    }

    if (user?.plan === plan.slug) {
      return
    }

    if (!stripeStatus.enabled) {
      setNotice(
        'Stripe checkout is currently paused by the administrator. Please check back soon or enable Stripe in Admin Panel.'
      )
      return
    }

    setCheckoutSlug(plan.slug)
    setNotice(null)

    try {
      const res = await fetch(apiUrl('/api/stripe/checkout'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          plan_slug: plan.slug,
          billing_cycle: billingCycle,
          return_url: window.location.origin,
        }),
      })

      const data = await res.json()
      if (res.ok && data.success && data.checkout_url) {
        window.location.href = data.checkout_url
        return
      }

      setNotice(data.message || 'Unable to start Stripe checkout. Please try again.')
    } catch {
      setNotice('Network error while connecting to Stripe checkout.')
    } finally {
      setCheckoutSlug(null)
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-6 animate-in fade-in duration-150 select-none"
    >
      <div className="min-h-full flex items-center justify-center py-4 sm:py-8">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl p-6 sm:p-8 relative border border-zinc-100 text-left">
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-500 hover:text-zinc-900 flex items-center justify-center transition cursor-pointer z-20 shadow-xs"
            title="Close (Esc)"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>

          {/* Header */}
          <div className="text-center max-w-xl mx-auto mb-8 pt-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/60 text-blue-700 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Simple, Transparent Pricing</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight">
              Supercharge Your Web Creation
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 mt-2">
              Build lightning-fast websites with pure static HTML, unlimited leads, and AI superpowers.
            </p>

            {/* Billing Toggle */}
            <div className="flex items-center justify-center gap-3 mt-6">
              <span
                className={`text-xs font-semibold ${billingCycle === 'monthly' ? 'text-zinc-900' : 'text-zinc-400'}`}
              >
                Monthly
              </span>
              <button
                type="button"
                onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
                className="w-12 h-6 rounded-full bg-zinc-900 p-1 transition cursor-pointer relative"
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    billingCycle === 'yearly' ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
              <span
                className={`text-xs font-semibold flex items-center gap-1.5 ${
                  billingCycle === 'yearly' ? 'text-zinc-900' : 'text-zinc-400'
                }`}
              >
                <span>Yearly</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                  Save 20%
                </span>
              </span>
            </div>
          </div>

          {notice && (
            <div className="mb-6 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium text-center animate-in fade-in">
              {notice}
            </div>
          )}

          {/* Pricing Cards Grid */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
              <Loader2 className="w-8 h-8 animate-spin mb-2" />
              <span className="text-xs font-medium">Loading plans...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {plans.map((plan) => {
                const isCurrent = user?.plan === plan.slug
                const price = billingCycle === 'yearly' ? plan.price_yearly : plan.price_monthly
                const isPopular = plan.is_featured

                return (
                  <div
                    key={plan.id}
                    className={`relative rounded-3xl p-6 flex flex-col justify-between transition-all duration-200 ${
                      isPopular
                        ? 'border-2 border-blue-600 bg-white shadow-xl shadow-blue-500/10 -translate-y-1'
                        : 'border border-zinc-200/90 bg-zinc-50/50 hover:bg-white hover:border-zinc-300'
                    }`}
                  >
                    {/* Most Popular Ribbon */}
                    {isPopular && (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] font-bold tracking-wider uppercase shadow-md shadow-blue-500/20">
                        Most Popular
                      </div>
                    )}

                    <div>
                      {/* Plan Header */}
                      <div className="mb-4">
                        <h3 className="font-bold text-lg text-zinc-900">{plan.name}</h3>
                        <p className="text-xs text-zinc-500 mt-1 min-h-[32px]">{plan.description}</p>
                      </div>

                      {/* Price */}
                      <div className="mb-5 pb-4 border-b border-zinc-100">
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl sm:text-4xl font-extrabold text-zinc-900">${price}</span>
                          <span className="text-xs text-zinc-400 font-medium">
                            /{billingCycle === 'yearly' ? 'year' : 'month'}
                          </span>
                        </div>
                        {billingCycle === 'yearly' && plan.price_monthly > 0 && (
                          <span className="text-[11px] text-emerald-600 font-semibold block mt-1">
                            ${(plan.price_yearly / 12).toFixed(2)}/mo billed annually
                          </span>
                        )}
                      </div>

                      {/* Quick Stats Badges */}
                      <div className="flex items-center gap-1.5 mb-5 text-[11px] font-semibold">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 flex items-center gap-1 shrink-0">
                          <Sparkles className="w-3 h-3 text-blue-600" />
                          {plan.ai_credits_monthly} Prompts/mo
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-700 shrink-0">
                          {plan.sites_limit} {plan.sites_limit === 1 ? 'Live Site' : 'Live Sites'}
                        </span>
                      </div>

                      {/* Dynamic Bullet Points */}
                      <div className="space-y-2.5 text-xs text-zinc-600 mb-8">
                        {plan.features.map((feat, idx) => (
                          <div key={idx} className="flex items-start gap-2">
                            <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </div>
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action Button */}
                    <div>
                      {isCurrent ? (
                        <button
                          disabled
                          className="w-full py-2.5 rounded-xl bg-zinc-100 text-zinc-500 font-semibold text-xs text-center cursor-default border border-zinc-200"
                        >
                          ✓ Current Plan
                        </button>
                      ) : (
                        <button
                          onClick={() => handleSelectPlan(plan)}
                          className={`w-full py-2.5 rounded-xl font-semibold text-xs text-center transition active:scale-95 cursor-pointer shadow-md ${
                            isPopular
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-blue-500/20'
                              : 'bg-zinc-900 hover:bg-black text-white shadow-zinc-900/10'
                          }`}
                        >
                          {checkoutSlug === plan.slug
                            ? 'Redirecting to Stripe...'
                            : !isAuthenticated
                            ? plan.price_monthly === 0
                              ? 'Get Started Free'
                              : `Choose ${plan.name}`
                            : plan.price_monthly === 0
                              ? 'Switch to Free'
                              : `Upgrade to ${plan.name} →`}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Footer Guarantee Strip */}
          <div className="mt-8 pt-6 border-t border-zinc-100 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-400 gap-3">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                Instant activation
              </span>
              <span>•</span>
              <span>Cancel or change plans anytime</span>
              <span>•</span>
              <span>Zero hidden fees</span>
            </div>

            <div className="text-[11px] text-zinc-400">
              Need high-volume Enterprise or custom quotas? Contact support.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
