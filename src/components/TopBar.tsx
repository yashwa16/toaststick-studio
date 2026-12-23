import {
  ArrowLeft,
  Check,
  ChevronDown,
  Eye,
  FileText,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Loader2,
  LogOut,
  Monitor,
  Redo2,
  Rocket,
  Save,
  Sliders,
  Smartphone,
  Sparkles,
  Undo2,
  User as UserIcon,
  Zap,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { compileSiteToFiles, compileToStaticHTML } from '../compiler'
import { apiUrl } from '../config/api'
import { useAuthStore } from '../store/authStore'
import { useEditorStore } from '../store/editorStore'
import { ToaststickLogo } from './ToaststickLogo'

interface TopBarProps {
  onPublishClick: () => void
  onBackToDashboard?: () => void
  onOpenAICopilot?: () => void
  onOpenAuth: (mode?: 'login' | 'register') => void
  onOpenPricing?: () => void
  onOpenTemplates?: () => void
  onToggleLeftSidebar?: () => void
  onToggleRightSidebar?: () => void
}

export function TopBar({
  onPublishClick,
  onBackToDashboard,
  onOpenAICopilot,
  onOpenAuth,
  onOpenPricing,
  onOpenTemplates,
  onToggleLeftSidebar,
  onToggleRightSidebar,
}: TopBarProps) {
  const {
    doc,
    activePageId,
    setActivePage,
    getActivePage,
    viewport,
    setViewport,
    undo,
    redo,
    past,
    future,
    isDirty,
    isSaving,
    saveSite,
  } = useEditorStore()
  const { user, token, isAuthenticated, logout, refreshUserCredits } = useAuthStore()
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isPageMenuOpen, setIsPageMenuOpen] = useState(false)
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null)
  const [isPreviewing, setIsPreviewing] = useState(false)

  const activePage = getActivePage()

  const handleSave = async () => {
    const res = await saveSite(token)
    if (res.success) {
      setSaveFeedback(res.message || 'Saved')
      setTimeout(() => setSaveFeedback(null), 2500)
    } else {
      setSaveFeedback(res.message || 'Save failed')
      setTimeout(() => setSaveFeedback(null), 3500)
    }
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSave()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [token])

  const handlePreview = async () => {
    if (isPreviewing) return
    const previewWin = window.open('', '_blank')
    if (!previewWin) return

    const {
      doc: currentDoc,
      activeSiteSlug,
      activePageId: currentPageId,
      isDirty: currentlyDirty,
    } = useEditorStore.getState()
    const showBranding = !user?.plan_details?.remove_branding

    const activePg = currentDoc.pages?.find((p) => p.id === currentPageId)
    const cleanPageSlug = activePg?.slug?.replace(/^\/+|\/+$/g, '') || ''
    const buildPageUrl = (baseUrl: string) =>
      activePg && !activePg.isHome && cleanPageSlug
        ? baseUrl.replace(/\/index\.html$/, `/${cleanPageSlug}/index.html`)
        : baseUrl

    // FAST PATH 1: Already published & clean -> open live URL instantly with 0 API calls!
    if (isAuthenticated && activeSiteSlug && !currentlyDirty) {
      previewWin.location.href = buildPageUrl(apiUrl(`/published/${activeSiteSlug}/index.html`))
      return
    }

    // INSTANT RENDER: Show compiled preview immediately (< 10ms) with zero lag
    const writeAboutBlankPreview = () => {
      const html = compileToStaticHTML(currentDoc, activeSiteSlug || undefined, {
        showBranding,
        pageId: currentPageId,
      })
      previewWin.document.open()
      previewWin.document.write(html)
      previewWin.document.close()
    }
    writeAboutBlankPreview()

    // Guests or users already at their live-page limit stay on instant about:blank preview
    if (!isAuthenticated || !token) return
    if (!activeSiteSlug && user?.plan_details?.can_publish_more === false) return

    // Non-blocking background sync to publish/update live URL so user never waits
    setIsPreviewing(true)
    try {
      const derivedSlug =
        activeSiteSlug ||
        (currentDoc.title
          ? currentDoc.title
              .toLowerCase()
              .replace(/[^a-z0-9]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '') || 'my-site'
          : 'my-site')

      const compiledHtml = compileToStaticHTML(currentDoc, derivedSlug, { showBranding })
      const compiledPages =
        currentDoc.pages && currentDoc.pages.length > 1
          ? compileSiteToFiles(currentDoc, derivedSlug, { showBranding })
          : undefined

      const res = await fetch(apiUrl('/api/publish'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slug: derivedSlug,
          doc: currentDoc,
          html: compiledHtml,
          pages: compiledPages,
          email: user?.email,
        }),
      })

      const data = await res.json().catch(() => null)

      if (res.ok && data?.success && data?.url) {
        useEditorStore.setState({
          activeSiteId: data.site_id ?? useEditorStore.getState().activeSiteId,
          activeSiteSlug: data.slug ?? derivedSlug,
          isDirty: false,
          lastSavedAt: new Date().toISOString(),
        })
        if (!activeSiteSlug) {
          refreshUserCredits()
        }
        if (!previewWin.closed) {
          previewWin.location.replace(buildPageUrl(String(data.url)))
        }
      }
    } catch {
      // Keep the instant preview open silently on network error
    } finally {
      setIsPreviewing(false)
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2)
  }

  return (
    <header className="h-14 border-b border-zinc-200 bg-white px-2 sm:px-4 flex items-center justify-between gap-2 select-none relative z-30 overflow-x-auto">
      {/* Left: Mobile Drawer Toggle, Brand, Page Switcher & Undo/Redo */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {onToggleLeftSidebar && (
          <button
            type="button"
            onClick={onToggleLeftSidebar}
            className="lg:hidden p-1.5 rounded-lg text-zinc-700 hover:bg-zinc-100 cursor-pointer"
            title="Pages & Sections"
          >
            <Layers className="w-4 h-4" />
          </button>
        )}
        {onBackToDashboard && isAuthenticated && (
          <button
            onClick={onBackToDashboard}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition cursor-pointer"
            title="Return to Dashboard"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Dashboard</span>
          </button>
        )}

        <div className="hidden sm:flex items-center gap-2">
          <ToaststickLogo variant="full" height={22} />
          <span className="hidden xl:inline text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600">
            Studio
          </span>
        </div>

        {/* Heya-style Page Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsPageMenuOpen(!isPageMenuOpen)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200/80 rounded-lg transition cursor-pointer"
            title="Switch Active Page"
          >
            <FileText className="w-3.5 h-3.5 text-purple-600" />
            <span>{activePage?.title || 'Home'}</span>
            <ChevronDown className="w-3 h-3 text-zinc-400" />
          </button>

          {isPageMenuOpen && (
            <div className="absolute top-full left-0 mt-1 w-44 bg-white border border-zinc-200 rounded-xl shadow-lg p-1.5 z-50 animate-in fade-in duration-100">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-2 py-1">
                Pages
              </div>
              {doc.pages?.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setActivePage(p.id)
                    setIsPageMenuOpen(false)
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    p.id === activePageId
                      ? 'bg-purple-50 text-purple-950 font-semibold'
                      : 'text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  <span className="truncate">{p.title}</span>
                  <span className="text-[10px] text-zinc-400">{p.slug}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {onOpenTemplates && (
          <button
            onClick={onOpenTemplates}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 rounded-lg transition cursor-pointer"
            title="Browse & Choose Templates"
          >
            <LayoutTemplate className="w-3.5 h-3.5 text-blue-600" />
            Templates
          </button>
        )}

        <div className="h-4 w-[1px] bg-zinc-200 mx-1" />

        <div className="flex items-center gap-1">
          <button
            onClick={undo}
            disabled={past.length === 0}
            className="p-1.5 rounded-md hover:bg-zinc-100 disabled:opacity-30 disabled:hover:bg-transparent text-zinc-700 transition cursor-pointer"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={redo}
            disabled={future.length === 0}
            className="p-1.5 rounded-md hover:bg-zinc-100 disabled:opacity-30 disabled:hover:bg-transparent text-zinc-700 transition cursor-pointer"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center: Viewport Toggle */}
      <div className="flex items-center bg-zinc-100 p-0.5 rounded-lg border border-zinc-200">
        <button
          onClick={() => setViewport('mobile')}
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
            viewport === 'mobile' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500 hover:text-zinc-800'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          Phone
        </button>
        <button
          onClick={() => setViewport('desktop')}
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
            viewport === 'desktop' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500 hover:text-zinc-800'
          }`}
        >
          <Monitor className="w-3.5 h-3.5" />
          Desktop
        </button>
      </div>

      {/* Right: Status, Auth & Actions */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          title={isAuthenticated ? 'Save draft to your account (Ctrl+S)' : 'Save draft locally (Ctrl+S)'}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer ${
            isDirty
              ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
          }`}
        >
          {isSaving ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving...</span>
            </>
          ) : isDirty ? (
            <>
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>{saveFeedback || 'Saved'}</span>
            </>
          )}
        </button>

        {onOpenAICopilot && (
          <button
            onClick={onOpenAICopilot}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg shadow-sm transition active:scale-95 cursor-pointer"
            title="Generate or edit with AI (Ctrl+K)"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Co-Pilot</span>
          </button>
        )}

        <button
          onClick={handlePreview}
          disabled={isPreviewing}
          title={
            !isAuthenticated || (!useEditorStore.getState().activeSiteSlug && user?.plan_details?.can_publish_more === false)
              ? 'Open local preview'
              : 'Open live published page'
          }
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-60 rounded-lg transition cursor-pointer"
        >
          {isPreviewing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
          Preview
        </button>

        <button
          onClick={onPublishClick}
          className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-zinc-900 hover:bg-black text-white rounded-lg shadow-sm transition transform active:scale-95 cursor-pointer"
        >
          <Rocket className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Publish</span>
        </button>

        {onToggleRightSidebar && (
          <button
            type="button"
            onClick={onToggleRightSidebar}
            className="lg:hidden p-1.5 rounded-lg text-zinc-700 hover:bg-zinc-100 cursor-pointer"
            title="Inspector & Theme"
          >
            <Sliders className="w-4 h-4" />
          </button>
        )}

        <div className="h-4 w-[1px] bg-zinc-200 mx-1" />

        {/* User Account State */}
        {isAuthenticated && user ? (
          <div className="relative">
            <button
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-full hover:bg-zinc-100 transition cursor-pointer border border-zinc-200/60"
            >
              <div className="flex items-center gap-1 text-[11px] font-semibold text-zinc-600">
                <Sparkles className="w-3 h-3 text-blue-600" />
                <span>{user.credits_remaining ?? 10}</span>
              </div>
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                {getInitials(user.name)}
              </div>
            </button>

            {/* Dropdown Menu */}
            {isUserMenuOpen && (
              <div
                className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-zinc-200/90 p-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-100"
                onClick={() => setIsUserMenuOpen(false)}
              >
                <div className="px-3 py-2 border-b border-zinc-100 mb-1">
                  <div className="font-bold text-zinc-900 truncate">{user.name}</div>
                  <div className="text-[11px] text-zinc-400 truncate">{user.email}</div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-700">
                      {user.plan} tier
                    </span>
                    <span className="text-[10px] text-blue-600 font-semibold">
                      {user.credits_remaining} / {user.ai_credits_limit} credits
                    </span>
                  </div>
                </div>

                {onBackToDashboard && (
                  <button
                    onClick={() => {
                      onBackToDashboard()
                      setIsUserMenuOpen(false)
                    }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 text-zinc-700 hover:bg-zinc-100 rounded-lg transition cursor-pointer mb-1 font-medium"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 text-zinc-500" />
                    <span>My Websites & Leads</span>
                  </button>
                )}

                {onOpenPricing && (
                  <button
                    onClick={() => {
                      onOpenPricing()
                      setIsUserMenuOpen(false)
                    }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer mb-1 font-semibold"
                  >
                    <Zap className="w-3.5 h-3.5 text-blue-600" />
                    <span>Upgrade Plan & Credits</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    logout()
                    setIsUserMenuOpen(false)
                  }}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer border-t border-zinc-100 pt-2"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            {onOpenPricing && (
              <button
                onClick={onOpenPricing}
                className="px-2.5 py-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-900 transition cursor-pointer"
              >
                Pricing
              </button>
            )}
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
  )
}
