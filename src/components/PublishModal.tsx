import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  LayoutGrid,
  Loader2,
  Lock,
  Mail,
  Rocket,
  Sparkles,
  User as UserIcon,
  X,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { compileSiteToFiles, compileToStaticHTML } from '../compiler'
import { apiUrl } from '../config/api'
import { useAuthStore } from '../store/authStore'
import { useEditorStore } from '../store/editorStore'
import { ToaststickLogo } from './ToaststickLogo'

interface PublishModalProps {
  isOpen: boolean
  onClose: () => void
  onNavigateDashboard?: () => void
  onOpenPricing?: () => void
}

export function PublishModal({ isOpen, onClose, onNavigateDashboard, onOpenPricing }: PublishModalProps) {
  const { doc, activeSiteSlug } = useEditorStore()
  const { user, token, isAuthenticated, login, register, refreshUserCredits } = useAuthStore()

  // Generate a clean default subdomain from the active site slug or site title
  const defaultSlug = activeSiteSlug || (doc.title
    ? doc.title
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'my-site'
    : 'my-site')

  const [subdomain, setSubdomain] = useState(defaultSlug)
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register')

  // Auth fields for guest
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Status & states
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isPlanLimitReached, setIsPlanLimitReached] = useState(false)
  const [copied, setCopied] = useState(false)

  if (!isOpen) return null

  const handleCopyUrl = () => {
    if (publishedUrl) {
      navigator.clipboard.writeText(publishedUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setErrorMsg(null)
    setStatusMessage('Preparing site...')

    try {
      let activeToken = token
      let activeEmail = user?.email

      // 1. If not authenticated, register or login first in the same click!
      if (!isAuthenticated || !activeToken) {
        if (!email.trim() || !password.trim()) {
          setErrorMsg('Please enter both your email and password.')
          setIsSubmitting(false)
          return
        }

        if (authMode === 'register') {
          if (!name.trim()) {
            setErrorMsg('Please provide your name.')
            setIsSubmitting(false)
            return
          }
          if (password.length < 6) {
            setErrorMsg('Password must be at least 6 characters.')
            setIsSubmitting(false)
            return
          }

          setStatusMessage('Creating your account & assigning 10 credits...')
          const regRes = await register(name, email, password)
          if (!regRes.success) {
            setErrorMsg(regRes.message || 'Could not create account.')
            setIsSubmitting(false)
            return
          }
        } else {
          setStatusMessage('Signing into your account...')
          const logRes = await login(email, password)
          if (!logRes.success) {
            setErrorMsg(logRes.message || 'Invalid email or password.')
            setIsSubmitting(false)
            return
          }
        }

        // Retrieve freshly stored token and user
        activeToken = useAuthStore.getState().token
        activeEmail = useAuthStore.getState().user?.email
      }

      // 2. Compile site & deploy to disk
      setStatusMessage('Compiling static HTML & deploying to edge disk...')
      const currentUser = useAuthStore.getState().user
      const showBranding = !currentUser?.plan_details?.remove_branding
      const html = compileToStaticHTML(doc, subdomain, { showBranding })
      const pages = compileSiteToFiles(doc, subdomain, { showBranding })
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }
      if (activeToken) {
        headers['Authorization'] = `Bearer ${activeToken}`
      }

      const res = await fetch(apiUrl('/api/publish'), {
        method: 'POST',
        headers,
        body: JSON.stringify({
          slug: subdomain,
          doc,
          html,
          pages,
          email: activeEmail,
        }),
      })

      const data = await res.json()

      if (res.ok && data.success) {
        setPublishedUrl(data.url)
        setIsPlanLimitReached(false)
        refreshUserCredits()
      } else {
        if (data.code === 'PLAN_LIMIT_REACHED') {
          setIsPlanLimitReached(true)
        }
        setErrorMsg(data.message || 'Publishing failed. That address might already be taken.')
      }
    } catch {
      setErrorMsg('Could not connect to API server. Please check your backend connection.')
    } finally {
      setIsSubmitting(false)
      setStatusMessage('')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 select-none">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-7 relative border border-zinc-100 overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-zinc-400 hover:text-zinc-700 p-1.5 rounded-full transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {!publishedUrl ? (
          <div>
            {/* Header */}
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-zinc-900 text-white flex items-center justify-center shadow-md shadow-zinc-900/10 shrink-0 p-1.5">
                <ToaststickLogo variant="mark" height={22} color="#ffffff" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900 tracking-tight">Publish to Toaststick CDN</h2>
                <p className="text-xs text-zinc-500">
                  {isAuthenticated
                    ? 'Deploy your site instantly to our high-speed global static edge.'
                    : 'Choose your address and claim your free account to go live.'}
                </p>
              </div>
            </div>

            {isPlanLimitReached ? (
              <div className="p-4 mb-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col gap-2.5 animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center shrink-0 text-amber-700 mt-0.5">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-amber-950">Website Publishing Quota Reached</p>
                    <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">{errorMsg}</p>
                  </div>
                </div>
                {onOpenPricing && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      onOpenPricing()
                    }}
                    className="self-start flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold text-xs transition cursor-pointer shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Upgrade Plan Now</span>
                  </button>
                )}
              </div>
            ) : errorMsg ? (
              <div className="p-3 mb-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-medium leading-relaxed">
                {errorMsg}
              </div>
            ) : null}

            <form onSubmit={handlePublishSubmit} className="space-y-4 text-xs">
              {/* Step 1: Subdomain Input */}
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-zinc-500" />
                  <span>1. Choose Your Free Address</span>
                </label>
                <div className="flex items-center rounded-xl border border-zinc-200 overflow-hidden focus-within:border-zinc-900 focus-within:ring-2 focus-within:ring-zinc-900/10 transition bg-zinc-50/50">
                  <span className="pl-3.5 text-zinc-400 font-mono text-xs">https://</span>
                  <input
                    type="text"
                    value={subdomain}
                    onChange={(e) => setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    className="p-2.5 flex-1 outline-none font-mono font-semibold text-zinc-800 text-xs bg-transparent"
                    placeholder="my-cool-site"
                    required
                  />
                  <span className="bg-zinc-100 px-3.5 py-2.5 text-zinc-500 font-medium border-l border-zinc-200 text-xs">
                    .yourdomain.page
                  </span>
                </div>
              </div>

              {/* Step 2: Account Binding */}
              {isAuthenticated && user ? (
                <div>
                  <label className="block font-semibold text-zinc-700 mb-1.5 flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5 text-zinc-500" />
                    <span>2. Publishing Account</span>
                  </label>
                  <div className="p-3.5 rounded-2xl bg-blue-50/80 border border-blue-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0 text-xs">
                          {user.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-blue-900 flex items-center gap-1">
                            <span>{user.name}</span>
                            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 inline" />
                          </div>
                          <div className="text-[11px] text-blue-700">{user.email}</div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-blue-200/60 text-blue-800 text-[10px] font-bold uppercase tracking-wider">
                        {user.plan_details?.name ?? `${user.plan} Tier`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-blue-100 text-[11px] text-blue-800">
                      <span>Published Sites: <strong>{user.plan_details?.published_sites_count ?? 1} / {user.plan_details?.sites_limit ?? 1}</strong></span>
                      <span className="font-medium">
                        {user.plan_details?.remove_branding ? '✨ Branding Removed' : '⚡ "Made with Builder" Badge'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="pt-1">
                  <label className="block font-semibold text-zinc-700 mb-1.5 flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5 text-zinc-500" />
                    <span>2. Claim Your Site & Account</span>
                  </label>

                  <div className="border border-zinc-200 rounded-2xl p-4 bg-zinc-50/40 space-y-3">
                    {/* Tab Switcher */}
                    <div className="flex bg-zinc-100 p-1 rounded-xl text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('register')
                          setErrorMsg(null)
                        }}
                        className={`flex-1 py-1.5 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                          authMode === 'register'
                            ? 'bg-white text-zinc-900 shadow-xs'
                            : 'text-zinc-500 hover:text-zinc-800'
                        }`}
                      >
                        <span>Create Account</span>
                        <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.2 rounded-full font-bold">
                          10 Free
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('login')
                          setErrorMsg(null)
                        }}
                        className={`flex-1 py-1.5 rounded-lg transition cursor-pointer ${
                          authMode === 'login'
                            ? 'bg-white text-zinc-900 shadow-xs'
                            : 'text-zinc-500 hover:text-zinc-800'
                        }`}
                      >
                        I have an account
                      </button>
                    </div>

                    {authMode === 'register' && (
                      <div>
                        <label className="block font-medium text-zinc-600 mb-1">Your Full Name</label>
                        <div className="relative">
                          <UserIcon className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Alex Morgan"
                            className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 text-xs text-zinc-800 bg-white"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block font-medium text-zinc-600 mb-1">Email Address</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 text-xs text-zinc-800 bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-medium text-zinc-600 mb-1">Password</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={authMode === 'register' ? 'Minimum 6 characters' : '••••••••'}
                          className="w-full pl-9 pr-9 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 text-xs text-zinc-800 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-2.5 text-zinc-400 hover:text-zinc-600 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {authMode === 'register' && (
                      <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-100 text-blue-900 text-[11px] leading-relaxed">
                        <span className="font-bold">🎁 Included:</span> 10 Free AI design credits, saved draft in
                        dashboard, and unlimited leads inbox.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Big Unified Action Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-2xl bg-zinc-900 hover:bg-black text-white font-semibold transition cursor-pointer shadow-lg shadow-zinc-900/20 disabled:opacity-50 active:scale-95 text-xs mt-3"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{statusMessage || 'Deploying site...'}</span>
                  </>
                ) : (
                  <>
                    <Rocket className="w-4 h-4" />
                    <span>
                      {isAuthenticated
                        ? 'Publish Live Now →'
                        : authMode === 'register'
                          ? 'Create Account & Publish Live 🚀'
                          : 'Log In & Publish Live 🚀'}
                    </span>
                  </>
                )}
              </button>

              <p className="text-[10px] text-zinc-400 text-center">
                Pure static HTML • Lighthouse 100 performance • Zero runtime JS
              </p>
            </form>
          </div>
        ) : (
          /* Step 3: Celebration / Success Screen */
          <div className="text-center py-5 space-y-4">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto shadow-md shadow-emerald-500/10">
              <Sparkles className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-zinc-900 tracking-tight">Your Website is Live! 🎉</h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto leading-relaxed">
                Compiled to pure static HTML on disk and securely saved to your account in PostgreSQL.
              </p>
            </div>

            {/* Live URL Card */}
            <div className="p-3.5 bg-zinc-50 rounded-2xl border border-zinc-200/90 flex items-center justify-between gap-3 text-left">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Live URL</span>
                <a
                  href={publishedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-xs text-blue-600 hover:underline truncate block font-medium"
                >
                  {publishedUrl}
                </a>
              </div>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100 transition text-xs font-semibold shrink-0 cursor-pointer shadow-xs active:scale-95"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-zinc-500" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <a
                href={publishedUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 bg-zinc-900 hover:bg-black text-white rounded-xl text-xs font-semibold shadow-md shadow-zinc-900/10 transition active:scale-95 cursor-pointer"
              >
                <span>Visit Live Site</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              {onNavigateDashboard && (
                <button
                  type="button"
                  onClick={() => {
                    setPublishedUrl(null)
                    onNavigateDashboard()
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-4 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-xl text-xs font-semibold transition active:scale-95 cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Go to Dashboard</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setPublishedUrl(null)
                  onClose()
                }}
                className="py-2.5 px-4 border border-zinc-200 hover:bg-zinc-50 text-zinc-600 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
