import { useEffect, useState } from 'react'
import { AIChatDock } from './components/AIChatDock'
import { AICopilotModal } from './components/AICopilotModal'
import { AuthModal } from './components/AuthModal'
import { Canvas } from './components/Canvas'
import { Dashboard } from './components/Dashboard'
import { Inspector } from './components/Inspector'
import { LandingPage } from './components/LandingPage'
import { LeftSidebar } from './components/LeftSidebar'
import { NotFoundPage } from './components/NotFoundPage'
import { PricingModal } from './components/PricingModal'
import { PublishModal } from './components/PublishModal'
import { TemplateModal } from './components/TemplateModal'
import { TopBar } from './components/TopBar'
import { apiUrl } from './config/api'
import { useAuthStore } from './store/authStore'
import { useEditorStore } from './store/editorStore'
import type { DocumentAST } from './types/schema'

type AppView = 'landing' | 'dashboard' | 'studio' | 'not-found'

function getInitialView(): AppView {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (path === '/' || path === '/index.html') return 'landing'
  if (path === '/studio') return 'studio'
  if (path === '/dashboard') return 'dashboard'
  return 'not-found'
}

export function App() {
  const [view, setViewState] = useState<AppView>(getInitialView)
  const [isPublishOpen, setIsPublishOpen] = useState(false)
  const [isAIOpen, setIsAIOpen] = useState(false)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [isPricingOpen, setIsPricingOpen] = useState(false)
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [isLeftDrawerOpen, setIsLeftDrawerOpen] = useState(false)
  const [isRightDrawerOpen, setIsRightDrawerOpen] = useState(false)

  const { loadDoc } = useEditorStore()
  const { isAuthenticated, token, checkAuth, refreshUserCredits } = useAuthStore()

  const setView = (nextView: 'landing' | 'dashboard' | 'studio') => {
    setViewState(nextView)
    const targetPath = nextView === 'landing' ? '/' : `/${nextView}`
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath)
    }
  }

  useEffect(() => {
    const handlePopState = () => {
      setViewState(getInitialView())
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // Verify auth session on initial load
  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  // Verify Stripe Checkout Session when returning from Stripe
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const sessionId = params.get('stripe_session_id')
    if (sessionId && token) {
      fetch(apiUrl('/api/stripe/verify-session'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ session_id: sessionId }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.success) {
            refreshUserCredits()
          }
        })
        .finally(() => {
          window.history.replaceState({}, '', window.location.pathname)
        })
    }
  }, [token, refreshUserCredits])

  // If user logs out while on dashboard, smoothly return to landing
  useEffect(() => {
    if (!isAuthenticated && view === 'dashboard') {
      setView('landing')
    }
  }, [isAuthenticated, view])

  // Keyboard shortcut Ctrl+K / Cmd+K to open AI Co-pilot
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        if (view === 'studio') {
          setIsAIOpen((prev) => !prev)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [view])

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode)
    setIsAuthOpen(true)
  }

  const handleOpenEditor = (doc?: DocumentAST, siteId?: number | null, siteSlug?: string | null) => {
    if (doc) {
      loadDoc(doc, { siteId: siteId ?? null, siteSlug: siteSlug ?? null })
    }
    setView('studio')
  }

  const handleSelectTemplate = (doc: DocumentAST) => {
    loadDoc(doc)
    setIsTemplateModalOpen(false)
    setView('studio')
  }

  if (view === 'not-found') {
    return (
      <NotFoundPage
        onGoHome={() => setView('landing')}
        onOpenStudio={() => handleOpenEditor()}
      />
    )
  }

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          onStartBuilding={handleOpenEditor}
          onOpenDashboard={() => setView('dashboard')}
          onOpenAuth={handleOpenAuth}
          onOpenTemplatesModal={() => setIsTemplateModalOpen(true)}
        />
        <AuthModal
          isOpen={isAuthOpen}
          initialMode={authMode}
          onClose={() => setIsAuthOpen(false)}
        />
        <TemplateModal
          isOpen={isTemplateModalOpen}
          onClose={() => setIsTemplateModalOpen(false)}
          onSelectTemplate={handleSelectTemplate}
        />
      </>
    )
  }

  if (view === 'dashboard') {
    return (
      <>
        <Dashboard
          onOpenEditor={handleOpenEditor}
          onOpenAuth={handleOpenAuth}
          onOpenPricing={() => setIsPricingOpen(true)}
          onOpenTemplates={() => setIsTemplateModalOpen(true)}
        />
        <AuthModal
          isOpen={isAuthOpen}
          initialMode={authMode}
          onClose={() => setIsAuthOpen(false)}
        />
        <PricingModal
          isOpen={isPricingOpen}
          onClose={() => setIsPricingOpen(false)}
          onOpenAuth={handleOpenAuth}
        />
        <TemplateModal
          isOpen={isTemplateModalOpen}
          onClose={() => setIsTemplateModalOpen(false)}
          onSelectTemplate={handleSelectTemplate}
        />
      </>
    )
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-white text-zinc-900 font-sans antialiased">
      <TopBar
        onPublishClick={() => setIsPublishOpen(true)}
        onBackToDashboard={() => setView('dashboard')}
        onOpenAICopilot={() => setIsAIOpen(true)}
        onOpenAuth={handleOpenAuth}
        onOpenPricing={() => setIsPricingOpen(true)}
        onOpenTemplates={() => setIsTemplateModalOpen(true)}
        onToggleLeftSidebar={() => {
          setIsLeftDrawerOpen((prev) => !prev)
          setIsRightDrawerOpen(false)
        }}
        onToggleRightSidebar={() => {
          setIsRightDrawerOpen((prev) => !prev)
          setIsLeftDrawerOpen(false)
        }}
      />
      <div className="flex flex-1 overflow-hidden relative">
        {/* Desktop Left Sidebar */}
        <div className="hidden lg:flex shrink-0">
          <LeftSidebar />
        </div>

        {/* Mobile Left Drawer */}
        {isLeftDrawerOpen && (
          <div
            className="lg:hidden fixed inset-0 top-14 z-40 flex bg-black/40"
            onClick={() => setIsLeftDrawerOpen(false)}
          >
            <div className="h-full bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <LeftSidebar />
            </div>
          </div>
        )}

        <Canvas />

        {/* Desktop Right Sidebar */}
        <div className="hidden lg:flex shrink-0">
          <Inspector />
        </div>

        {/* Mobile Right Drawer */}
        {isRightDrawerOpen && (
          <div
            className="lg:hidden fixed inset-0 top-14 z-40 flex justify-end bg-black/40"
            onClick={() => setIsRightDrawerOpen(false)}
          >
            <div className="h-full bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <Inspector />
            </div>
          </div>
        )}

        <AIChatDock
          onOpenAuth={handleOpenAuth}
          onOpenPricing={() => setIsPricingOpen(true)}
        />
      </div>
      <PublishModal
        isOpen={isPublishOpen}
        onClose={() => setIsPublishOpen(false)}
        onNavigateDashboard={() => {
          setIsPublishOpen(false)
          setView('dashboard')
        }}
        onOpenPricing={() => {
          setIsPublishOpen(false)
          setIsPricingOpen(true)
        }}
      />
      <AICopilotModal isOpen={isAIOpen} onClose={() => setIsAIOpen(false)} />
      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authMode}
        onClose={() => setIsAuthOpen(false)}
      />
      <PricingModal
        isOpen={isPricingOpen}
        onClose={() => setIsPricingOpen(false)}
        onOpenAuth={handleOpenAuth}
      />
      <TemplateModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        onSelectTemplate={handleSelectTemplate}
      />
    </div>
  )
}

export default App
