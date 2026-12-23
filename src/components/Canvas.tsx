import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useEditorStore } from '../store/editorStore'
import type {
  Block,
  ButtonBlock,
  DividerBlock,
  FormBlock,
  HeadingBlock,
  ImageBlock,
  SpacerBlock,
  TextBlock,
} from '../types/schema'
import { uploadImageFile } from '../utils/upload'

/**
 * Auto-resizing transparent textarea for direct inline canvas text editing.
 * Matches typography and alignment perfectly without cursor jumps or HTML entity corruption.
 */
function AutoResizeTextarea({
  value,
  onChange,
  onFocus,
  className,
  placeholder,
  style,
}: {
  value: string
  onChange: (val: string) => void
  onFocus?: () => void
  className?: string
  placeholder?: string
  style?: React.CSSProperties
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const adjustHeight = () => {
    const el = textareaRef.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = `${el.scrollHeight}px`
    }
  }

  useLayoutEffect(() => {
    adjustHeight()
  }, [value])

  return (
    <textarea
      ref={textareaRef}
      value={value}
      placeholder={placeholder}
      onFocus={onFocus}
      onChange={(e) => {
        onChange(e.target.value)
        adjustHeight()
      }}
      onKeyDown={(e) => {
        // Stop bubbling so hotkeys don't trigger parent actions while typing
        e.stopPropagation()
      }}
      rows={1}
      style={{ ...style, resize: 'none' }}
      className={`bg-transparent outline-none border-none p-0 m-0 w-full overflow-hidden block ${className}`}
    />
  )
}

function CanvasNavbar() {
  const { doc, activePageId, setActivePage, updateNavbar, selectedArea, selectArea } = useEditorStore()
  const nav = doc.navbar
  if (!nav || !nav.enabled) return null

  const isHeaderSelected = selectedArea === 'header'

  const isFloatingPill = nav.layout === 'floating-pill'
  const isCenteredBrand = nav.layout === 'centered-brand'
  const isFullWidth = nav.layout === 'full-width'
  const isTransparent = nav.layout === 'transparent'

  const links = nav.links && nav.links.length > 0
    ? nav.links
    : (doc.pages || []).map((p) => ({
        id: `nl-${p.id}`,
        label: p.title,
        url: p.slug,
        pageId: p.id,
        isExternal: false,
      }))

  return (
    <header
      onClick={(e) => {
        e.stopPropagation()
        selectArea('header')
      }}
      className={`mb-8 transition-all select-none group/nav relative cursor-pointer rounded-lg ${
        isHeaderSelected ? 'ring-2 ring-blue-500/80 ring-offset-2' : 'hover:outline-dashed hover:outline-1 hover:outline-zinc-300'
      } ${
        nav.sticky ? 'sticky -top-6 z-20' : ''
      } ${
        isFloatingPill
          ? 'py-2 px-4 rounded-full bg-white/80 backdrop-blur-md border border-zinc-200/80 shadow-xs flex items-center justify-between flex-wrap gap-3 mx-auto max-w-lg'
          : isCenteredBrand
          ? 'py-4 border-b border-zinc-100 flex flex-col items-center gap-3 text-center'
          : isFullWidth
          ? 'py-3.5 px-4 border-b border-zinc-200 flex items-center justify-between flex-wrap gap-3 -mx-8 sm:-mx-12 -mt-8 sm:-mt-12 mb-8 backdrop-blur-xs'
          : isTransparent
          ? 'py-3 flex items-center justify-between flex-wrap gap-3 bg-transparent'
          : 'py-3 border-b border-zinc-100 flex items-center justify-between flex-wrap gap-3'
      }`}
      style={{
        backgroundColor: !isFloatingPill && !isTransparent && nav.sticky ? doc.theme.backgroundColor : undefined,
      }}
    >
      {/* Brand Title / Logo */}
      <div className={`flex items-center gap-2 min-w-0 max-w-full ${isCenteredBrand ? 'justify-center' : ''}`}>
        <input
          type="text"
          value={nav.brandText}
          size={Math.max((nav.brandText || '').length, 8)}
          onChange={(e) => updateNavbar({ brandText: e.target.value })}
          placeholder="Brand Title"
          className="font-bold text-sm tracking-tight bg-transparent border-none outline-none hover:bg-zinc-100/50 focus:bg-white focus:ring-1 focus:ring-purple-400 px-1 py-0.5 rounded cursor-text transition min-w-0 max-w-full"
          style={{
            color: doc.theme.textColor,
            fontFamily: `var(--font-${doc.theme.fontFamily})`,
          }}
        />
      </div>

      {/* Navigation Links */}
      <nav className={`flex items-center flex-wrap gap-3 sm:gap-4 ${isCenteredBrand ? 'justify-center' : ''}`}>
        {links.map((link) => {
          const isCurrentActive =
            (link.pageId && link.pageId === activePageId) ||
            (doc.pages?.find((p) => p.id === activePageId)?.slug === link.url)

          return (
            <button
              key={link.id}
              type="button"
              onClick={() => {
                const targetPage = doc.pages?.find(
                  (p) => p.id === link.pageId || p.slug === link.url
                )
                if (targetPage) {
                  setActivePage(targetPage.id)
                }
              }}
              className={`text-xs transition px-1.5 py-0.5 rounded cursor-pointer ${
                isCurrentActive
                  ? 'font-bold border-b-2'
                  : 'opacity-70 hover:opacity-100 font-medium'
              }`}
              style={{
                color: doc.theme.textColor,
                borderColor: isCurrentActive ? doc.theme.textColor : undefined,
              }}
            >
              {link.label}
            </button>
          )
        })}

        {/* Optional Navbar CTA Button */}
        {nav.ctaButton?.enabled && (
          <button
            type="button"
            className="text-xs px-3 py-1 font-semibold rounded-full bg-zinc-900 text-white hover:bg-black transition ml-1"
          >
            {nav.ctaButton.label}
          </button>
        )}
      </nav>

      {/* Floating Layout Tag on Hover */}
      <div className="absolute right-0 -top-6 opacity-0 group-hover/nav:opacity-100 transition text-[10px] bg-zinc-800 text-zinc-200 px-2 py-0.5 rounded shadow pointer-events-none">
        Navbar: {nav.layout}
      </div>
    </header>
  )
}

