import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useEditorStore } from '../store/editorStore'
import type {
  Block,
  ButtonBlock,
  CardBlock,
  CarouselBlock,
  DividerBlock,
  EmbedBlock,
  FormBlock,
  HeadingBlock,
  ImageBlock,
  SpacerBlock,
  TestimonialBlock,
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
      className={`transition-all select-none group/nav relative cursor-pointer ${
        isHeaderSelected ? 'ring-2 ring-inset ring-blue-500/80' : 'hover:outline-dashed hover:outline-1 hover:outline-zinc-300/60'
      } ${
        nav.sticky ? 'sticky top-0 z-20' : ''
      } ${
        isFloatingPill
          ? 'my-4 py-2.5 px-5 rounded-full bg-white/80 backdrop-blur-md border border-zinc-200/80 shadow-xs flex items-center justify-between flex-wrap gap-3 mx-auto max-w-xl'
          : isCenteredBrand
          ? 'py-5 px-6 sm:px-10 border-b flex flex-col items-center gap-3 text-center'
          : isFullWidth
          ? 'py-4 px-6 sm:px-10 border-b flex items-center justify-between flex-wrap gap-3 backdrop-blur-xs'
          : isTransparent
          ? 'py-4 px-6 sm:px-10 flex items-center justify-between flex-wrap gap-3 bg-transparent'
          : 'py-4 px-6 sm:px-10 border-b flex items-center justify-between flex-wrap gap-3'
      }`}
      style={{
        backgroundColor: !isFloatingPill && !isTransparent && nav.sticky ? doc.theme.backgroundColor : undefined,
        borderColor: !isFloatingPill && !isTransparent ? 'color-mix(in srgb, currentColor 20%, transparent)' : undefined,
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
          className="font-bold text-base tracking-tight bg-transparent border-none outline-none hover:bg-zinc-100/50 focus:bg-white focus:ring-1 focus:ring-purple-400 px-1 py-0.5 rounded cursor-text transition min-w-0 max-w-full"
          style={{
            color: doc.theme.textColor,
            fontFamily: `var(--font-${doc.theme.fontFamily})`,
          }}
        />
      </div>

      {/* Navigation Links */}
      <nav className={`flex items-center flex-wrap gap-4 sm:gap-6 ${isCenteredBrand ? 'justify-center' : ''}`}>
        {links.map((link) => {
          const isCurrentActive =
            (link.pageId && link.pageId === activePageId) ||
            (doc.pages?.find((p) => p.id === activePageId)?.slug === link.url)

          return (
            <button
              key={link.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                if (link.url.startsWith('#')) {
                  const targetSlug = link.url.slice(1)
                  const activeSec = (doc.pages?.find((p) => p.id === activePageId)?.sections || doc.sections).find((s) => s.slug === targetSlug)
                  if (activeSec) {
                    const el = document.querySelector(`[data-section-id="${activeSec.id}"]`)
                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  return
                }
                const targetPage = doc.pages?.find(
                  (p) => p.id === link.pageId || p.slug === link.url
                )
                if (targetPage) {
                  setActivePage(targetPage.id)
                }
              }}
              className={`text-sm transition px-1.5 py-0.5 rounded cursor-pointer ${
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
      className={`px-6 sm:px-10 py-8 border-t transition-all select-none group/footer relative cursor-pointer ${
        isFooterSelected ? 'ring-2 ring-inset ring-blue-500/80' : 'hover:outline-dashed hover:outline-1 hover:outline-zinc-300/60'
      } ${
        isSocialsCentered
          ? 'text-center flex flex-col items-center gap-3'
          : isColumns
          ? 'grid grid-cols-1 sm:grid-cols-3 gap-6'
          : 'flex flex-col sm:flex-row items-center justify-between gap-3 text-xs'
      }`}
      style={{
        borderColor: 'color-mix(in srgb, currentColor 18%, transparent)',
      }}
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
    updateSection,
    addSection,
    removeSection,
    moveSection,
    duplicateSection,
  } = useEditorStore()

  const sections = getActiveSections()
  const [resizingInfo, setResizingInfo] = useState<{ id: string; height: number } | null>(null)

  const startResize = (e: React.MouseEvent, sectionId: string, sectionEl: HTMLElement | null) => {
    e.preventDefault()
    e.stopPropagation()
    const startY = e.clientY
    const startHeight = sectionEl ? sectionEl.getBoundingClientRect().height : 200
    setResizingInfo({ id: sectionId, height: Math.round(startHeight) })

    const onMove = (moveEvt: MouseEvent) => {
      const next = Math.max(80, Math.min(1200, Math.round(startHeight + (moveEvt.clientY - startY))))
      setResizingInfo({ id: sectionId, height: next })
      updateSection(sectionId, { minHeight: next }, false)
    }

    const onUp = () => {
      setResizingInfo(null)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return (
    <main
      onClick={() => {
        selectBlock(null)
        selectSection(null)
        selectArea(null)
      }}
      className="flex-1 bg-zinc-100/70 pb-36 overflow-y-auto flex justify-center items-start cursor-default min-w-0"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white transition-all duration-200 min-h-[640px] shadow-sm border-x border-zinc-200/80 overflow-x-clip ${
          viewport === 'mobile' ? 'w-[375px] my-6 rounded-xl border shrink-0' : 'w-full'
        }`}
        style={{
          backgroundColor: doc.theme.backgroundColor,
          color: doc.theme.textColor,
          fontFamily: `var(--font-${doc.theme.fontFamily})`,
        }}
      >
        {/* Dynamic Header / Navbar */}
        <CanvasNavbar />

        {sections.map((section, sectionIdx) => {
          const container = section.containers[0]
          const blocks = container?.blocks || []
          const isSecSelected = selectedSectionId === section.id
          const layout = container?.layout || 'stack'
          const gapClass =
            container?.gap === 'sm' ? 'gap-3' : container?.gap === 'lg' ? 'gap-8' : 'gap-5'
          const vAlignClass =
            container?.verticalAlign === 'center'
              ? 'items-center'
              : container?.verticalAlign === 'end'
              ? 'items-end'
              : 'items-start'

          let containerClass = `flex flex-col ${gapClass} max-w-[1440px] mx-auto w-full`
          let containerStyle: React.CSSProperties = {}
          if (layout === 'columns-2') {
            containerClass = `grid ${gapClass} ${vAlignClass} max-w-[1440px] mx-auto w-full ${
              viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
            }`
            if (viewport !== 'mobile' && container?.columnRatio === '1-2') {
              containerClass = `grid ${gapClass} ${vAlignClass} max-w-[1440px] mx-auto w-full`
              containerStyle = { gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr)' }
            } else if (viewport !== 'mobile' && container?.columnRatio === '2-1') {
              containerClass = `grid ${gapClass} ${vAlignClass} max-w-[1440px] mx-auto w-full`
              containerStyle = { gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' }
            }
          } else if (layout === 'columns-3') {
            containerClass = `grid ${gapClass} ${vAlignClass} max-w-[1440px] mx-auto w-full ${
              viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`
          }

          return (
            <section
              key={section.id}
              data-section-id={section.id}
              onClick={(e) => {
                e.stopPropagation()
                selectSection(section.id)
              }}
              className={`group/section transition-colors relative px-6 sm:px-10 ${
                section.minHeight ? 'flex flex-col justify-center' : ''
              } ${
                isSecSelected
                  ? 'ring-2 ring-inset ring-purple-500/75'
                  : 'hover:ring-1 hover:ring-inset hover:ring-zinc-400/35'
              } ${
                section.paddingY === 'none'
                  ? 'py-2'
                  : section.paddingY === 'sm'
                  ? 'py-6'
                  : section.paddingY === 'lg'
                  ? 'py-14'
                  : 'py-8'
              }`}
              style={{
                backgroundColor: section.backgroundColor || undefined,
                backgroundImage: section.backgroundImage ? `url("${section.backgroundImage}")` : undefined,
                backgroundSize: section.backgroundImage ? 'cover' : undefined,
                backgroundPosition: section.backgroundImage ? section.backgroundPosition || 'center' : undefined,
                backgroundRepeat: section.backgroundImage ? 'no-repeat' : undefined,
                color: section.textColor || undefined,
                minHeight: section.minHeight ? `${section.minHeight}px` : undefined,
                marginTop: section.marginTop ? `${section.marginTop}px` : undefined,
                zIndex: section.zIndex ?? (section.marginTop && section.marginTop < 0 ? 10 : undefined),
              }}
            >
              {/* Background Image Tint / Dark Overlay */}
              {section.backgroundImage && (section.backgroundOverlay ?? 0) > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundColor: section.backgroundOverlayColor || '#000000',
                    opacity: Math.min(95, Math.max(0, section.backgroundOverlay ?? 0)) / 100,
                  }}
                />
              )}
              {/* Section Quick Controls */}
              <div
                onClick={(e) => e.stopPropagation()}
                className={`absolute top-2 right-3 z-20 flex items-center gap-1 bg-zinc-900/90 text-white text-[10px] rounded-md px-1.5 py-0.5 shadow transition ${
                  isSecSelected ? 'opacity-100' : 'opacity-0 group-hover/section:opacity-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectSection(section.id)}
                  className="font-semibold px-1 cursor-pointer hover:text-blue-300"
                  title="Edit Section"
                >
                  {section.name || `Section ${sectionIdx + 1}`}
                </button>
                <span className="text-zinc-600">|</span>
                <button
                  type="button"
                  disabled={sectionIdx === 0}
                  onClick={() => moveSection(section.id, 'up')}
                  className="p-0.5 hover:bg-zinc-700 rounded disabled:opacity-30 cursor-pointer"
                  title="Move Section Up"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={sectionIdx === sections.length - 1}
                  onClick={() => moveSection(section.id, 'down')}
                  className="p-0.5 hover:bg-zinc-700 rounded disabled:opacity-30 cursor-pointer"
                  title="Move Section Down"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => duplicateSection(section.id)}
                  className="p-0.5 hover:bg-zinc-700 rounded cursor-pointer"
                  title="Duplicate Section"
                >
                  <Copy className="w-3 h-3" />
                </button>
                {sections.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSection(section.id)}
                    className="p-0.5 hover:bg-red-600 rounded cursor-pointer"
                    title="Delete Section"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className={`${containerClass} relative z-10`} style={containerStyle}>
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
                className={`relative group rounded-lg transition-all ${
                  isSelected
                    ? 'ring-2 ring-blue-500 ring-offset-4 bg-blue-50/10'
                    : 'hover:outline-dashed hover:outline-1 hover:outline-zinc-300/70 hover:outline-offset-4'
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
                  <div className="col-span-full text-center py-14 opacity-50 text-sm">
                    Empty section. Select it and click <span className="font-semibold">+ Add</span> in the left sidebar to add blocks.
                  </div>
                )}
              </div>

              {/* Bottom Drag Handle to Resize Section Height */}
              <div
                onMouseDown={(e) => startResize(e, section.id, e.currentTarget.parentElement)}
                title="Drag to resize section height"
                className={`absolute bottom-0 left-0 right-0 h-2.5 cursor-ns-resize flex items-center justify-center transition ${
                  resizingInfo?.id === section.id
                    ? 'opacity-100'
                    : 'opacity-0 group-hover/section:opacity-100'
                }`}
              >
                <div className="w-14 h-1 rounded-full bg-purple-500/80" />
                {resizingInfo?.id === section.id && (
                  <span className="ml-2 px-1.5 py-0.5 rounded bg-zinc-900 text-white text-[10px] font-mono shadow">
                    {resizingInfo.height}px
                  </span>
                )}
              </div>
            </section>
          )
        })}

        {/* Add Section Quick Preset Strip */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="px-6 py-4 border-t border-dashed border-zinc-400/30 flex items-center justify-center flex-wrap gap-2 text-[11px]"
        >
          <span className="opacity-55 font-medium mr-1">Add Section:</span>
          {[
            { id: 'hero' as const, label: 'Hero Banner' },
            { id: 'blank' as const, label: 'Blank' },
            { id: 'columns-2' as const, label: '2-Col Split' },
            { id: 'columns-3' as const, label: '3-Col Grid' },
            { id: 'carousel' as const, label: 'Carousel' },
            { id: 'cta' as const, label: 'CTA Banner' },
          ].map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => addSection(preset.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-current/20 hover:border-current/50 opacity-75 hover:opacity-100 transition cursor-pointer font-medium"
            >
              <Plus className="w-3 h-3" />
              {preset.label}
            </button>
          ))}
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
    case 'carousel':
      return <CarouselBlockRenderer block={block} theme={theme} />
    case 'card':
      return <CardBlockRenderer block={block} theme={theme} />
    case 'testimonial':
      return <TestimonialBlockRenderer block={block} theme={theme} />
    case 'embed':
      return <EmbedBlockRenderer block={block} theme={theme} />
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
    <div className={`w-full ${block.align === 'center' ? 'max-w-4xl mx-auto' : ''}`}>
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
    <div className={`w-full ${block.align === 'center' ? 'max-w-2xl mx-auto' : ''}`}>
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
    <div
      className={`border ${cardRadius} p-6 sm:p-8 max-w-xl w-full ${alignClass} space-y-4`}
      style={{
        backgroundColor: 'rgba(128, 128, 128, 0.08)',
        borderColor: 'rgba(128, 128, 128, 0.25)',
      }}
    >
      {block.fields.map((f) => (
        <div key={f.id} className="space-y-1.5 text-left">
          <label className="block text-xs font-semibold opacity-90">{f.label}</label>
          {f.type === 'textarea' ? (
            <textarea
              rows={3}
              placeholder={f.placeholder}
              disabled
              className={`w-full text-sm p-3 ${cardRadius} border`}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.92)',
                color: '#18181b',
                borderColor: 'rgba(128, 128, 128, 0.3)',
              }}
            />
          ) : (
            <input
              type={f.type}
              placeholder={f.placeholder}
              disabled
              className={`w-full text-sm p-3 ${inputRadius} border`}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.92)',
                color: '#18181b',
                borderColor: 'rgba(128, 128, 128, 0.3)',
              }}
            />
          )}
        </div>
      ))}

      <div className="pt-2">
        <div
          className={`w-full py-3 text-white ${inputRadius} text-sm font-semibold text-center flex items-center justify-center`}
          style={{
            backgroundColor: theme?.primaryColor || '#18181b',
            color:
              (theme?.primaryColor || '').toLowerCase() === '#ffffff' ||
              (theme?.primaryColor || '').toLowerCase() === '#f5f4f0'
                ? '#18181b'
                : '#ffffff',
          }}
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

