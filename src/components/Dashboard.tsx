import {
  ArrowLeft,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Inbox,
  LayoutGrid,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Plus,
  Sparkles,
  SquarePen,
  Trash2,
  User as UserIcon,
  Zap,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { apiUrl } from '../config/api'
import { useAuthStore } from '../store/authStore'
import type { DocumentAST } from '../types/schema'
import { ToaststickLogo } from './ToaststickLogo'

export interface SiteItem {
  id: number
  name: string
  slug: string
  status: 'published' | 'draft'
  published_at: string | null
  updated_at: string
  live_url: string | null
  form_submissions_count: number
  doc: DocumentAST
}

export interface LeadItem {
  id: number
  site_name: string
  site_slug: string
  data: Record<string, any>
  created_at: string
}

interface DashboardProps {
  onOpenEditor: (doc?: DocumentAST, siteId?: number | null, siteSlug?: string | null) => void
  onOpenAuth: (mode?: 'login' | 'register') => void
  onOpenPricing?: () => void
  onOpenTemplates?: () => void
}

export function Dashboard({ onOpenEditor, onOpenAuth, onOpenPricing, onOpenTemplates }: DashboardProps) {
  const { user, token, isAuthenticated, logout } = useAuthStore()
  const [activeTab, setActiveTab] = useState<'sites' | 'leads'>('sites')
  const [sites, setSites] = useState<SiteItem[]>([])
  const [leads, setLeads] = useState<LeadItem[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null)

  const loadData = async () => {
    setLoading(true)
    try {
      const headers: Record<string, string> = { Accept: 'application/json' }
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
      const sitesUrl = user?.email
        ? apiUrl(`/api/sites?email=${encodeURIComponent(user.email)}`)
        : apiUrl('/api/sites')

      const [sitesRes, leadsRes] = await Promise.all([
        fetch(sitesUrl, { headers }),
        fetch(apiUrl('/api/leads'), { headers }),
      ])
      const sitesData = await sitesRes.json()
      const leadsData = await leadsRes.json()

      if (sitesData.success) setSites(sitesData.sites)
      if (leadsData.success) setLeads(leadsData.leads)
    } catch (e) {
      console.error('Failed to load dashboard data', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [isAuthenticated, user?.email])

  const handleCreateNew = async () => {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const res = await fetch(apiUrl('/api/sites'), {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'Untitled Project' }),
      })
      const data = await res.json()
      if (data.success && data.site) {
        onOpenEditor(data.site.draft_json, data.site.id, data.site.slug)
      }
    } catch {
      onOpenEditor()
    }
  }

  const handleDuplicate = async (siteId: number) => {
    setActionLoadingId(siteId)
    try {
      const headers: Record<string, string> = { Accept: 'application/json' }
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
      await fetch(apiUrl(`/api/sites/${siteId}/duplicate`), {
        method: 'POST',
        headers,
      })
      await loadData()
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleDelete = async (siteId: number) => {
    if (!confirm('Are you sure you want to delete this site?')) return
    setActionLoadingId(siteId)
    try {
      const headers: Record<string, string> = { Accept: 'application/json' }
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
      await fetch(apiUrl(`/api/sites/${siteId}`), {
        method: 'DELETE',
        headers,
      })
      await loadData()
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleDownloadZip = (siteId: number) => {
    window.open(apiUrl(`/api/sites/${siteId}/download-zip`), '_blank')
  }

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans text-zinc-900 select-none">
      {/* Top Navbar */}
      <header className="h-16 border-b border-zinc-200 bg-white px-8 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-8">
          <div className="flex items-center">
            <ToaststickLogo variant="full" height={26} />
          </div>

          <nav className="flex items-center gap-1 bg-zinc-100 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('sites')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-md transition ${
                activeTab === 'sites'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Sites ({sites.length})
            </button>
            <button
              onClick={() => setActiveTab('leads')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-md transition ${
                activeTab === 'leads'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              Leads ({leads.length})
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onOpenEditor()}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-zinc-200 hover:bg-zinc-100 text-zinc-700 rounded-lg text-xs font-semibold transition cursor-pointer"
            title="Open Canvas Editor"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Studio Editor
          </button>

          {onOpenTemplates && (
            <button
              onClick={onOpenTemplates}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/80 rounded-lg text-xs font-semibold transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              Templates
            </button>
          )}

          <button
            onClick={onOpenTemplates ? onOpenTemplates : handleCreateNew}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-lg text-xs font-semibold shadow-xs transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create New Site
          </button>

          <div className="h-4 w-[1px] bg-zinc-200 mx-1" />

          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              {onOpenPricing && (
                <button
                  onClick={onOpenPricing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/60 font-semibold text-xs transition cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-blue-600" />
                  <span>Upgrade Plan</span>
                </button>
              )}

              <div className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-full border border-zinc-200/60 bg-zinc-50">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-zinc-600 px-1">
                  <Sparkles className="w-3 h-3 text-blue-600" />
                  <span>{user.credits_remaining} Credits</span>
                </div>
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                  {user.name.substring(0, 2).toUpperCase()}
                </div>
              </div>
              <button
                onClick={logout}
                title="Sign out of account"
                className="text-zinc-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition cursor-pointer"
              >
                Log In
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg transition border border-blue-200/60 cursor-pointer"
              >
                <UserIcon className="w-3 h-3" />
                <span>Sign Up</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Body Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-8 py-10">
        {activeTab === 'sites' ? (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Your Websites</h1>
                <p className="text-xs text-zinc-500 mt-1">Manage, edit, export, and track all your published one-page sites.</p>
              </div>

              {isAuthenticated && user && (
                <div className="flex items-center gap-3">
                  <div className="px-3.5 py-1.5 rounded-xl border border-zinc-200/80 bg-white shadow-xs flex items-center gap-2.5 text-xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-semibold text-zinc-800">{user.plan_details?.name ?? `${user.plan.toUpperCase()} Plan`}</span>
                    <span className="text-zinc-300">•</span>
                    <span className="text-zinc-500 font-mono text-[11px]">
                      {sites.filter((s) => s.status === 'published').length} / {user.plan_details?.sites_limit ?? 1} Published
                    </span>
                  </div>

                  {user.plan_details?.remove_branding ? (
                    <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-200/60">
                      ✨ White-label
                    </span>
                  ) : (
                    onOpenPricing && (
                      <button
                        onClick={onOpenPricing}
                        className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-600 hover:text-blue-700 bg-zinc-100 hover:bg-blue-50 px-3 py-1.5 rounded-xl transition cursor-pointer border border-transparent hover:border-blue-200/60"
                        title="Upgrade to remove branding"
                      >
                        <span>Watermark on Free</span>
                        <Zap className="w-3 h-3 text-amber-500" />
                      </button>
                    )
                  )}
                </div>
              )}
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 text-zinc-400">
                <Loader2 className="w-6 h-6 animate-spin mb-2" />
                <span className="text-xs font-medium">Loading your sites...</span>
              </div>
            ) : sites.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-zinc-300 p-12">
                {!isAuthenticated ? (
                  <>
                    <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
                      <Lock className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-bold text-zinc-900">Sign in to view your websites</h3>
                    <p className="text-xs text-zinc-500 mt-1 mb-6 max-w-sm mx-auto">
                      You are currently browsing as a guest. Log in to access your published sites, leads, and analytics, or start a new page as a guest.
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => onOpenAuth('login')}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                      >
                        Log In to Account
                      </button>
                      <button
                        onClick={handleCreateNew}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-lg text-xs font-semibold transition cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Try Builder as Guest
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center mx-auto mb-4 text-zinc-500">
                      <Globe className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-bold text-zinc-900">No websites published yet</h3>
                    <p className="text-xs text-zinc-500 mt-1 mb-6 max-w-sm mx-auto">
                      Create your first fast, responsive one-page website in seconds with our visual editor and AI.
                    </p>
                    <button
                      onClick={onOpenTemplates ? onOpenTemplates : handleCreateNew}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Create First Site
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sites.map((site) => (
                  <div
                    key={site.id}
                    className="group bg-white rounded-xl border border-zinc-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between"
                  >
                    {/* Visual Card Mockup */}
                    <div
                      onClick={() => onOpenEditor(site.doc, site.id, site.slug)}
                      className="h-44 bg-zinc-100 cursor-pointer p-4 flex flex-col justify-center items-center border-b border-zinc-100 relative overflow-hidden group-hover:bg-zinc-50/80 transition"
                    >
                      <div className="w-48 bg-white shadow-xs rounded-lg p-3 text-center pointer-events-none transform group-hover:scale-105 transition duration-200">
                        <div className="h-2 w-12 bg-zinc-900 rounded mx-auto mb-2" />
                        <div className="h-1.5 w-24 bg-zinc-200 rounded mx-auto mb-2" />
                        <div className="h-3 w-16 bg-blue-500 rounded mx-auto" />
                      </div>

                      <div className="absolute top-3 left-3">
                        {site.status === 'published' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Live
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/60">
                            Draft
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Site Details & Info */}
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-bold text-sm text-zinc-900 truncate">{site.name}</h3>
                        <p className="font-mono text-xs text-zinc-400 truncate mt-0.5">
                          {site.slug}.yourdomain.page
                        </p>
                      </div>

                      {/* Card Actions Footer */}
                      <div className="pt-4 mt-4 border-t border-zinc-100 flex items-center justify-between text-xs">
                        <button
                          onClick={() => onOpenEditor(site.doc, site.id, site.slug)}
                          className="flex items-center gap-1.5 font-semibold text-zinc-900 hover:text-black py-1 px-2 rounded-md hover:bg-zinc-100 transition"
                        >
                          <SquarePen className="w-3.5 h-3.5" />
                          Edit
                        </button>

                        <div className="flex items-center gap-1 text-zinc-500">
                          {site.live_url && (
                            <a
                              href={site.live_url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition"
                              title="View Live Site"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}

                          <button
                            onClick={() => handleDownloadZip(site.id)}
                            className="p-1.5 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition"
                            title="Download Static ZIP (HTML+CSS)"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDuplicate(site.id)}
                            disabled={actionLoadingId === site.id}
                            className="p-1.5 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition"
                            title="Duplicate Site"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDelete(site.id)}
                            disabled={actionLoadingId === site.id}
                            className="p-1.5 hover:text-red-600 hover:bg-red-50 rounded-md transition"
                            title="Delete Site"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Leads View */
          <div>
            <div className="mb-8">
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Form Submissions (Leads)</h1>
              <p className="text-xs text-zinc-500 mt-1">
                Messages and inquiries submitted by visitors on your published contact forms.
              </p>
            </div>

            {leads.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-zinc-200 p-12">
                <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center mx-auto mb-4 text-zinc-500">
                  <Mail className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-zinc-900">No leads captured yet</h3>
                <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                  When visitors submit contact forms on your published websites, their inquiries will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Website</th>
                      <th className="py-3 px-4">Sender Email</th>
                      <th className="py-3 px-4">Message / Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {leads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-zinc-50/60 transition">
                        <td className="py-3.5 px-4 text-zinc-500 whitespace-nowrap">{lead.created_at}</td>
                        <td className="py-3.5 px-4 font-semibold text-zinc-800">{lead.site_name}</td>
                        <td className="py-3.5 px-4 font-mono text-zinc-700">{lead.data.email || 'N/A'}</td>
                        <td className="py-3.5 px-4 text-zinc-600 max-w-md truncate">
                          {lead.data.message || JSON.stringify(lead.data)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