function CanvasFooter() {
  const { doc, setActivePage, updateFooter, selectedArea, selectArea } = useEditorStore()
  const footer = doc.footer
  if (!footer || !footer.enabled) return null

  const isFooterSelected = selectedArea === 'footer'

  const isSocialsCentered = footer.layout === 'socials-centered'
  const isColumns = footer.layout === 'columns'

  const links = footer.links && footer.links.length > 0
    ? footer.links
    : (doc.pages || []).map((p) => ({
        id: `fl-${p.id}`,
        label: p.title,
        url: p.slug,
        pageId: p.id,
        isExternal: false,
      }))

  return (
    <footer
      onClick={(e) => {
        e.stopPropagation()
        selectArea('footer')
      }}
      className={`mt-14 pt-8 border-t border-zinc-200/80 transition-all select-none group/footer relative cursor-pointer rounded-lg ${
        isFooterSelected ? 'ring-2 ring-blue-500/80 ring-offset-2' : 'hover:outline-dashed hover:outline-1 hover:outline-zinc-300'
      } ${
        isSocialsCentered
          ? 'text-center flex flex-col items-center gap-4'
          : isColumns
          ? 'grid grid-cols-1 sm:grid-cols-3 gap-6 pt-10'
          : 'flex flex-col sm:flex-row items-center justify-between gap-3 text-xs'
      }`}
    >
      {isSocialsCentered ? (
        <>
          <div className="font-bold text-xs tracking-wider uppercase opacity-60" style={{ color: doc.theme.textColor }}>
            {doc.navbar?.brandText || doc.title}
          </div>
          <div className="flex items-center gap-4 opacity-75 flex-wrap justify-center" style={{ color: doc.theme.textColor }}>
            {(footer.socials && footer.socials.length > 0
              ? footer.socials
              : [
                  { platform: 'twitter' as const, url: 'https://x.com' },
                  { platform: 'instagram' as const, url: 'https://instagram.com' },
                  { platform: 'linkedin' as const, url: 'https://linkedin.com' },
                ]
            ).map((soc, idx, arr) => (
              <span key={`${soc.platform}-${idx}`} className="flex items-center gap-4">
                <a
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.preventDefault()}
                  className="text-xs capitalize hover:opacity-100 cursor-pointer"
                  style={{ color: doc.theme.textColor }}
                >
                  {soc.platform === 'twitter' ? 'X / Twitter' : soc.platform}
                </a>
                {idx < arr.length - 1 && <span>•</span>}
              </span>
            ))}
          </div>
          <div className="w-full">
            <input
              type="text"
              value={footer.copyrightText}
              onChange={(e) => updateFooter({ copyrightText: e.target.value })}
              className="text-center text-xs opacity-60 bg-transparent border-none outline-none hover:bg-zinc-100/50 px-2 py-0.5 rounded cursor-text w-full max-w-sm"
              style={{ color: doc.theme.textColor }}
            />
          </div>
        </>
      ) : isColumns ? (
        <>
          <div className="space-y-2" style={{ color: doc.theme.textColor }}>
            <div className="font-bold text-xs">
              {doc.navbar?.brandText || doc.title}
            </div>
            <p className="text-[11px] opacity-70 max-w-xs leading-relaxed">
              {doc.description || 'Modern website crafted with Toaststick.'}
            </p>
          </div>
          <div className="space-y-1.5 text-xs" style={{ color: doc.theme.textColor }}>
            <div className="font-bold text-[11px] uppercase tracking-wider opacity-55">Pages</div>
            <div className="flex flex-col gap-1">
              {links.map((link) => (
                <button
                  key={link.id}
                  onClick={() => {
                    const target = doc.pages?.find((p) => p.id === link.pageId || p.slug === link.url)
                    if (target) setActivePage(target.id)
                  }}
                  className="text-left opacity-75 hover:opacity-100 transition cursor-pointer"
                  style={{ color: doc.theme.textColor }}
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2 text-xs" style={{ color: doc.theme.textColor }}>
            <div className="font-bold text-[11px] uppercase tracking-wider opacity-55">Copyright</div>
            <input
              type="text"
              value={footer.copyrightText}
              onChange={(e) => updateFooter({ copyrightText: e.target.value })}
              className="text-xs opacity-65 bg-transparent border-none outline-none hover:bg-zinc-100/50 px-1 py-0.5 rounded cursor-text w-full"
              style={{ color: doc.theme.textColor }}
            />
          </div>
        </>
      ) : (
        <>
          <div className="text-zinc-400 text-xs">
            <input
              type="text"
              value={footer.copyrightText}
              onChange={(e) => updateFooter({ copyrightText: e.target.value })}
              className="text-xs opacity-65 bg-transparent border-none outline-none hover:bg-zinc-100/50 px-1 py-0.5 rounded cursor-text"
              style={{ color: doc.theme.textColor }}
            />
          </div>
          <div className="flex items-center gap-3">
            {links.map((link) => (
              <button
                key={link.id}
                onClick={() => {
                  const target = doc.pages?.find((p) => p.id === link.pageId || p.slug === link.url)
                  if (target) setActivePage(target.id)
                }}
                className="text-xs opacity-70 hover:opacity-100 transition cursor-pointer"
                style={{ color: doc.theme.textColor }}
              >
                {link.label}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Floating Layout Tag on Hover */}
      <div className="absolute right-0 -top-6 opacity-0 group-hover/footer:opacity-100 transition text-[10px] bg-zinc-800 text-zinc-200 px-2 py-0.5 rounded shadow pointer-events-none">
        Footer: {footer.layout}
      </div>
    </footer>
  )
}

export function Canvas() {
  const {
    doc,
    getActiveSections,
    viewport,
    selectedBlockId,
    selectedSectionId,
    selectBlock,
    selectSection,
    selectArea,
    updateBlock,
    removeBlock,
    moveBlock,
    duplicateBlock,
  } = useEditorStore()

  const sections = getActiveSections()
  const currentSection = sections[0]
  const currentContainer = currentSection?.containers[0]
  const blocks = currentContainer?.blocks || []

  return (
    <main
      onClick={() => {
        selectBlock(null)
        selectSection(null)
        selectArea(null)
      }}
      className="flex-1 bg-zinc-100/70 p-6 pb-36 overflow-y-auto flex justify-center items-start cursor-default"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white transition-all duration-300 min-h-[640px] shadow-sm rounded-xl border border-zinc-200/80 p-8 sm:p-12 ${
          viewport === 'mobile' ? 'w-[375px]' : 'w-full max-w-[780px]'
        }`}
        style={{
          backgroundColor: doc.theme.backgroundColor,
          color: doc.theme.textColor,
          fontFamily: `var(--font-${doc.theme.fontFamily})`,
        }}
      >
        {/* Dynamic Header / Navbar */}
        <CanvasNavbar />

        <div
          onClick={(e) => {
            e.stopPropagation()
            if (currentSection) selectSection(currentSection.id)
          }}
          className={`space-y-6 rounded-xl transition-all relative ${
            currentSection && selectedSectionId === currentSection.id
              ? 'ring-2 ring-purple-500/70 ring-offset-2'
              : ''
          } ${
            currentSection?.paddingY === 'sm'
              ? 'py-4 px-4'
              : currentSection?.paddingY === 'md'
              ? 'py-8 px-6'
              : currentSection?.paddingY === 'lg'
              ? 'py-12 px-8'
              : ''
          }`}
          style={{
            backgroundColor: currentSection?.backgroundColor || undefined,
            color: currentSection?.textColor || undefined,
          }}
        >
          {blocks.map((block, index) => {
            const isSelected = selectedBlockId === block.id
            const isFirst = index === 0
            const isLast = index === blocks.length - 1

            return (
              <div
                key={block.id}
                onClick={(e) => {
                  e.stopPropagation()
                  selectBlock(block.id)
                }}
                className={`relative group rounded-lg p-2.5 transition-all ${
                  isSelected
                    ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-white bg-blue-50/15'
                    : 'hover:outline-dashed hover:outline-1 hover:outline-zinc-300'
                }`}
              >
                {/* Floating Action Toolbar on Canvas (Selected Block) */}
                {isSelected && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute -top-11 left-0 z-30 flex items-center gap-1 bg-zinc-900 text-white shadow-xl rounded-lg px-2 py-1 text-xs select-none animate-in fade-in zoom-in-95 duration-100"
                  >
                    {/* Block Badge */}
                    <span className="font-bold text-zinc-300 px-1 border-r border-zinc-700 uppercase text-[10px] tracking-wider">
                      {block.type === 'heading' ? block.level.toUpperCase() : block.type}
                    </span>

                    {/* Image Block Quick Upload Action */}
                    {block.type === 'image' && (
                      <button
                        type="button"
                        title="Upload New Image from Computer"
                        onClick={() => {
                          const fileInput = document.getElementById(`canvas-image-input-${block.id}`) as HTMLInputElement
                          fileInput?.click()
                        }}
                        className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px] transition cursor-pointer mr-1"
                      >
                        <UploadCloud className="w-3 h-3" />
                        Upload
                      </button>
                    )}

                    {/* Quick Heading Level Switcher */}
                    {block.type === 'heading' && (
                      <div className="flex items-center gap-0.5 border-r border-zinc-700 pr-1">
                        {(['h1', 'h2', 'h3', 'h4'] as const).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => updateBlock(block.id, { level: lvl })}
                            className={`px-1.5 py-0.5 rounded text-[11px] font-bold uppercase transition ${
                              block.level === lvl
                                ? 'bg-blue-600 text-white'
                                : 'text-zinc-400 hover:text-white'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Quick Alignment Switcher */}
                    {'align' in block && (
                      <div className="flex items-center gap-0.5 border-r border-zinc-700 pr-1">
                        <button
                          type="button"
                          title="Align Left"
                          onClick={() => updateBlock(block.id, { align: 'left' })}
                          className={`p-1 rounded hover:bg-zinc-800 transition ${
                            block.align === 'left' ? 'text-blue-400' : 'text-zinc-400'
                          }`}
                        >
                          <AlignLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Align Center"
                          onClick={() => updateBlock(block.id, { align: 'center' })}
                          className={`p-1 rounded hover:bg-zinc-800 transition ${
                            block.align === 'center' ? 'text-blue-400' : 'text-zinc-400'
                          }`}
                        >
                          <AlignCenter className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Align Right"
                          onClick={() => updateBlock(block.id, { align: 'right' })}
                          className={`p-1 rounded hover:bg-zinc-800 transition ${
                            block.align === 'right' ? 'text-blue-400' : 'text-zinc-400'
                          }`}
                        >
                          <AlignRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Move Up / Down */}
                    <div className="flex items-center gap-0.5 border-r border-zinc-700 pr-1">
                      <button
                        type="button"
                        title="Move Up"
                        disabled={isFirst}
                        onClick={() => moveBlock(block.id, 'up')}
                        className={`p-1 rounded hover:bg-zinc-800 transition ${
                          isFirst ? 'opacity-30 cursor-not-allowed' : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Move Down"
                        disabled={isLast}
                        onClick={() => moveBlock(block.id, 'down')}
                        className={`p-1 rounded hover:bg-zinc-800 transition ${
                          isLast ? 'opacity-30 cursor-not-allowed' : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Duplicate */}
                    <button
                      type="button"
                      title="Duplicate Block"
                      onClick={() => duplicateBlock(block.id)}
                      className="p-1 rounded hover:bg-zinc-800 text-zinc-300 hover:text-white transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete */}
                    <button
                      type="button"
                      title="Delete Block"
                      onClick={() => removeBlock(block.id)}
                      className="p-1 rounded hover:bg-red-950 text-red-400 hover:text-red-300 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Render Block Content */}
                {renderBlock(block, doc.theme, isSelected, (updates) =>
                  updateBlock(block.id, updates)
                )}
              </div>
            )
          })}

          {blocks.length === 0 && (
            <div className="text-center py-24 text-zinc-400 text-sm">
              Your page is currently empty. Click <span className="font-semibold text-zinc-600">+ Add</span> in the left sidebar to add your first block.
            </div>
          )}
        </div>

        {/* Dynamic Footer */}
        <CanvasFooter />
      </div>
    </main>
  )
}

function renderBlock(
  block: Block,
  theme: any,
  isSelected: boolean,
  onUpdate: (updates: Partial<Block>) => void
) {
  switch (block.type) {
    case 'heading':
      return (
        <HeadingBlockRenderer
          block={block}
          isSelected={isSelected}
          onUpdate={onUpdate as (u: Partial<HeadingBlock>) => void}
        />
      )
    case 'text':
      return (
        <TextBlockRenderer
          block={block}
          isSelected={isSelected}
          onUpdate={onUpdate as (u: Partial<TextBlock>) => void}
        />
      )
    case 'button':
      return (
        <ButtonBlockRenderer
          block={block}
          theme={theme}
          isSelected={isSelected}
          onUpdate={onUpdate as (u: Partial<ButtonBlock>) => void}
        />
      )
    case 'image':
      return (
        <ImageBlockRenderer
          block={block}
          theme={theme}
          isSelected={isSelected}
          onUpdate={onUpdate as (u: Partial<ImageBlock>) => void}
        />
      )
    case 'divider':
      return (
        <DividerBlockRenderer
          block={block}
          isSelected={isSelected}
          onUpdate={onUpdate as (u: Partial<DividerBlock>) => void}
        />
      )
    case 'spacer':
      return (
        <SpacerBlockRenderer
          block={block}
          isSelected={isSelected}
          onUpdate={onUpdate as (u: Partial<SpacerBlock>) => void}
        />
      )
    case 'form':
      return (
        <FormBlockRenderer
          block={block}
          theme={theme}
          isSelected={isSelected}
          onUpdate={onUpdate as (u: Partial<FormBlock>) => void}
        />
      )
    default:
      return null
  }
}

/** Heading block with direct inline auto-resizing editing */
function HeadingBlockRenderer({
  block,
  onUpdate,
}: {
  block: HeadingBlock
  isSelected: boolean
  onUpdate: (updates: Partial<HeadingBlock>) => void
}) {
  const alignClass =
    block.align === 'center'
      ? 'text-center'
      : block.align === 'right'
      ? 'text-right'
      : block.align === 'justify'
      ? 'text-justify'
      : 'text-left'

  const levelClassMap = {
    h1: 'text-3xl sm:text-4xl font-extrabold tracking-tight',
    h2: 'text-2xl sm:text-3xl font-bold tracking-tight',
    h3: 'text-xl sm:text-2xl font-bold',
    h4: 'text-lg sm:text-xl font-bold',
  }
  const sizeClass = levelClassMap[block.level] || levelClassMap.h1

  return (
    <div className="w-full">
      <AutoResizeTextarea
        value={block.text}
        onChange={(text) => onUpdate({ text })}
        placeholder="Type your heading..."
        className={`${alignClass} ${sizeClass} placeholder:text-zinc-300 leading-tight`}
        style={{ color: block.color || undefined }}
      />
    </div>
  )
}

/** Text block with direct inline auto-resizing editing */
function TextBlockRenderer({
  block,
  onUpdate,
}: {
  block: TextBlock
  isSelected: boolean
  onUpdate: (updates: Partial<TextBlock>) => void
}) {
  const alignClass =
    block.align === 'center'
      ? 'text-center'
      : block.align === 'right'
      ? 'text-right'
      : block.align === 'justify'
      ? 'text-justify'
      : 'text-left'

  const sizeMap = {
    sm: 'text-sm',
    base: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
  }
  const sizeClass = sizeMap[block.size] || 'text-base'

  return (
    <div className="w-full">
      <AutoResizeTextarea
        value={block.content}
        onChange={(content) => onUpdate({ content })}
        placeholder="Type your text content here..."
        className={`${alignClass} ${sizeClass} leading-relaxed placeholder:text-zinc-300 opacity-85`}
        style={{ color: block.color || undefined }}
      />
    </div>
  )
}

/** Button block with direct label editing + floating link popover */
function ButtonBlockRenderer({
  block,
  theme,
  isSelected,
  onUpdate,
}: {
  block: ButtonBlock
  theme: any
  isSelected: boolean
  onUpdate: (updates: Partial<ButtonBlock>) => void
}) {
  const radiusMap: Record<string, string> = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    full: 'rounded-full',
  }
  const radius = radiusMap[theme.borderRadius] || 'rounded-md'

  const isLightColor = (hex: string) => {
    const clean = hex?.replace('#', '') || ''
    if (clean.length !== 6) return false
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.65
  }

  let btnStyle = 'text-white'
  let inlineStyle: React.CSSProperties = {
    backgroundColor: theme.primaryColor || '#18181b',
    color: isLightColor(theme.primaryColor || '#18181b') ? '#18181b' : '#ffffff',
  }
  if (block.variant === 'secondary') {
    inlineStyle = {
      backgroundColor: theme.accentColor || '#2563eb',
      color: isLightColor(theme.accentColor || '#2563eb') ? '#18181b' : '#ffffff',
    }
  }
  if (block.variant === 'outline') {
    btnStyle = 'border-2 bg-transparent'
    inlineStyle = {
      borderColor: theme.primaryColor || '#18181b',
      color: theme.primaryColor || theme.textColor || '#18181b',
    }
  }

  const containerAlign =
    block.align === 'center'
      ? 'items-center justify-center'
      : block.align === 'right'
      ? 'items-end justify-end'
      : 'items-start justify-start'

  return (
    <div className={`flex flex-col ${containerAlign} space-y-2`}>
      <div
        className={`inline-flex items-center px-5 py-2.5 text-sm font-semibold shadow-xs ${radius} ${btnStyle} transition-all`}
        style={inlineStyle}
      >
        <input
          type="text"
          value={block.label}
          onChange={(e) => onUpdate({ label: e.target.value })}
          placeholder="Button Label"
          className="bg-transparent border-none outline-none text-center font-semibold placeholder:text-white/60 focus:ring-0 p-0 m-0"
          style={{ width: `${Math.max(block.label.length, 6)}ch` }}
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      {/* Floating mini-toolbar when button is selected */}
      {isSelected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-2 bg-white border border-zinc-200 shadow-md rounded-lg p-1.5 text-xs text-zinc-700 animate-in fade-in"
        >
          <Link2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <input
            type="text"
            value={block.url}
            onChange={(e) => onUpdate({ url: e.target.value })}
            placeholder="Target URL (e.g. #contact or https://...)"
            className="bg-zinc-50 border border-zinc-200 rounded px-2 py-0.5 text-xs font-mono text-zinc-800 w-48 outline-none focus:border-blue-500"
          />

          <div className="flex items-center gap-1 border-l border-zinc-200 pl-2">
            {(['primary', 'secondary', 'outline'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onUpdate({ variant: v })}
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium capitalize transition ${
                  block.variant === v
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          <button
            type="button"
            title={block.target === '_blank' ? 'Opens in new tab' : 'Opens in same tab'}
            onClick={() => onUpdate({ target: block.target === '_blank' ? '_self' : '_blank' })}
            className={`p-1 rounded text-[10px] font-mono transition ${
              block.target === '_blank'
                ? 'bg-blue-100 text-blue-700 font-semibold'
                : 'text-zinc-400 hover:text-zinc-700'
            }`}
          >
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  )
}

/** Image block with direct file upload, caption editing + presets */
function ImageBlockRenderer({
  block,
  theme,
  isSelected,
  onUpdate,
}: {
  block: ImageBlock
  theme: any
  isSelected: boolean
  onUpdate: (updates: Partial<ImageBlock>) => void
}) {
  const [isUploading, setIsUploading] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const radiusMap: Record<string, string> = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-2xl',
    full: 'rounded-full',
  }
  const radius = block.rounded
    ? radiusMap[block.rounded] || 'rounded-md'
    : radiusMap[theme.borderRadius] || 'rounded-md'

  const aspectMap: Record<string, string> = {
    auto: '',
    square: 'aspect-square object-cover',
    video: 'aspect-video object-cover',
    portrait: 'aspect-[4/5] object-cover',
  }
  const aspectClass = aspectMap[block.aspectRatio || 'auto'] || ''

  const alignClass =
    block.align === 'center'
      ? 'text-center'
      : block.align === 'right'
      ? 'text-right'
      : 'text-left'

  const handleFileProcess = async (file: File) => {
    setIsUploading(true)
    const res = await uploadImageFile(file)
    setIsUploading(false)
    if (res.success && res.url) {
      onUpdate({ url: res.url, alt: file.name.replace(/\.[^/.]+$/, '') })
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFileProcess(file)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      handleFileProcess(file)
    }
  }

  const quickPresets = [
    { label: 'Workspace', url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&q=80' },
    { label: 'Minimal', url: 'https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?w=800&q=80' },
    { label: 'Creative', url: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=800&q=80' },
    { label: 'Tech', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80' },
  ]

  return (
    <div className={`${alignClass} w-full space-y-2`}>
      {/* Hidden File Input for Canvas trigger */}
      <input
        id={`canvas-image-input-${block.id}`}
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragOver(true)
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`relative inline-block group max-w-full transition ${
          isDragOver ? 'ring-4 ring-blue-500 ring-offset-2' : ''
        }`}
      >
        <img
          src={block.url}
          alt={block.alt}
          className={`inline-block max-h-96 w-auto ${aspectClass} ${radius} shadow-sm transition duration-200`}
        />

        {/* Uploading State Overlay */}
        {isUploading && (
          <div
            className={`absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center text-white ${radius} z-20`}
          >
            <Loader2 className="w-8 h-8 text-white animate-spin mb-2" />
            <span className="text-xs font-semibold">Uploading to Toaststick...</span>
          </div>
        )}

        {/* Selected Overlay Quick Action */}
        {!isUploading && isSelected && (
          <div className="absolute bottom-3 right-3 z-10 animate-in fade-in">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                fileInputRef.current?.click()
              }}
              className="px-3 py-1.5 bg-zinc-900/90 hover:bg-zinc-900 text-white text-xs font-semibold rounded-lg shadow-lg backdrop-blur-sm flex items-center gap-1.5 transition transform hover:scale-105 cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Upload Photo
            </button>
          </div>
        )}
      </div>

      {/* Editable caption */}
      <div>
        <input
          type="text"
          value={block.caption || ''}
          onChange={(e) => onUpdate({ caption: e.target.value })}
          placeholder="Click to add image caption (optional)..."
          className="text-xs text-zinc-400 text-center bg-transparent border-none outline-none focus:text-zinc-700 w-full max-w-sm"
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      {/* Floating Toolbar when Image is selected */}
      {isSelected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="inline-flex flex-col sm:flex-row items-center gap-2 bg-white border border-zinc-200 shadow-md rounded-lg p-2 text-xs text-zinc-700 mx-auto"
        >
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-900 hover:bg-black text-white text-xs font-semibold transition cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Upload File
          </button>

          <div className="flex items-center gap-1.5 w-full sm:w-auto border-t sm:border-t-0 sm:border-l border-zinc-200 pt-1 sm:pt-0 sm:pl-2">
            <span className="text-[11px] font-semibold text-zinc-400">URL:</span>
            <input
              type="text"
              value={block.url}
              onChange={(e) => onUpdate({ url: e.target.value })}
              placeholder="https://..."
              className="bg-zinc-50 border border-zinc-200 rounded px-2 py-0.5 text-xs font-mono text-zinc-800 w-44 outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-1 border-t sm:border-t-0 sm:border-l border-zinc-200 pt-1 sm:pt-0 sm:pl-2">
            <span className="text-[10px] text-zinc-400">Presets:</span>
            {quickPresets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onUpdate({ url: preset.url })}
                className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/** Divider block with style switcher */
function DividerBlockRenderer({
  block,
  isSelected,
  onUpdate,
}: {
  block: DividerBlock
  isSelected: boolean
  onUpdate: (updates: Partial<DividerBlock>) => void
}) {
  return (
    <div className="relative py-2">
      <hr
        className={`border-zinc-300 ${
          block.style === 'dashed'
            ? 'border-dashed'
            : block.style === 'dotted'
            ? 'border-dotted'
            : 'border-solid'
        }`}
        style={{ borderWidth: `${block.thickness}px` }}
      />
      {isSelected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute -top-3 right-0 flex items-center gap-1 bg-white border border-zinc-200 shadow-sm rounded-md px-1.5 py-0.5 text-[10px]"
        >
          {(['solid', 'dashed', 'dotted'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onUpdate({ style: s })}
              className={`px-1 py-0.5 rounded capitalize ${
                block.style === s ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Spacer block with visual indicator and height selector */
function SpacerBlockRenderer({
  block,
  isSelected,
  onUpdate,
}: {
  block: SpacerBlock
  isSelected: boolean
  onUpdate: (updates: Partial<SpacerBlock>) => void
}) {
  const heightMap = { sm: 'h-4', md: 'h-8', lg: 'h-16', xl: 'h-24' }
  const labelMap = { sm: '16px', md: '32px', lg: '64px', xl: '96px' }

  return (
    <div className="relative w-full">
      <div
        className={`${heightMap[block.height]} w-full rounded border border-dashed border-zinc-200/80 flex items-center justify-center text-[10px] text-zinc-300 font-mono transition`}
      >
        Spacer ({labelMap[block.height]})
      </div>
      {isSelected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute -top-3 right-0 flex items-center gap-1 bg-white border border-zinc-200 shadow-sm rounded-md px-1.5 py-0.5 text-[10px]"
        >
          {(['sm', 'md', 'lg', 'xl'] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => onUpdate({ height: h })}
              className={`px-1.5 py-0.5 rounded uppercase font-semibold ${
                block.height === h ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              {h}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Form block with editable submit label */
function FormBlockRenderer({
  block,
  theme,
  onUpdate,
}: {
  block: FormBlock
  theme: any
  isSelected: boolean
  onUpdate: (updates: Partial<FormBlock>) => void
}) {
  const radiusMap: Record<string, string> = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    full: 'rounded-2xl',
  }
  const inputRadiusMap: Record<string, string> = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    full: 'rounded-full',
  }
  const cardRadius = radiusMap[theme?.borderRadius] || 'rounded-xl'
  const inputRadius = inputRadiusMap[theme?.borderRadius] || 'rounded-lg'

  const alignClass =
    block.align === 'left'
      ? 'mr-auto'
      : block.align === 'right'
      ? 'ml-auto'
      : 'mx-auto'

  return (
    <div className={`border border-zinc-200 ${cardRadius} p-6 bg-zinc-50/60 max-w-md w-full ${alignClass} space-y-4`}>
      {block.fields.map((f) => (
        <div key={f.id} className="space-y-1">
          <label className="block text-xs font-semibold text-zinc-700">{f.label}</label>
          {f.type === 'textarea' ? (
            <textarea
              rows={2}
              placeholder={f.placeholder}
              disabled
              className={`w-full text-xs p-2.5 ${cardRadius} border border-zinc-200 bg-white`}
            />
          ) : (
            <input
              type={f.type}
              placeholder={f.placeholder}
              disabled
              className={`w-full text-xs p-2.5 ${inputRadius} border border-zinc-200 bg-white`}
            />
          )}
        </div>
      ))}

      <div className="pt-2">
        <div
          className={`w-full py-2.5 text-white ${inputRadius} text-xs font-semibold text-center flex items-center justify-center`}
          style={{ backgroundColor: theme?.primaryColor || '#18181b' }}
        >
          <input
            type="text"
            value={block.submitLabel}
            onChange={(e) => onUpdate({ submitLabel: e.target.value })}
            placeholder="Submit Label"
            className="bg-transparent border-none outline-none text-center font-semibold text-white placeholder:text-white/60 focus:ring-0 p-0 m-0"
            style={{ width: `${Math.max(block.submitLabel.length, 6)}ch` }}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      </div>
    </div>
  )
}
