import { Eye, EyeOff, Loader2, Lock, Mail, User, X } from 'lucide-react'
import { useState } from 'react'
import { useAuthStore } from '../store/authStore'
import { ToaststickLogo } from './ToaststickLogo'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  initialMode?: 'login' | 'register'
  onSuccess?: () => void
}

export function AuthModal({ isOpen, onClose, initialMode = 'login', onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const { login, register, isLoading } = useAuthStore()

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)

    if (!email.trim() || !password.trim()) {
      setLocalError('Please enter both email and password.')
      return
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setLocalError('Please enter your full name.')
        return
      }
      if (password.length < 6) {
        setLocalError('Password must be at least 6 characters.')
        return
      }

      const res = await register(name, email, password)
      if (res.success) {
        onClose()
        onSuccess?.()
      } else {
        setLocalError(res.message || 'Registration failed.')
      }
    } else {
      const res = await login(email, password)
      if (res.success) {
        onClose()
        onSuccess?.()
      } else {
        setLocalError(res.message || 'Invalid email or password.')
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 select-none">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative border border-zinc-100 overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-700 p-1 rounded-full transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Brand / Header */}
        <div className="text-center mb-5">
          <div className="flex items-center justify-center mb-3">
            <ToaststickLogo variant="full" height={28} />
          </div>
          <h2 className="text-lg font-bold text-zinc-900 tracking-tight">
            {mode === 'login' ? 'Welcome Back to Toaststick' : 'Create Your Free Toaststick Account'}
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            {mode === 'login'
              ? 'Log in to access your sites, analytics, and AI credits.'
              : 'Unlock 10 free AI credits, save your drafts, and publish instantly.'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-zinc-100 p-1 rounded-xl mb-4 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setLocalError(null)
            }}
            className={`flex-1 py-1.5 rounded-lg transition cursor-pointer ${
              mode === 'login' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register')
              setLocalError(null)
            }}
            className={`flex-1 py-1.5 rounded-lg transition cursor-pointer flex items-center justify-center gap-1 ${
              mode === 'register' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <span>Sign Up</span>
            <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.2 rounded-full font-bold">10 Free</span>
          </button>
        </div>

        {/* Error Alert */}
        {localError && (
          <div className="mb-4 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-medium">
            {localError}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {mode === 'register' && (
            <div>
              <label className="block font-medium text-zinc-700 mb-1">Your Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs text-zinc-800 placeholder-zinc-400"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block font-medium text-zinc-700 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs text-zinc-800 placeholder-zinc-400"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-zinc-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 6 characters' : '••••••••'}
                className="w-full pl-9 pr-9 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs text-zinc-800 placeholder-zinc-400"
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

          {/* Perks Banner for Registration */}
          {mode === 'register' && (
            <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-100 text-blue-900 text-[11px] leading-relaxed">
              <span className="font-bold">✨ Included Free:</span> 10 Monthly AI design turns, custom subdomain, pure
              static hosting, and unlimited leads inbox.
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-semibold shadow-md shadow-blue-500/20 transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer mt-4"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{mode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
              </>
            ) : (
              <span>{mode === 'login' ? 'Sign In to Studio' : 'Create Free Account →'}</span>
            )}
          </button>
        </form>

        {/* Footer switcher link */}
        <div className="mt-4 pt-3 border-t border-zinc-100 text-center text-[11px] text-zinc-500">
          {mode === 'login' ? (
            <span>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register')
                  setLocalError(null)
                }}
                className="text-blue-600 hover:text-blue-700 font-semibold cursor-pointer underline"
              >
                Sign up free (10 credits)
              </button>
            </span>
          ) : (
            <span>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login')
                  setLocalError(null)
                }}
                className="text-blue-600 hover:text-blue-700 font-semibold cursor-pointer underline"
              >
                Sign in
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

