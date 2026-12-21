import { create } from 'zustand'
import { apiUrl } from '../config/api'

export interface AuthUser {
  id: number
  name: string
  email: string
  plan: string
  plan_details?: {
    name: string
    slug: string
    sites_limit: number
    published_sites_count: number
    can_publish_more: boolean
    remove_branding: boolean
    custom_domains_allowed: boolean
    priority_support: boolean
    features: string[]
  }
  ai_credits_used: number
  ai_credits_limit: number
  credits_remaining: number
}

interface AuthState {
  user: AuthUser | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null

  // Actions
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; message?: string }>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
  refreshUserCredits: () => Promise<void>
  clearError: () => void
}

const STORAGE_KEY_TOKEN = 'site_builder_token'
const STORAGE_KEY_USER = 'site_builder_user'

export const useAuthStore = create<AuthState>((set, get) => {
  // Initialize from localStorage if present
  const initialToken = localStorage.getItem(STORAGE_KEY_TOKEN)
  let initialUser: AuthUser | null = null
  try {
    const rawUser = localStorage.getItem(STORAGE_KEY_USER)
    if (rawUser) {
      initialUser = JSON.parse(rawUser)
    }
  } catch {
    // ignore parse error
  }

  return {
    user: initialUser,
    token: initialToken,
    isAuthenticated: !!initialToken && !!initialUser,
    isLoading: false,
    error: null,

    clearError: () => set({ error: null }),

    login: async (email, password) => {
      set({ isLoading: true, error: null })
      try {
        const res = await fetch(apiUrl('/api/auth/login'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ email, password }),
        })

        const data = await res.json()

        if (res.ok && data.success && data.token && data.user) {
          localStorage.setItem(STORAGE_KEY_TOKEN, data.token)
          localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(data.user))
          set({
            token: data.token,
            user: data.user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          })
          return { success: true, message: data.message }
        }

        const errMsg = data.message || 'Login failed. Please check your credentials.'
        set({ error: errMsg, isLoading: false })
        return { success: false, message: errMsg }
      } catch {
        const errMsg = 'Could not connect to authentication server.'
        set({ error: errMsg, isLoading: false })
        return { success: false, message: errMsg }
      }
    },

    register: async (name, email, password) => {
      set({ isLoading: true, error: null })
      try {
        const res = await fetch(apiUrl('/api/auth/register'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ name, email, password }),
        })

        const data = await res.json()

        if (res.ok && data.success && data.token && data.user) {
          localStorage.setItem(STORAGE_KEY_TOKEN, data.token)
          localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(data.user))
          set({
            token: data.token,
            user: data.user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          })
          return { success: true, message: data.message }
        }

        const errMsg =
          data.errors?.email?.[0] ||
          data.errors?.password?.[0] ||
          data.message ||
          'Registration failed.'
        set({ error: errMsg, isLoading: false })
        return { success: false, message: errMsg }
      } catch {
        const errMsg = 'Could not connect to authentication server.'
        set({ error: errMsg, isLoading: false })
        return { success: false, message: errMsg }
      }
    },

    logout: async () => {
      const { token } = get()
      if (token) {
        try {
          await fetch(apiUrl('/api/auth/logout'), {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/json',
            },
          })
        } catch {
          // Ignore network errors on logout
        }
      }

      localStorage.removeItem(STORAGE_KEY_TOKEN)
      localStorage.removeItem(STORAGE_KEY_USER)
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        error: null,
      })
    },

    checkAuth: async () => {
      const { token } = get()
      if (!token) return

      try {
        const res = await fetch(apiUrl('/api/auth/me'), {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        })

        if (res.ok) {
          const data = await res.json()
          if (data.user) {
            localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(data.user))
            set({ user: data.user, isAuthenticated: true })
          }
        } else {
          // Token expired or revoked
          localStorage.removeItem(STORAGE_KEY_TOKEN)
          localStorage.removeItem(STORAGE_KEY_USER)
          set({ user: null, token: null, isAuthenticated: false })
        }
      } catch {
        // Keep offline cached user
      }
    },

    refreshUserCredits: async () => {
      const { token } = get()
      if (!token) return

      try {
        const res = await fetch(apiUrl('/api/auth/me'), {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        })

        if (res.ok) {
          const data = await res.json()
          if (data.user) {
            localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(data.user))
            set({ user: data.user })
          }
        }
      } catch {
        // Ignore
      }
    },
  }
})

