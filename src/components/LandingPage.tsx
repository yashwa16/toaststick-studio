import {
  ArrowRight,
  Check,
  Download,
  Eye,
  Globe,
  Layers,
  Loader2,
  Mail,
  Monitor,
  Shield,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { compileToStaticHTML } from '../compiler'
import { apiUrl } from '../config/api'
import { useAuthStore } from '../store/authStore'
import type { DocumentAST } from '../types/schema'
import type { ApiCategory, ApiTemplate } from './TemplateModal'
import { ToaststickLogo } from './ToaststickLogo'

interface LandingContent {
  navbar: {
    brand_text: string
    badge_text?: string
    nav_links: { label: string; href: string }[]
    login_label: string
    dashboard_label: string
    cta_label: string
  }
  hero: {
    badge_text?: string
    headline_line1: string
    headline_line2: string
    subheadline: string
    primary_cta: string
    secondary_cta: string
    trust_note?: string
  }
  sandbox: {
    section_label?: string
    title: string
    subtitle?: string
    desktop_label: string
    phone_label: string
    edit_button_label: string
  }
  steps: {
    eyebrow?: string
    title: string
    subtitle?: string
    items: { number: string; title: string; description: string }[]
  }
  features: {
    eyebrow?: string
    title: string
    subtitle?: string
    items: { icon: string; badge?: string; title: string; description: string }[]
  }
  templates_section: {
    eyebrow?: string
    title: string
    subtitle?: string
    all_filter_label: string
    use_button_label: string
    preview_button_label: string
    view_all_label: string
  }
  pricing_section: {
    eyebrow?: string
    title: string
    subtitle?: string
    monthly_suffix: string
    free_price_label: string
    popular_badge: string
    cta_label: string
    current_plan_note?: string
  }
  cta_banner: {
    title: string
    subtitle?: string
    button_label: string
    note?: string
  }
  footer: {
    brand_text: string
    tagline?: string
    columns: { title: string; links: { label: string; href: string }[] }[]
    socials: { platform: string; url: string }[]
    copyright_text: string
  }
}

interface ApiPlan {
  id: number
  slug: string
  name: string
  description: string
  price_monthly: number
  price_yearly: number
  features: string[]
  is_featured: boolean
}

interface LandingPageProps {
  onStartBuilding: (doc?: DocumentAST) => void
  onOpenDashboard: () => void
  onOpenAuth: (mode?: 'login' | 'register') => void
  onOpenTemplatesModal: () => void
}

export function LandingPage({
  onStartBuilding,
  onOpenDashboard,
  onOpenAuth,
  onOpenTemplatesModal,
}: LandingPageProps) {
  const { isAuthenticated } = useAuthStore()
  const [content, setContent] = useState<LandingContent | null>(null)
  const [plans, setPlans] = useState<ApiPlan[]>([])
  const [categories, setCategories] = useState<ApiCategory[]>([])
  const [templates, setTemplates] = useState<ApiTemplate[]>([])
  const [loading, setLoading] = useState(true)

  // Templates filter & preview modal state
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [previewTemplate, setPreviewTemplate] = useState<ApiTemplate | null>(null)
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop')

  useEffect(() => {
    if (!previewTemplate) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewTemplate(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [previewTemplate])

  useEffect(() => {
    const fetchLandingData = async () => {
      try {
        const res = await fetch(apiUrl('/api/landing'))
        const data = await res.json()
        if (data.success) {
          setContent(data.content)
          setPlans(data.plans || [])
          setCategories(data.categories || [])
          setTemplates(data.templates || [])
        }
      } catch (err) {
        console.error('Failed to load landing page data:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchLandingData()
  }, [])

  if (loading || !content) {
    return (
      <div className="min-h-screen bg-[#faf9f5] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-zinc-500">
          <Loader2 className="w-6 h-6 animate-spin text-zinc-800" />
        </div>
      </div>
    )
  }

  const featuredCollage = templates.slice(0, 3)

  const filteredTemplates = templates.filter((t) => {
    if (selectedCategory === 'all') return true
    return t.category?.slug === selectedCategory
  })

  const renderFeatureIcon = (iconName: string) => {
    const props = { className: 'w-5 h-5 text-zinc-800' }
    switch (iconName) {
      case 'Sparkles':
        return <Sparkles {...props} />
      case 'Layers':
        return <Layers {...props} />
      case 'Smartphone':
        return <Smartphone {...props} />
      case 'Mail':
        return <Mail {...props} />
      case 'Download':
        return <Download {...props} />
      case 'Shield':
        return <Shield {...props} />
      case 'Globe':
        return <Globe {...props} />
      default:
        return <Zap {...props} />
    }
  }

  const handleFooterLinkClick = (href: string) => {
    if (href === '/studio') {
      onStartBuilding()
    } else if (href === '/dashboard') {
      if (isAuthenticated) {
        onOpenDashboard()
      } else {
        onOpenAuth('login')
      }
    } else if (href.startsWith('#')) {
      const el = document.querySelector(href)
      el?.scrollIntoView({ behavior: 'smooth' })
    } else {
      window.open(href, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#18181b] selection:bg-zinc-900 selection:text-white">
      {/* 1. Dynamic Navbar */}
      <header className="sticky top-0 z-40 bg-[#faf9f5]/85 backdrop-blur-md border-b border-zinc-200/70">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ToaststickLogo variant="mark" height={24} />
            <span className="font-bold text-base tracking-tight text-zinc-900">
              {content.navbar.brand_text}
            </span>
            {content.navbar.badge_text && (
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-200/80 text-zinc-700">
                {content.navbar.badge_text}
              </span>
            )}
          </div>

          <nav className="hidden md:flex items-center gap-7">
            {content.navbar.nav_links?.map((link, idx) => (
              <a
                key={idx}
                href={link.href}
                className="text-sm font-medium text-zinc-600 hover:text-zinc-950 transition"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button
                onClick={onOpenDashboard}
                className="text-sm font-medium text-zinc-700 hover:text-zinc-950 px-3 py-1.5 rounded-lg hover:bg-zinc-200/60 transition cursor-pointer"
              >
                {content.navbar.dashboard_label}
              </button>
            ) : (
              <button
                onClick={() => onOpenAuth('login')}
                className="text-sm font-medium text-zinc-700 hover:text-zinc-950 px-3 py-1.5 rounded-lg hover:bg-zinc-200/60 transition cursor-pointer"
              >
                {content.navbar.login_label}
              </button>
            )}
            <button
              onClick={() => onStartBuilding()}
              className="text-sm font-semibold bg-zinc-900 hover:bg-black text-white px-4 py-2 rounded-full transition shadow-xs cursor-pointer"
            >
              {content.navbar.cta_label}
            </button>
          </div>
        </div>
      </header>

      {/* 2. Asymmetric Editorial Hero */}
      <section className="relative overflow-hidden border-b border-zinc-200/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-14 lg:pt-16 lg:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 space-y-6 text-left">
            {content.hero.badge_text && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white border border-zinc-200 text-xs font-medium text-zinc-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                <span>{content.hero.badge_text}</span>
              </div>
            )}

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-[-0.035em] text-zinc-950 leading-[1.04]">
              <span className="block">{content.hero.headline_line1}</span>
              <span className="block text-zinc-500 mt-1">{content.hero.headline_line2}</span>
            </h1>

            <p className="text-base sm:text-lg text-zinc-600 max-w-lg leading-relaxed">
              {content.hero.subheadline}
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                onClick={() => onStartBuilding()}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white font-semibold text-sm transition cursor-pointer"
              >
                <span>{content.hero.primary_cta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#templates"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-300 font-semibold text-sm transition"
              >
                {content.hero.secondary_cta}
              </a>
            </div>

            {content.hero.trust_note && (
              <p className="text-xs font-medium text-zinc-500 pt-1">{content.hero.trust_note}</p>
            )}
          </div>

          {/* Right Real-Template Visual Mosaic */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-12 gap-3 sm:gap-4">
              {featuredCollage[0] && (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewViewport('desktop')
                    setPreviewTemplate(featuredCollage[0])
                  }}
                  className="col-span-12 group relative aspect-[16/9] rounded-xl overflow-hidden border border-zinc-200 bg-zinc-900 text-left cursor-pointer shadow-sm"
                >
                  {featuredCollage[0].thumbnail_url && (
                    <img
                      src={featuredCollage[0].thumbnail_url}
                      alt={featuredCollage[0].name}
                      className="w-full h-full object-cover opacity-90 group-hover:scale-[1.03] transition duration-500"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                    <div>
                      <span className="block text-[10px] font-semibold uppercase tracking-widest text-zinc-300">
                        {featuredCollage[0].category?.name || 'Featured Template'}
                      </span>
                      <span className="block text-sm sm:text-base font-bold text-white leading-tight mt-0.5">
                        {featuredCollage[0].name}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white text-zinc-900 text-[11px] font-semibold shrink-0">
                      <Eye className="w-3 h-3" />
                      Preview
                    </span>
                  </div>
                </button>
              )}

              {featuredCollage.slice(1, 3).map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setPreviewViewport('desktop')
                    setPreviewTemplate(tpl)
                  }}
                  className="col-span-6 group relative aspect-[4/3] rounded-xl overflow-hidden border border-zinc-200 bg-zinc-900 text-left cursor-pointer shadow-sm"
                >
                  {tpl.thumbnail_url && (
                    <img
                      src={tpl.thumbnail_url}
                      alt={tpl.name}
                      className="w-full h-full object-cover opacity-90 group-hover:scale-[1.04] transition duration-500"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                  <div className="absolute bottom-3 left-3.5 right-3.5">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-300 truncate">
                      {tpl.category?.name || 'Template'}
                    </span>
                    <span className="block text-xs sm:text-sm font-bold text-white truncate mt-0.5">
                      {tpl.name.split('—')[0].trim()}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Architectural Proof Strip */}
      <section className="bg-[#0e1014] text-white border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-800">
          {[
            { value: '< 25 KB', label: 'Compiled page payload' },
            { value: 'Zero JS', label: 'Fast pure static output' },
            { value: 'Multi-page', label: 'Nav, forms, carousels & grids' },
            { value: '1-Click', label: 'Publish live or export ZIP' },
          ].map((stat) => (
            <div key={stat.label} className="py-6 lg:py-7 px-2 lg:px-6 text-left">
              <div className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {stat.value}
              </div>
              <div className="text-xs text-zinc-400 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Dynamic Templates Showcase (from DB) */}
      <section id="templates" className="py-16 lg:py-20 px-5 sm:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-xl">
            {content.templates_section.eyebrow && (
              <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                {content.templates_section.eyebrow}
              </span>
            )}
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-zinc-950">
              {content.templates_section.title}
            </h2>
            {content.templates_section.subtitle && (
              <p className="mt-2.5 text-sm sm:text-base text-zinc-600">
                {content.templates_section.subtitle}
              </p>
            )}
          </div>

          <button
            onClick={onOpenTemplatesModal}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 hover:text-black underline underline-offset-4 cursor-pointer shrink-0"
          >
            <span>{content.templates_section.view_all_label}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-zinc-950 text-white'
                : 'bg-white border border-zinc-200 text-zinc-600 hover:border-zinc-400'
            }`}
          >
            {content.templates_section.all_filter_label}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-zinc-950 text-white'
                  : 'bg-white border border-zinc-200 text-zinc-600 hover:border-zinc-400'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Template Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.slice(0, 6).map((tpl) => (
            <div
              key={tpl.id}
              className="group bg-white rounded-xl border border-zinc-200 overflow-hidden hover:border-zinc-400 hover:shadow-sm transition flex flex-col"
            >
              <div
                onClick={() => {
                  setPreviewViewport('desktop')
                  setPreviewTemplate(tpl)
                }}
                className="aspect-[16/10] bg-zinc-100 relative overflow-hidden cursor-pointer"
              >
                {tpl.thumbnail_url ? (
                  <img
                    src={tpl.thumbnail_url}
                    alt={tpl.name}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition duration-500"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs">
                    {tpl.name}
                  </div>
                )}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition flex items-center justify-center">
                  <span className="opacity-0 group-hover:opacity-100 transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white text-zinc-900 text-xs font-semibold shadow-md">
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/95 text-zinc-900 shadow-2xs">
                    {tpl.tier}
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  {tpl.category && (
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                      {tpl.category.name}
                    </span>
                  )}
                  <h3 className="text-base font-bold text-zinc-900 mt-0.5">{tpl.name}</h3>
                  <p className="text-xs text-zinc-600 mt-1.5 line-clamp-2 leading-relaxed">
                    {tpl.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-zinc-100 flex items-center gap-2">
                  <button
                    onClick={() => onStartBuilding(tpl.document_ast)}
                    className="flex-1 py-2 px-3 rounded-md bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    {content.templates_section.use_button_label}
                  </button>
                  <button
                    onClick={() => {
                      setPreviewViewport('desktop')
                      setPreviewTemplate(tpl)
                    }}
                    className="py-2 px-3 rounded-md border border-zinc-300 hover:bg-zinc-50 text-zinc-800 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{content.templates_section.preview_button_label}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. How It Works — Split Editorial Timeline */}
      <section className="bg-white border-y border-zinc-200/80 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            {content.steps.eyebrow && (
              <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                {content.steps.eyebrow}
              </span>
            )}
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-zinc-950 leading-tight">
              {content.steps.title}
            </h2>
            {content.steps.subtitle && (
              <p className="mt-3 text-sm sm:text-base text-zinc-600 leading-relaxed max-w-md">
                {content.steps.subtitle}
              </p>
            )}
            <div className="mt-6">
              <button
                onClick={() => onStartBuilding()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold transition cursor-pointer"
              >
                <span>Open Studio</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-zinc-200 border-t lg:border-t-0 border-zinc-200">
            {content.steps.items?.map((step, idx) => (
              <div key={idx} className="py-7 first:lg:pt-0 flex items-start gap-6">
                <span className="font-mono text-sm font-bold text-zinc-400 pt-1 shrink-0 w-8">
                  {step.number}
                </span>
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-zinc-950 mb-1.5">
                    {step.title}
                  </h3>
                  <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-xl">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Asymmetric Features Bento Grid */}
      <section id="features" className="py-16 lg:py-20 px-5 sm:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            {content.features.eyebrow && (
              <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                {content.features.eyebrow}
              </span>
            )}
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-zinc-950">
              {content.features.title}
            </h2>
          </div>
          {content.features.subtitle && (
            <p className="text-sm sm:text-base text-zinc-600 max-w-md">{content.features.subtitle}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {content.features.items?.map((feat, idx) => {
            const isHeroCard = idx === 0
            const spanClass =
              idx === 0 || idx === 3
                ? 'md:col-span-7'
                : idx === 1 || idx === 2
                ? 'md:col-span-5'
                : 'md:col-span-6'

            return (
              <div
                key={idx}
                className={`${spanClass} rounded-xl border p-6 sm:p-7 flex flex-col justify-between transition ${
                  isHeroCard
                    ? 'bg-[#0e1014] text-white border-zinc-800'
                    : 'bg-white text-zinc-900 border-zinc-200 hover:border-zinc-400'
                }`}
              >
                <div className="flex items-center justify-between mb-6">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      isHeroCard ? 'bg-zinc-800 text-white [&_svg]:text-white' : 'bg-zinc-100'
                    }`}
                  >
                    {renderFeatureIcon(feat.icon)}
                  </div>
                  {feat.badge && (
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded ${
                        isHeroCard
                          ? 'bg-zinc-800 text-zinc-200'
                          : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {feat.badge}
                    </span>
                  )}
                </div>
                <div>
                  <h3
                    className={`text-lg font-bold mb-1.5 ${
                      isHeroCard ? 'text-white' : 'text-zinc-950'
                    }`}
                  >
                    {feat.title}
                  </h3>
                  <p
                    className={`text-sm leading-relaxed ${
                      isHeroCard ? 'text-zinc-300' : 'text-zinc-600'
                    }`}
                  >
                    {feat.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 7. Dynamic Pricing Section (from DB) */}
      <section id="pricing" className="py-16 lg:py-20 bg-[#f2f0e9] border-y border-zinc-200/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              {content.pricing_section.eyebrow && (
                <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                  {content.pricing_section.eyebrow}
                </span>
              )}
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-zinc-950">
                {content.pricing_section.title}
              </h2>
            </div>
            {content.pricing_section.subtitle && (
              <p className="text-sm sm:text-base text-zinc-600 max-w-md">
                {content.pricing_section.subtitle}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-xl p-7 flex flex-col justify-between transition ${
                  plan.is_featured
                    ? 'bg-[#0e1014] text-white border border-zinc-900 shadow-lg'
                    : 'bg-white text-zinc-900 border border-zinc-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-lg font-bold">{plan.name}</h3>
                    {plan.is_featured && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-white text-zinc-950">
                        {content.pricing_section.popular_badge}
                      </span>
                    )}
                  </div>

                  <p
                    className={`text-xs leading-relaxed mb-6 ${
                      plan.is_featured ? 'text-zinc-400' : 'text-zinc-600'
                    }`}
                  >
                    {plan.description}
                  </p>

                  <div className="mb-6 flex items-baseline gap-1">
                    <span className="text-4xl font-bold tracking-tight">
                      {Number(plan.price_monthly) === 0
                        ? content.pricing_section.free_price_label
                        : `$${plan.price_monthly}`}
                    </span>
                    {Number(plan.price_monthly) > 0 && (
                      <span
                        className={`text-sm ${
                          plan.is_featured ? 'text-zinc-400' : 'text-zinc-500'
                        }`}
                      >
                        {content.pricing_section.monthly_suffix}
                      </span>
                    )}
                  </div>

                  <ul className="space-y-2.5 mb-8">
                    {plan.features?.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            plan.is_featured ? 'text-emerald-400' : 'text-zinc-900'
                          }`}
                        />
                        <span className={plan.is_featured ? 'text-zinc-200' : 'text-zinc-700'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => {
                    if (Number(plan.price_monthly) === 0) {
                      onStartBuilding()
                    } else {
                      onOpenAuth('register')
                    }
                  }}
                  className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    plan.is_featured
                      ? 'bg-white text-zinc-950 hover:bg-zinc-100'
                      : 'bg-zinc-950 text-white hover:bg-zinc-800'
                  }`}
                >
                  {content.pricing_section.cta_label}
                </button>
              </div>
            ))}
          </div>

          {content.pricing_section.current_plan_note && (
            <p className="text-xs text-zinc-500 mt-6">
              {content.pricing_section.current_plan_note}
            </p>
          )}
        </div>
      </section>

      {/* 8. Full-Width Final CTA Band */}
      <section className="bg-[#0e1014] text-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] leading-tight">
              {content.cta_banner.title}
            </h2>
            {content.cta_banner.subtitle && (
              <p className="mt-3 text-sm sm:text-base text-zinc-400 max-w-xl">
                {content.cta_banner.subtitle}
              </p>
            )}
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-2.5 shrink-0">
            <button
              onClick={() => onStartBuilding()}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-white text-zinc-950 hover:bg-zinc-100 font-semibold text-sm transition cursor-pointer"
            >
              <span>{content.cta_banner.button_label}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {content.cta_banner.note && (
              <p className="text-xs text-zinc-500">{content.cta_banner.note}</p>
            )}
          </div>
        </div>
      </section>

      {/* 9. Dynamic Footer */}
      <footer className="border-t border-zinc-200/80 bg-white py-14 px-5">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <ToaststickLogo variant="mark" height={20} />
              <span className="font-bold text-base text-zinc-900">
                {content.footer.brand_text}
              </span>
            </div>
            {content.footer.tagline && (
              <p className="text-xs text-zinc-500 max-w-sm leading-relaxed">
                {content.footer.tagline}
              </p>
            )}
            <div className="flex items-center gap-4 pt-2">
              {content.footer.socials?.map((soc, idx) => (
                <a
                  key={idx}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-900 transition"
                >
                  {soc.platform}
                </a>
              ))}
            </div>
          </div>

          {content.footer.columns?.map((col, idx) => (
            <div key={idx} className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                {col.title}
              </h4>
              <ul className="space-y-2">
                {col.links?.map((link, lIdx) => (
                  <li key={lIdx}>
                    <button
                      onClick={() => handleFooterLinkClick(link.href)}
                      className="text-xs text-zinc-600 hover:text-zinc-950 transition cursor-pointer"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="max-w-6xl mx-auto mt-12 pt-6 border-t border-zinc-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-400">
          <span>{content.footer.copyright_text}</span>
        </div>
      </footer>

      {/* Interactive Template Preview Modal */}
      {previewTemplate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-2 sm:p-5"
          onClick={() => setPreviewTemplate(null)}
        >
          <div
            className="w-full max-w-6xl h-[92vh] bg-white rounded-2xl shadow-2xl border border-zinc-200 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-zinc-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-zinc-900 truncate">
                    {previewTemplate.name}
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700 shrink-0">
                    {previewTemplate.tier}
                  </span>
                </div>
                {previewTemplate.category && (
                  <p className="text-[11px] text-zinc-500">{previewTemplate.category.name}</p>
                )}
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                {/* Desktop / Mobile Switcher */}
                <div className="flex items-center bg-zinc-100 p-0.5 rounded-lg border border-zinc-200">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                      previewViewport === 'desktop'
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                      previewViewport === 'mobile'
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Phone</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const doc = previewTemplate.document_ast
                    setPreviewTemplate(null)
                    onStartBuilding(doc)
                  }}
                  className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-black text-white text-xs font-semibold transition cursor-pointer"
                >
                  {content.templates_section.use_button_label}
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewTemplate(null)}
                  className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Live Multi-Page Preview Frame */}
            <div className="flex-1 bg-zinc-100 overflow-auto flex justify-center items-start p-0 sm:p-4">
              <div
                className={`bg-white h-full transition-all duration-200 overflow-hidden ${
                  previewViewport === 'mobile'
                    ? 'w-[375px] max-w-full rounded-2xl shadow-xl border border-zinc-300'
                    : 'w-full rounded-none sm:rounded-xl shadow-md border-0 sm:border border-zinc-200'
                }`}
              >
                <iframe
                  key={`${previewTemplate.id}-${previewViewport}`}
                  title={previewTemplate.name}
                  srcDoc={compileToStaticHTML(previewTemplate.document_ast, undefined, {
                    showBranding: true,
                  })}
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
