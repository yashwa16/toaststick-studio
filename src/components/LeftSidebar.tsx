import {
  ChevronDown,
  ChevronUp,
  Copy,
  Edit2,
  FileText,
  Globe,
  Heading,
  Image as ImageIcon,
  Layers,
  Mail,
  Minus,
  MousePointerClick,
  Plus,
  Rows3,
  Sliders,
  Trash2,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useEditorStore } from '../store/editorStore'
import type { Block } from '../types/schema'

export function LeftSidebar() {
  const {
    doc,
    activePageId,
    setActivePage,
    addPage,
    renamePage,
    deletePage,
    selectedBlockId,
    selectBlock,
    addBlock,
    removeBlock,
    moveBlock,
    duplicateBlock,
    getActivePage,
    getActiveSections,
    updateNavbar,
    updateFooter,
  } = useEditorStore()

  const [showAddMenu, setShowAddMenu] = useState(false)
  const [showAddPageModal, setShowAddPageModal] = useState(false)
  const [newPageTitle, setNewPageTitle] = useState('')
  const [newPageSlug, setNewPageSlug] = useState('')
  const [editingPageId, setEditingPageId] = useState<string | null>(null)
  const [editingPageTitle, setEditingPageTitle] = useState('')
  const [showHeaderSettings, setShowHeaderSettings] = useState(false)
  const [showFooterSettings, setShowFooterSettings] = useState(false)

  const activePage = getActivePage()
  const sections = getActiveSections()
  const currentSection = sections[0]
  const currentContainer = currentSection?.containers[0]
  const blocks = currentContainer?.blocks || []

  const handleAdd = (type: Block['type']) => {
    const id = `b-${Date.now()}`
    let newBlock: Block

    switch (type) {
      case 'heading':
        newBlock = { id, type: 'heading', text: 'Catchy Headline', level: 'h2', align: 'left' }
        break
      case 'text':
        newBlock = { id, type: 'text', content: 'Describe your product or bio here...', size: 'base', align: 'left' }
        break
      case 'button':
        newBlock = { id, type: 'button', label: 'Explore More', url: '#', variant: 'primary', size: 'md', target: '_self', align: 'left' }
        break
      case 'image':
        newBlock = { id, type: 'image', url: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=800&q=80', alt: 'Abstract art', aspectRatio: 'auto', rounded: 'md', align: 'center' }
        break
      case 'divider':
        newBlock = { id, type: 'divider', style: 'solid', thickness: 1, align: 'left' }
        break
      case 'spacer':
        newBlock = { id, type: 'spacer', height: 'md', align: 'left' }
        break
      case 'form':
        newBlock = {
          id,
          type: 'form',
          fields: [
            { id: 'email', type: 'email', label: 'Email Address', placeholder: 'you@example.com', required: true },
            { id: 'message', type: 'textarea', label: 'Your Message', placeholder: 'Tell us about your project...', required: true },
          ],
          submitLabel: 'Send Inquiry',
          successMessage: 'We received your message!',
          align: 'left',
        }
        break
      default:
        return
    }

    addBlock(0, 0, newBlock)
    setShowAddMenu(false)
  }

  const handleCreatePage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPageTitle.trim()) return
    addPage(newPageTitle.trim(), newPageSlug.trim() || undefined)
    setNewPageTitle('')
    setNewPageSlug('')
    setShowAddPagePageModalSafe(false)
  }

  const setShowAddPagePageModalSafe = (open: boolean) => {
    setShowAddPageModal(open)
    if (!open) {
      setNewPageTitle('')
      setNewPageSlug('')
    }
  }

  const handleSavePageRename = (pageId: string) => {
    if (editingPageTitle.trim()) {
      renamePage(pageId, editingPageTitle.trim())
    }
    setEditingPageId(null)
  }

  return (
    <aside className="w-64 border-r border-zinc-200 bg-white flex flex-col h-[calc(100vh-3.5rem)] select-none">
      {/* 1. PAGES SECTION (Heya Style) */}
      <div className="border-b border-zinc-100">
        <div className="p-3 pb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
            <Globe className="w-3.5 h-3.5" />
            <span>Pages</span>
          </div>
          <button
            onClick={() => setShowAddPagePageModalSafe(true)}
            className="flex items-center gap-1 text-[11px] font-semibold text-zinc-600 hover:text-zinc-950 px-2 py-0.5 rounded hover:bg-zinc-100 transition cursor-pointer"
            title="Add a new page"
          >
            <Plus className="w-3 h-3" />
            <span>Add</span>
          </button>
        </div>

        {/* Page List */}
        <div className="px-2 pb-2 space-y-0.5">
          {doc.pages?.map((page) => {
            const isActive = page.id === activePageId
            const isEditing = editingPageId === page.id

            return (
              <div
                key={page.id}
                onClick={() => setActivePage(page.id)}
                className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition ${
                  isActive
                    ? 'bg-purple-50 text-purple-950 font-semibold border border-purple-200/80'
                    : 'text-zinc-700 hover:bg-zinc-100/80 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2 truncate flex-1 min-w-0">
                  <FileText
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-purple-600' : 'text-zinc-400'
                    }`}
                  />
                  {isEditing ? (
                    <input
                      type="text"
                      value={editingPageTitle}
                      onChange={(e) => setEditingPageTitle(e.target.value)}
                      onBlur={() => handleSavePageRename(page.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSavePageRename(page.id)
                        if (e.key === 'Escape') setEditingPageId(null)
                      }}
                      autoFocus
                      className="px-1.5 py-0.5 text-xs border border-purple-400 rounded bg-white text-zinc-900 outline-none w-24"
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span className="truncate">{page.title}</span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className={`text-[10px] px-1 rounded ${
                      isActive
                        ? 'text-purple-700 bg-purple-100/60'
                        : 'text-zinc-400'
                    }`}
                  >
                    {page.slug}
                  </span>

                  {/* Actions (Rename / Delete) */}
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setEditingPageId(page.id)
                        setEditingPageTitle(page.title)
                      }}
                      className="p-1 rounded hover:bg-zinc-200/80 text-zinc-500 hover:text-zinc-800 transition"
                      title="Rename page"
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                    </button>

                    {doc.pages && doc.pages.length > 1 && !page.isHome && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          if (confirm(`Delete page "${page.title}"?`)) {
                            deletePage(page.id)
                          }
                        }}
                        className="p-1 rounded hover:bg-red-100 text-zinc-400 hover:text-red-600 transition"
                        title="Delete page"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Header & Footer Quick Style Switchers */}
      <div className="p-2 border-b border-zinc-100 bg-zinc-50/50 flex items-center justify-between text-[11px]">
        <button
          onClick={() => setShowHeaderSettings(!showHeaderSettings)}
          className={`flex items-center gap-1 px-2 py-1 rounded text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60 transition ${
            showHeaderSettings ? 'bg-zinc-200/80 text-zinc-900 font-semibold' : ''
          }`}
          title="Customize Navbar Style"
        >
          <Sliders className="w-3 h-3 text-zinc-500" />
          <span>Header Style</span>
        </button>

        <button
          onClick={() => setShowFooterSettings(!showFooterSettings)}
          className={`flex items-center gap-1 px-2 py-1 rounded text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60 transition ${
            showFooterSettings ? 'bg-zinc-200/80 text-zinc-900 font-semibold' : ''
          }`}
          title="Customize Footer Style"
        >
          <Sliders className="w-3 h-3 text-zinc-500" />
          <span>Footer Style</span>
        </button>
      </div>

      {/* Header Layout Chooser Popover */}
      {showHeaderSettings && doc.navbar && (
        <div className="p-3 border-b border-zinc-200 bg-zinc-50 animate-in fade-in duration-150 space-y-2 text-xs">
          <div className="flex items-center justify-between font-semibold text-zinc-800">
            <span>Header / Navbar Layout</span>
            <button
              onClick={() => setShowHeaderSettings(false)}
              className="text-zinc-400 hover:text-zinc-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-1">
            {[
              { id: 'minimal-split', label: 'Minimal Split (Brand Left, Links Right)' },
              { id: 'floating-pill', label: 'Floating Pill Dock (Modern SaaS)' },
              { id: 'centered-brand', label: 'Centered Luxury Brand' },
              { id: 'transparent', label: 'Transparent Hero Overlay' },
              { id: 'full-width', label: 'Full Width Bordered' },
            ].map((layout) => (
              <button
                key={layout.id}
                onClick={() =>
                  updateNavbar({ layout: layout.id as any })
                }
                className={`w-full text-left px-2 py-1.5 rounded text-xs transition ${
                  doc.navbar?.layout === layout.id
                    ? 'bg-zinc-900 text-white font-medium'
                    : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400'
                }`}
              >
                {layout.label}
              </button>
            ))}
          </div>

          <div className="pt-1 flex items-center justify-between text-zinc-600">
            <span>Sticky Top Navbar</span>
            <input
              type="checkbox"
              checked={doc.navbar.sticky}
              onChange={(e) => updateNavbar({ sticky: e.target.checked })}
              className="rounded text-zinc-900"
            />
          </div>
        </div>
      )}

      {/* Footer Layout Chooser Popover */}
      {showFooterSettings && doc.footer && (
        <div className="p-3 border-b border-zinc-200 bg-zinc-50 animate-in fade-in duration-150 space-y-2 text-xs">
          <div className="flex items-center justify-between font-semibold text-zinc-800">
            <span>Footer Layout</span>
            <button
              onClick={() => setShowFooterSettings(false)}
              className="text-zinc-400 hover:text-zinc-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-1">
            {[
              { id: 'minimal', label: 'Minimal (Copyright + Simple Links)' },
              { id: 'socials-centered', label: 'Centered Socials & Brand' },
              { id: 'columns', label: 'Multi-Column Site Map' },
            ].map((layout) => (
              <button
                key={layout.id}
                onClick={() =>
                  updateFooter({ layout: layout.id as any })
                }
                className={`w-full text-left px-2 py-1.5 rounded text-xs transition ${
                  doc.footer?.layout === layout.id
                    ? 'bg-zinc-900 text-white font-medium'
                    : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400'
                }`}
              >
                {layout.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. SECTIONS & BLOCKS SECTION */}
      <div className="p-3 border-b border-zinc-100 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
          <Layers className="w-3.5 h-3.5" />
          <span>Sections ({activePage.title})</span>
        </div>
        <button
          onClick={() => setShowAddMenu(!showAddMenu)}
          className="flex items-center gap-1 text-xs font-semibold bg-zinc-900 text-white px-2 py-1 rounded-md hover:bg-black transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>

      {/* Add Block Palette */}
      {showAddMenu && (
        <div className="p-2 border-b border-zinc-200 bg-zinc-50 grid grid-cols-2 gap-1.5 animate-in fade-in duration-150">
          <button
            onClick={() => handleAdd('heading')}
            className="flex items-center gap-2 p-2 rounded-md bg-white border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-900 transition text-left cursor-pointer"
          >
            <Heading className="w-3.5 h-3.5 text-zinc-500" /> Heading
          </button>
          <button
            onClick={() => handleAdd('text')}
            className="flex items-center gap-2 p-2 rounded-md bg-white border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-900 transition text-left cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-zinc-500" /> Text
          </button>
          <button
            onClick={() => handleAdd('button')}
            className="flex items-center gap-2 p-2 rounded-md bg-white border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-900 transition text-left cursor-pointer"
          >
            <MousePointerClick className="w-3.5 h-3.5 text-zinc-500" /> Button
          </button>
          <button
            onClick={() => handleAdd('image')}
            className="flex items-center gap-2 p-2 rounded-md bg-white border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-900 transition text-left cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 text-zinc-500" /> Image
          </button>
          <button
            onClick={() => handleAdd('divider')}
            className="flex items-center gap-2 p-2 rounded-md bg-white border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-900 transition text-left cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5 text-zinc-500" /> Divider
          </button>
          <button
            onClick={() => handleAdd('form')}
            className="flex items-center gap-2 p-2 rounded-md bg-white border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-900 transition text-left cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5 text-zinc-500" /> Form
          </button>
        </div>
      )}

      {/* Block Tree List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {blocks.map((block, index) => {
          const isSelected = selectedBlockId === block.id
          const isFirst = index === 0
          const isLast = index === blocks.length - 1

          return (
            <div
              key={block.id}
              onClick={() => selectBlock(block.id)}
              className={`group flex items-center justify-between p-2 rounded-lg text-xs font-medium cursor-pointer transition ${
                isSelected
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              <div className="flex items-center gap-2 truncate flex-1 min-w-0 pr-1">
                {getBlockIcon(block.type)}
                <span className="truncate">{getBlockSummary(block)}</span>
              </div>

              {/* Action Buttons on Hover/Selection */}
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition shrink-0">
                <button
                  type="button"
                  disabled={isFirst}
                  onClick={(e) => {
                    e.stopPropagation()
                    moveBlock(block.id, 'up')
                  }}
                  className={`p-0.5 rounded transition ${
                    isFirst
                      ? 'opacity-20 cursor-not-allowed'
                      : isSelected
                      ? 'hover:bg-zinc-800 text-zinc-300 hover:text-white'
                      : 'hover:bg-zinc-200 text-zinc-500 hover:text-zinc-900'
                  }`}
                  title="Move up"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  disabled={isLast}
                  onClick={(e) => {
                    e.stopPropagation()
                    moveBlock(block.id, 'down')
                  }}
                  className={`p-0.5 rounded transition ${
                    isLast
                      ? 'opacity-20 cursor-not-allowed'
                      : isSelected
                      ? 'hover:bg-zinc-800 text-zinc-300 hover:text-white'
                      : 'hover:bg-zinc-200 text-zinc-500 hover:text-zinc-900'
                  }`}
                  title="Move down"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    duplicateBlock(block.id)
                  }}
                  className={`p-0.5 rounded transition ${
                    isSelected
                      ? 'hover:bg-zinc-800 text-zinc-300 hover:text-white'
                      : 'hover:bg-zinc-200 text-zinc-500 hover:text-zinc-900'
                  }`}
                  title="Duplicate block"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    removeBlock(block.id)
                  }}
                  className={`p-0.5 rounded transition ${
                    isSelected
                      ? 'hover:bg-red-950 text-red-400 hover:text-red-300'
                      : 'hover:bg-red-50 text-zinc-400 hover:text-red-500'
                  }`}
                  title="Delete block"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )
        })}

        {blocks.length === 0 && (
          <div className="p-4 text-center text-zinc-400 text-xs">
            No blocks on this page yet. Click "+ Add" above to start designing.
          </div>
        )}
      </div>

      {/* Add Page Modal Dialog */}
      {showAddPageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-xl shadow-2xl border border-zinc-200 p-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900">Create New Page</h3>
              <button
                onClick={() => setShowAddPagePageModalSafe(false)}
                className="text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePage} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Page Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Services, Portfolio, Pricing"
                  value={newPageTitle}
                  onChange={(e) => {
                    setNewPageTitle(e.target.value)
                    if (!newPageSlug) {
                      setNewPageSlug(
                        '/' +
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, '-')
                            .replace(/(^-|-$)/g, '')
                      )
                    }
                  }}
                  autoFocus
                  required
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-xs outline-none focus:border-zinc-900 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  placeholder="e.g. /services"
                  value={newPageSlug}
                  onChange={(e) => setNewPageSlug(e.target.value)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-xs outline-none focus:border-zinc-900 transition"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPagePageModalSafe(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold bg-zinc-900 text-white rounded-lg hover:bg-black transition cursor-pointer"
                >
                  Add Page
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  )
}

function getBlockIcon(type: string) {
  switch (type) {
    case 'heading': return <Heading className="w-3.5 h-3.5 shrink-0 opacity-70" />
    case 'text': return <FileText className="w-3.5 h-3.5 shrink-0 opacity-70" />
    case 'button': return <MousePointerClick className="w-3.5 h-3.5 shrink-0 opacity-70" />
    case 'image': return <ImageIcon className="w-3.5 h-3.5 shrink-0 opacity-70" />
    case 'divider': return <Minus className="w-3.5 h-3.5 shrink-0 opacity-70" />
    case 'form': return <Mail className="w-3.5 h-3.5 shrink-0 opacity-70" />
    default: return <Rows3 className="w-3.5 h-3.5 shrink-0 opacity-70" />
  }
}

function getBlockSummary(block: Block): string {
  switch (block.type) {
    case 'heading': return block.text || 'Heading'
    case 'text': return block.content || 'Text'
    case 'button': return block.label || 'Button'
    case 'image': return 'Image'
    case 'divider': return 'Divider'
    case 'spacer': return 'Spacer'
    case 'form': return 'Contact Form'
    default: return block.type
  }
}
