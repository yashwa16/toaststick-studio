import {
  ArrowRight,
  Eye,
  LayoutGrid,
  Loader2,
  Monitor,
  Search,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { compileToStaticHTML } from '../compiler'
import { apiUrl } from '../config/api'
import type { DocumentAST } from '../types/schema'

export interface ApiCategory {
  id: number
  name: string
  slug: string
  icon?: string
  description?: string
  sort_order: number
}

export interface ApiTemplate {
  id: number
  category_id: number
  name: string
  slug: string
  description: string
  tier: 'free' | 'pro' | 'agency'
  is_featured: boolean
  thumbnail_url?: string
  document_ast: DocumentAST
  category?: ApiCategory
}

interface TemplateModalProps {
  isOpen: boolean
  onClose: () => void
  onSelectTemplate: (doc: DocumentAST) => void
}

export function TemplateModal({
  isOpen,
  onClose,
  onSelectTemplate,
}: TemplateModalProps) {
  const [categories, setCategories] = useState<ApiCategory[]>([])
  const [templates, setTemplates] = useState<ApiTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [previewTemplate, setPreviewTemplate] = useState<ApiTemplate | null>(null)
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop')

  useEffect(() => {
    if (!isOpen) return

    const fetchTemplates = async () => {
      setLoading(true)
      try {
        const res = await fetch(apiUrl('/api/templates'))
        const data = await res.json()
        if (data.success) {
          setCategories(data.categories || [])
          setTemplates(data.templates || [])
        }
      } catch (err) {
        console.error('Failed to load templates:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchTemplates()
  }, [isOpen])

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewTemplate) {
          setPreviewTemplate(null)
        } else {
          onClose()
        }
      }
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
    }
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, previewTemplate, onClose])

  if (!isOpen) return null

  // Blank Starter Canvas
  const blankCanvasDoc: DocumentAST = {
    version: '1.0',
    title: 'Untitled Site',
    description: 'A new fast static one-page site',
    theme: {
      mode: 'light',
      primaryColor: '#18181b',
      accentColor: '#2563eb',
      backgroundColor: '#ffffff',
      textColor: '#18181b',
      fontFamily: 'inter',
      borderRadius: 'md',
    },
    sections: [
      [
        {
          id: 'sec-main',
          name: 'Main Section',
          slug: 'home',
          containers: [
            {
              id: 'con-main',
              layout: 'stack',
              alignment: 'center',
              paddingY: 'xl',
              blocks: [
                {
                  id: 'b-h1',
                  type: 'heading',
                  text: 'Your Big Idea Starts Here',
                  level: 'h1',
                  align: 'center',
                },
                {
                  id: 'b-p',
                  type: 'text',
                  content: 'Click here or add blocks from the left sidebar to start building your website.',
                  size: 'lg',
                  align: 'center',
                },
              ],
            },
          ],
        },
      ] as any,
    ],
  }

  const filteredTemplates = templates.filter((tpl) => {
    const matchesCategory =
      selectedCategory === 'all' || tpl.category?.slug === selectedCategory
    const matchesSearch =
      tpl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tpl.description &&
        tpl.description.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchesCategory && matchesSearch
  })

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl border border-zinc-200 w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden relative"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-zinc-100 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                <Sparkles className="w-4 h-4" />
              </span>
              <h2 className="text-xl font-bold text-zinc-900 tracking-tight">
                Choose a Template
              </h2>
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Select a professionally designed starter or begin with a clean blank canvas.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative w-48 sm:w-64">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800 placeholder:text-zinc-400 outline-none focus:border-zinc-900 focus:bg-white transition"
              />
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-6 py-2.5 bg-zinc-50/80 border-b border-zinc-200/80 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60'
            }`}
          >
            All Templates ({templates.length})
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                selectedCategory === cat.slug
                  ? 'bg-zinc-900 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60'
              }`}
            >
              <span>{cat.name}</span>
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-28 text-zinc-400">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
              <span className="text-xs font-medium">Loading templates...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Card 0: Blank Canvas */}
              {selectedCategory === 'all' && !searchQuery && (
                <div
                  onClick={() => onSelectTemplate(blankCanvasDoc)}
                  className="group rounded-xl border-2 border-dashed border-zinc-200 hover:border-zinc-900 p-6 flex flex-col items-center justify-center text-center cursor-pointer transition hover:bg-zinc-50/50 min-h-[280px]"
                >
                  <div className="w-12 h-12 rounded-full bg-zinc-100 group-hover:bg-zinc-900 group-hover:text-white text-zinc-700 flex items-center justify-center transition mb-3">
                    <LayoutGrid className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-sm text-zinc-900 group-hover:text-black">
                    Start with Blank Canvas
                  </h3>
                  <p className="text-xs text-zinc-500 mt-1 max-w-[200px]">
                    Build from scratch with an empty page and full creative control.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 group-hover:underline">
                    Create Blank Site <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              )}

              {/* Dynamic Template Cards */}
              {filteredTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="group rounded-xl border border-zinc-200 hover:border-zinc-400 bg-white shadow-xs hover:shadow-md transition-all flex flex-col overflow-hidden"
                >
                  {/* Thumbnail / Auto Preview Header */}
                  <div className="relative h-44 bg-zinc-100 overflow-hidden border-b border-zinc-100">
                    <img
                      src={tpl.thumbnail_url || 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&q=80'}
                      alt={tpl.name}
                      className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                      loading="lazy"
                    />

                    {/* Tier Badge */}
                    <div className="absolute top-3 left-3 flex items-center gap-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-xs ${
                          tpl.tier === 'pro'
                            ? 'bg-blue-600 text-white'
                            : tpl.tier === 'agency'
                            ? 'bg-purple-600 text-white'
                            : 'bg-zinc-900/80 backdrop-blur-xs text-white'
                        }`}
                      >
                        {tpl.tier === 'free' ? 'Free' : 'Pro'}
                      </span>
                    </div>

                    {/* Hover Actions Overlay */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-2">
                      <button
                        onClick={() => setPreviewTemplate(tpl)}
                        className="px-3 py-1.5 rounded-lg bg-white/90 hover:bg-white text-zinc-900 text-xs font-semibold shadow flex items-center gap-1 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview
                      </button>

                      <button
                        onClick={() => onSelectTemplate(tpl.document_ast)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow flex items-center gap-1 transition cursor-pointer"
                      >
                        Use Template
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Body Info */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h4 className="font-bold text-sm text-zinc-900 truncate">
                          {tpl.name}
                        </h4>
                        {tpl.category && (
                          <span className="text-[10px] font-medium text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded truncate">
                            {tpl.category.name}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                        {tpl.description}
                      </p>
                    </div>

                    <div className="pt-3 mt-3 border-t border-zinc-100 flex items-center justify-between">
                      <button
                        onClick={() => setPreviewTemplate(tpl)}
                        className="text-xs text-zinc-500 hover:text-zinc-900 font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        Live Preview
                      </button>

                      <button
                        onClick={() => onSelectTemplate(tpl.document_ast)}
                        className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        Start with this <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && filteredTemplates.length === 0 && (
            <div className="py-20 text-center text-zinc-400">
              <p className="text-sm font-semibold text-zinc-700">No templates found</p>
              <p className="text-xs mt-1">Try selecting a different category or search term.</p>
            </div>
          )}
        </div>
      </div>

      {/* Live Interactive Full Preview Modal */}
      {previewTemplate && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-60 bg-black/80 backdrop-blur-md flex flex-col animate-in fade-in duration-150"
        >
          {/* Preview Bar */}
          <div className="h-14 bg-zinc-900 text-white px-4 sm:px-6 flex items-center justify-between select-none">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setPreviewTemplate(null)}
                className="text-xs text-zinc-400 hover:text-white flex items-center gap-1.5 px-2 py-1 rounded hover:bg-zinc-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" /> Close Preview
              </button>
              <div className="h-4 w-[1px] bg-zinc-700" />
              <div>
                <span className="font-bold text-sm text-white">{previewTemplate.name}</span>
                <span className="text-xs text-zinc-400 ml-2">
                  {previewTemplate.category?.name}
                </span>
              </div>
            </div>

            {/* Viewport Toggles */}
            <div className="flex items-center gap-1 bg-zinc-800 p-0.5 rounded-lg text-xs">
              <button
                onClick={() => setPreviewViewport('desktop')}
                className={`flex items-center gap-1 px-3 py-1 rounded transition cursor-pointer ${
                  previewViewport === 'desktop' ? 'bg-zinc-700 text-white font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" /> Desktop
              </button>
              <button
                onClick={() => setPreviewViewport('mobile')}
                className={`flex items-center gap-1 px-3 py-1 rounded transition cursor-pointer ${
                  previewViewport === 'mobile' ? 'bg-zinc-700 text-white font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Mobile
              </button>
            </div>

            {/* Action */}
            <button
              onClick={() => {
                onSelectTemplate(previewTemplate.document_ast)
                setPreviewTemplate(null)
              }}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow flex items-center gap-1.5 transition cursor-pointer"
            >
              Use This Template <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Iframe Viewport Container */}
          <div className="flex-1 bg-zinc-950/60 p-4 sm:p-6 overflow-hidden flex justify-center items-center">
            <div
              className={`bg-white rounded-xl shadow-2xl overflow-hidden transition-all duration-300 h-full flex flex-col ${
                previewViewport === 'mobile' ? 'w-[375px]' : 'w-full max-w-5xl'
              }`}
            >
              <iframe
                srcDoc={compileToStaticHTML(previewTemplate.document_ast)}
                title={previewTemplate.name}
                className="w-full flex-1 border-none"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