/** Carousel / Image Slider block with working arrows, dots & autoplay */
function CarouselBlockRenderer({ block, theme }: { block: CarouselBlock; theme: any }) {
  const slides = block.slides || []
  const [index, setIndex] = useState(0)

  const safeIndex = slides.length > 0 ? index % slides.length : 0

  useEffect(() => {
    if (!block.autoplay || slides.length <= 1) return
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length)
    }, block.intervalMs || 4000)
    return () => window.clearInterval(timer)
  }, [block.autoplay, block.intervalMs, slides.length])

  const radiusMap: Record<string, string> = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-xl',
    full: 'rounded-2xl',
  }
  const aspectMap: Record<string, string> = {
    auto: '',
    video: 'aspect-video',
    square: 'aspect-square',
    portrait: 'aspect-[4/5]',
  }
  const radius = radiusMap[theme?.borderRadius] || 'rounded-lg'
  const aspect = aspectMap[block.aspectRatio || 'video'] || 'aspect-video'

  if (slides.length === 0) {
    return (
      <div className={`w-full py-12 text-center border border-dashed border-zinc-400/40 ${radius} text-xs opacity-60`}>
        No slides yet. Add slides from the right sidebar.
      </div>
    )
  }

  const current = slides[safeIndex]

  return (
    <div className={`relative w-full overflow-hidden ${radius} bg-black/5`}>
      <div className={`w-full ${aspect} relative`}>
        <img
          src={current.url}
          alt={current.alt || current.title || 'Slide'}
          className="w-full h-full object-cover transition-opacity duration-300"
        />
        {(current.title || current.caption) && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-4 sm:p-6 text-white text-left">
            {current.title && <div className="font-bold text-base sm:text-lg leading-tight">{current.title}</div>}
            {current.caption && <div className="text-xs sm:text-sm opacity-90 mt-1">{current.caption}</div>}
          </div>
        )}
      </div>

      {block.showArrows && slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIndex((prev) => (prev - 1 + slides.length) % slides.length)
            }}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-zinc-900 shadow flex items-center justify-center cursor-pointer transition"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIndex((prev) => (prev + 1) % slides.length)
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-zinc-900 shadow flex items-center justify-center cursor-pointer transition"
            aria-label="Next slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {block.showDots && slides.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setIndex(i)
              }}
              className={`w-2 h-2 rounded-full transition cursor-pointer ${
                i === safeIndex ? 'bg-white scale-110' : 'bg-white/50 hover:bg-white/80'
              }`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/** Editorial Feature / Service Card block */
function CardBlockRenderer({ block, theme }: { block: CardBlock; theme: any }) {
  const radiusMap: Record<string, string> = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-xl',
    full: 'rounded-2xl',
  }
  const radius = radiusMap[theme?.borderRadius] || 'rounded-lg'
  const alignClass =
    block.align === 'center' ? 'text-center' : block.align === 'right' ? 'text-right' : 'text-left'

  return (
    <div
      className={`border ${radius} overflow-hidden transition-shadow h-full flex flex-col ${alignClass}`}
      style={{
        backgroundColor: block.backgroundColor || 'rgba(128,128,128,0.06)',
        color: block.textColor || undefined,
        borderColor: block.borderColor || 'rgba(128,128,128,0.22)',
      }}
    >
      {block.imageUrl && (
        <div className="w-full aspect-video overflow-hidden">
          <img src={block.imageUrl} alt={block.title} className="w-full h-full object-cover" />
        </div>
      )}
      <div className="p-5 sm:p-6 space-y-2.5 flex-1 flex flex-col">
        {block.eyebrow && (
          <div className="text-[11px] font-bold uppercase tracking-widest opacity-60">
            {block.eyebrow}
          </div>
        )}
        <h3 className="text-lg sm:text-xl font-bold leading-snug">{block.title}</h3>
        <p className="text-sm leading-relaxed opacity-80 flex-1">{block.description}</p>
        {block.buttonLabel && (
          <div className="pt-2">
            <span
              className={`inline-flex items-center px-4 py-2 text-xs font-semibold ${radius}`}
              style={{
                backgroundColor: theme?.primaryColor || '#18181b',
                color: '#ffffff',
              }}
            >
              {block.buttonLabel}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

/** Editorial Testimonial / Quote block */
function TestimonialBlockRenderer({ block, theme }: { block: TestimonialBlock; theme: any }) {
  const radiusMap: Record<string, string> = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-xl',
    full: 'rounded-2xl',
  }
  const radius = radiusMap[theme?.borderRadius] || 'rounded-lg'
  const alignClass =
    block.align === 'center' ? 'text-center items-center' : block.align === 'right' ? 'text-right items-end' : 'text-left items-start'

  return (
    <blockquote
      className={`border ${radius} p-6 sm:p-8 flex flex-col gap-4 ${alignClass}`}
      style={{
        backgroundColor: 'rgba(128,128,128,0.06)',
        borderColor: 'rgba(128,128,128,0.22)',
      }}
    >
      <p className="text-lg sm:text-xl leading-relaxed font-medium">“{block.quote}”</p>
      <footer className="flex items-center gap-3 text-xs">
        {block.avatarUrl && (
          <img
            src={block.avatarUrl}
            alt={block.author}
            className="w-10 h-10 rounded-full object-cover border border-current/15"
          />
        )}
        <div className={block.align === 'center' ? 'text-left' : ''}>
          <div className="font-bold text-sm">{block.author}</div>
          {block.role && <div className="opacity-65">{block.role}</div>}
        </div>
      </footer>
    </blockquote>
  )
}

/** Responsive Video / Embed block (YouTube, Vimeo, MP4, custom iframe) */
function toEmbedUrl(raw: string): { kind: 'video' | 'iframe'; src: string } {
  const url = (raw || '').trim()
  if (!url) return { kind: 'iframe', src: '' }
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) return { kind: 'video', src: url }
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/)
  if (ytMatch) return { kind: 'iframe', src: `https://www.youtube.com/embed/${ytMatch[1]}` }
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vimeoMatch) return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` }
  return { kind: 'iframe', src: url }
}

function EmbedBlockRenderer({ block, theme }: { block: EmbedBlock; theme: any }) {
  const radiusMap: Record<string, string> = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-xl',
    full: 'rounded-2xl',
  }
  const radius = radiusMap[theme?.borderRadius] || 'rounded-lg'
  const { kind, src } = toEmbedUrl(block.url)

  if (!src) {
    return (
      <div className={`w-full aspect-video border border-dashed border-zinc-400/40 ${radius} flex items-center justify-center text-xs opacity-60`}>
        Paste a YouTube, Vimeo, or MP4 URL in the right sidebar.
      </div>
    )
  }

  return (
    <div className={`w-full aspect-video overflow-hidden ${radius} bg-black/10`}>
      {kind === 'video' ? (
        <video src={src} controls className="w-full h-full object-cover" />
      ) : (
        <iframe
          src={src}
          title="Embedded media"
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}
    </div>
  )
}
