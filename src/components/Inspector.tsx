import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Check,
  Link as LinkIcon,
  Loader2,
  Palette,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { useEditorStore } from '../store/editorStore'
import type { Block, ImageBlock, Theme } from '../types/schema'
import { uploadImageFile } from '../utils/upload'

export function Inspector() {
  const {
    doc,
    selectedBlockId,
    selectedSectionId,
    selectedArea,
    selectBlock,
    selectSection,
    selectArea,
    updateBlock,
    updateTheme,
    updateSection,
    updateNavbar,
    updateFooter,
    getActiveSections,
  } = useEditorStore()
  const [showCustomColors, setShowCustomColors] = useState(false)

  const activeSections = getActiveSections()
  const selectedSection = selectedSectionId
    ? activeSections.find((s) => s.id === selectedSectionId) || null
    : null

  // Find currently selected block on the active page
  let selectedBlock: Block | null = null
  for (const s of activeSections) {
    for (const c of s.containers) {
      const b = c.blocks.find((x) => x.id === selectedBlockId)
      if (b) {
        selectedBlock = b
        break
      }
    }
  }

  // If Header is selected, show Header Editor in Right Sidebar
  if (!selectedBlock && selectedArea === 'header' && doc.navbar) {
    return (
      <aside className="w-80 border-l border-zinc-200 bg-white p-4 overflow-y-auto h-[calc(100vh-3.5rem)] select-none">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-2 mb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Edit Header
          </span>
          <button
            onClick={() => selectArea(null)}
            className="text-xs text-zinc-500 hover:text-zinc-900 font-medium cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-zinc-600 font-medium mb-1">Brand Title</label>
            <input
              type="text"
              value={doc.navbar.brandText}
              onChange={(e) => updateNavbar({ brandText: e.target.value })}
              className="w-full p-2 border border-zinc-200 rounded-md"
              placeholder="Brand Name"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-zinc-600 font-medium">Layout</label>
            {[
              { id: 'minimal-split', label: 'Minimal Split (Brand Left, Links Right)' },
              { id: 'floating-pill', label: 'Floating Pill Dock (Modern SaaS)' },
              { id: 'centered-brand', label: 'Centered Luxury Brand' },
              { id: 'transparent', label: 'Transparent Hero Overlay' },
              { id: 'full-width', label: 'Full Width Bordered' },
            ].map((layout) => (
              <button
                key={layout.id}
                onClick={() => updateNavbar({ layout: layout.id as any })}
                className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition cursor-pointer ${
                  doc.navbar?.layout === layout.id
                    ? 'bg-zinc-900 text-white font-medium'
                    : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400'
                }`}
              >
                {layout.label}
              </button>
            ))}
          </div>

          <label className="flex items-center justify-between pt-1 text-zinc-700 font-medium cursor-pointer">
            <span>Sticky Top Navbar</span>
            <input
              type="checkbox"
              checked={doc.navbar.sticky}
              onChange={(e) => updateNavbar({ sticky: e.target.checked })}
              className="rounded text-zinc-900 cursor-pointer"
            />
          </label>

          {/* Header Links */}
          <div className="pt-3 border-t border-zinc-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-700">Header Links</span>
              <button
                type="button"
                onClick={() => {
                  const current = doc.navbar?.links || []
                  updateNavbar({
                    links: [
                      ...current,
                      { id: `nl-${Date.now()}`, label: 'New Link', url: '/', isExternal: false },
                    ],
                  })
                }}
                className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Link
              </button>
            </div>

            {(doc.navbar.links || []).map((link, idx) => (
              <div key={link.id} className="p-2 rounded-lg border border-zinc-200 bg-zinc-50 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={link.label}
                    onChange={(e) => {
                      const next = [...(doc.navbar?.links || [])]
                      next[idx] = { ...link, label: e.target.value }
                      updateNavbar({ links: next })
                    }}
                    placeholder="Label"
                    className="flex-1 min-w-0 px-2 py-1 text-xs border border-zinc-200 rounded bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = (doc.navbar?.links || []).filter((_, i) => i !== idx)
                      updateNavbar({ links: next })
                    }}
                    className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                    title="Remove link"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={link.url}
                  onChange={(e) => {
                    const next = [...(doc.navbar?.links || [])]
                    next[idx] = { ...link, url: e.target.value }
                    updateNavbar({ links: next })
                  }}
                  placeholder="/about or https://..."
                  className="w-full px-2 py-1 text-[11px] font-mono border border-zinc-200 rounded bg-white text-zinc-600"
                />
              </div>
            ))}
          </div>

          {/* Header CTA Button */}
          <div className="pt-3 border-t border-zinc-100 space-y-2">
            <label className="flex items-center justify-between text-zinc-700 font-semibold cursor-pointer">
              <span>Header CTA Button</span>
              <input
                type="checkbox"
                checked={!!doc.navbar.ctaButton?.enabled}
                onChange={(e) =>
                  updateNavbar({
                    ctaButton: {
                      enabled: e.target.checked,
                      label: doc.navbar?.ctaButton?.label || 'Get Started',
                      url: doc.navbar?.ctaButton?.url || '#contact',
                      variant: doc.navbar?.ctaButton?.variant || 'primary',
                    },
                  })
                }
                className="rounded text-zinc-900 cursor-pointer"
              />
            </label>
            {doc.navbar.ctaButton?.enabled && (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={doc.navbar.ctaButton.label}
                  onChange={(e) =>
                    updateNavbar({
                      ctaButton: { ...doc.navbar!.ctaButton!, label: e.target.value },
                    })
                  }
                  placeholder="Button Label"
                  className="w-full p-2 border border-zinc-200 rounded-md"
                />
                <input
                  type="text"
                  value={doc.navbar.ctaButton.url}
                  onChange={(e) =>
                    updateNavbar({
                      ctaButton: { ...doc.navbar!.ctaButton!, url: e.target.value },
                    })
                  }
                  placeholder="/contact or https://..."
                  className="w-full p-2 border border-zinc-200 rounded-md font-mono text-[11px]"
                />
              </div>
            )}
          </div>
        </div>
      </aside>
    )
  }

  // If Footer is selected, show Footer Editor in Right Sidebar
  if (!selectedBlock && selectedArea === 'footer' && doc.footer) {
    return (
      <aside className="w-80 border-l border-zinc-200 bg-white p-4 overflow-y-auto h-[calc(100vh-3.5rem)] select-none">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-2 mb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Edit Footer
          </span>
          <button
            onClick={() => selectArea(null)}
            className="text-xs text-zinc-500 hover:text-zinc-900 font-medium cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="block text-zinc-600 font-medium">Layout</label>
            {[
              { id: 'minimal', label: 'Minimal (Copyright + Simple Links)' },
              { id: 'socials-centered', label: 'Centered Socials & Brand' },
              { id: 'columns', label: 'Multi-Column Site Map' },
            ].map((layout) => (
              <button
                key={layout.id}
                onClick={() => updateFooter({ enabled: true, layout: layout.id as any })}
                className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition cursor-pointer ${
                  doc.footer?.layout === layout.id
                    ? 'bg-zinc-900 text-white font-medium'
                    : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400'
                }`}
              >
                {layout.label}
              </button>
            ))}
          </div>

          <label className="flex items-center justify-between pt-1 text-zinc-700 font-medium cursor-pointer">
            <span>Show Footer</span>
            <input
              type="checkbox"
              checked={doc.footer.enabled}
              onChange={(e) => updateFooter({ enabled: e.target.checked })}
              className="rounded text-zinc-900 cursor-pointer"
            />
          </label>

          <div>
            <label className="block text-zinc-600 font-medium mb-1">Copyright Text</label>
            <input
              type="text"
              value={doc.footer.copyrightText}
              onChange={(e) => updateFooter({ copyrightText: e.target.value })}
              className="w-full p-2 border border-zinc-200 rounded-md"
            />
          </div>

          {/* Footer Links */}
          <div className="pt-3 border-t border-zinc-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-700">Footer Links</span>
              <button
                type="button"
                onClick={() => {
                  const current = doc.footer?.links || []
                  updateFooter({
                    links: [
                      ...current,
                      { id: `fl-${Date.now()}`, label: 'Privacy', url: '/', isExternal: false },
                    ],
                  })
                }}
                className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Link
              </button>
            </div>

            {(doc.footer.links || []).map((link, idx) => (
              <div key={link.id} className="p-2 rounded-lg border border-zinc-200 bg-zinc-50 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={link.label}
                    onChange={(e) => {
                      const next = [...(doc.footer?.links || [])]
                      next[idx] = { ...link, label: e.target.value }
                      updateFooter({ links: next })
                    }}
                    placeholder="Label"
                    className="flex-1 min-w-0 px-2 py-1 text-xs border border-zinc-200 rounded bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = (doc.footer?.links || []).filter((_, i) => i !== idx)
                      updateFooter({ links: next })
                    }}
                    className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                    title="Remove link"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={link.url}
                  onChange={(e) => {
                    const next = [...(doc.footer?.links || [])]
                    next[idx] = { ...link, url: e.target.value }
                    updateFooter({ links: next })
                  }}
                  placeholder="/about or https://..."
                  className="w-full px-2 py-1 text-[11px] font-mono border border-zinc-200 rounded bg-white text-zinc-600"
                />
              </div>
            ))}
          </div>

          {/* Social Links */}
          <div className="pt-3 border-t border-zinc-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-700">Social Links</span>
              <button
                type="button"
                onClick={() => {
                  const current = doc.footer?.socials || []
                  updateFooter({
                    socials: [...current, { platform: 'instagram', url: 'https://instagram.com' }],
                  })
                }}
                className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Social
              </button>
            </div>

            {(doc.footer.socials || []).map((soc, idx) => (
              <div key={`${soc.platform}-${idx}`} className="p-2 rounded-lg border border-zinc-200 bg-zinc-50 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <select
                    value={soc.platform}
                    onChange={(e) => {
                      const next = [...(doc.footer?.socials || [])]
                      next[idx] = { ...soc, platform: e.target.value as any }
                      updateFooter({ socials: next })
                    }}
                    className="flex-1 px-2 py-1 text-xs border border-zinc-200 rounded bg-white"
                  >
                    <option value="twitter">X / Twitter</option>
                    <option value="instagram">Instagram</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="github">GitHub</option>
                    <option value="youtube">YouTube</option>
                    <option value="facebook">Facebook</option>
                    <option value="tiktok">TikTok</option>
                    <option value="spotify">Spotify</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const next = (doc.footer?.socials || []).filter((_, i) => i !== idx)
                      updateFooter({ socials: next })
                    }}
                    className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                    title="Remove social"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={soc.url}
                  onChange={(e) => {
                    const next = [...(doc.footer?.socials || [])]
                    next[idx] = { ...soc, url: e.target.value }
                    updateFooter({ socials: next })
                  }}
                  placeholder="https://..."
                  className="w-full px-2 py-1 text-[11px] font-mono border border-zinc-200 rounded bg-white text-zinc-600"
                />
              </div>
            ))}
          </div>
        </div>
      </aside>
    )
  }

  // If a section is selected (and no block is selected), show Section Editor in Right Sidebar
  if (!selectedBlock && selectedSection) {
    return (
      <aside className="w-80 border-l border-zinc-200 bg-white p-4 overflow-y-auto h-[calc(100vh-3.5rem)] select-none">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-2 mb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Edit Section
          </span>
          <button
            onClick={() => selectSection(null)}
            className="text-xs text-zinc-500 hover:text-zinc-900 font-medium cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-zinc-600 font-medium mb-1">Section Name</label>
            <input
              type="text"
              value={selectedSection.name}
              onChange={(e) => updateSection(selectedSection.id, { name: e.target.value })}
              className="w-full p-2 border border-zinc-200 rounded-md"
            />
          </div>

          <div>
            <label className="block text-zinc-600 font-medium mb-1">Anchor Slug</label>
            <input
              type="text"
              value={selectedSection.slug}
              onChange={(e) => updateSection(selectedSection.id, { slug: e.target.value })}
              className="w-full p-2 border border-zinc-200 rounded-md font-mono"
            />
          </div>

          <div className="pt-2 border-t border-zinc-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-700">Section Colors</span>
              {(selectedSection.backgroundColor || selectedSection.textColor) && (
                <button
                  type="button"
                  onClick={() =>
                    updateSection(selectedSection.id, {
                      backgroundColor: undefined,
                      textColor: undefined,
                    })
                  }
                  className="text-[11px] text-blue-600 hover:underline cursor-pointer"
                >
                  Reset Colors
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-zinc-600 font-medium mb-1">Background</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedSection.backgroundColor || doc.theme.backgroundColor}
                    onChange={(e) =>
                      updateSection(selectedSection.id, { backgroundColor: e.target.value })
                    }
                    className="w-8 h-8 rounded border border-zinc-200 cursor-pointer p-0 bg-white"
                  />
                  <span className="font-mono text-[10px] text-zinc-500 uppercase">
                    {selectedSection.backgroundColor || 'Theme'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-zinc-600 font-medium mb-1">Text Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedSection.textColor || doc.theme.textColor}
                    onChange={(e) =>
                      updateSection(selectedSection.id, { textColor: e.target.value })
                    }
                    className="w-8 h-8 rounded border border-zinc-200 cursor-pointer p-0 bg-white"
                  />
                  <span className="font-mono text-[10px] text-zinc-500 uppercase">
                    {selectedSection.textColor || 'Theme'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-100">
            <label className="block text-zinc-600 font-medium mb-1">Section Padding</label>
            <div className="grid grid-cols-4 gap-1">
              {(['none', 'sm', 'md', 'lg'] as const).map((pad) => (
                <button
                  key={pad}
                  type="button"
                  onClick={() => updateSection(selectedSection.id, { paddingY: pad })}
                  className={`py-1.5 text-xs font-medium rounded border capitalize cursor-pointer ${
                    (selectedSection.paddingY || 'none') === pad
                      ? 'border-zinc-900 bg-zinc-900 text-white'
                      : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {pad}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    )
  }

  // If no block is selected, show Theme & Global settings
  if (!selectedBlock) {
    const themePalettes: {
      name: string
      mode: 'light' | 'dark'
      backgroundColor: string
      textColor: string
      primaryColor: string
      accentColor: string
      fontFamily: Theme['fontFamily']
    }[] = [
      { name: 'Paper', mode: 'light', backgroundColor: '#ffffff', textColor: '#111827', primaryColor: '#111827', accentColor: '#2563eb', fontFamily: 'inter' },
      { name: 'Ink', mode: 'dark', backgroundColor: '#09090b', textColor: '#f4f4f5', primaryColor: '#ffffff', accentColor: '#6366f1', fontFamily: 'space-grotesk' },
      { name: 'Sand', mode: 'light', backgroundColor: '#f3ead8', textColor: '#2c221e', primaryColor: '#7c2d12', accentColor: '#d97706', fontFamily: 'playfair' },
      { name: 'Sage', mode: 'light', backgroundColor: '#dcfce7', textColor: '#14532d', primaryColor: '#15803d', accentColor: '#059669', fontFamily: 'outfit' },
      { name: 'Sky', mode: 'light', backgroundColor: '#e0f2fe', textColor: '#0c4a6e', primaryColor: '#0369a1', accentColor: '#06b6d4', fontFamily: 'inter' },
      { name: 'Blush', mode: 'light', backgroundColor: '#ffe4e6', textColor: '#4c0519', primaryColor: '#be123c', accentColor: '#ec4899', fontFamily: 'playfair' },
      { name: 'Midnight', mode: 'dark', backgroundColor: '#0f172a', textColor: '#f1f5f9', primaryColor: '#38bdf8', accentColor: '#818cf8', fontFamily: 'space-grotesk' },
      { name: 'Sun', mode: 'light', backgroundColor: '#fef3c7', textColor: '#451a03', primaryColor: '#c2410c', accentColor: '#eab308', fontFamily: 'outfit' },
    ]

    const activePaletteIndex = themePalettes.findIndex(
      (p) =>
        p.backgroundColor.toLowerCase() === doc.theme.backgroundColor.toLowerCase() &&
        p.primaryColor.toLowerCase() === doc.theme.primaryColor.toLowerCase() &&
        p.textColor.toLowerCase() === doc.theme.textColor.toLowerCase()
    )
    const isCustomActive = showCustomColors || activePaletteIndex === -1

    const isDarkHex = (hex: string) => {
      const clean = hex.replace('#', '')
      if (clean.length !== 6) return false
      const r = parseInt(clean.slice(0, 2), 16)
      const g = parseInt(clean.slice(2, 4), 16)
      const b = parseInt(clean.slice(4, 6), 16)
      return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5
    }

    const handleShuffleTheme = () => {
      setShowCustomColors(false)
      const nextIndex = activePaletteIndex === -1 ? 0 : (activePaletteIndex + 1) % themePalettes.length
      const pick = themePalettes[nextIndex]
      updateTheme({
        mode: pick.mode,
        backgroundColor: pick.backgroundColor,
        textColor: pick.textColor,
        primaryColor: pick.primaryColor,
        accentColor: pick.accentColor,
        fontFamily: pick.fontFamily,
      })
    }

    return (
      <aside className="w-80 border-l border-zinc-200 bg-white p-4 overflow-y-auto h-[calc(100vh-3.5rem)] select-none">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-zinc-400">
            <Palette className="w-3.5 h-3.5 text-zinc-900" />
            <span>Site Theme Settings</span>
          </div>
          <button
            type="button"
            onClick={handleShuffleTheme}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-900 hover:bg-black text-white text-[11px] font-semibold transition cursor-pointer"
            title="Cycle through curated palettes in order"
          >
            <Shuffle className="w-3 h-3" />
            <span>Shuffle</span>
          </button>
        </div>

        <div className="mb-5">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            Curated Palettes
          </label>
          <div className="grid grid-cols-2 gap-2">
            {themePalettes.map((palette, index) => {
              const isSelectedPalette = !showCustomColors && activePaletteIndex === index
              return (
                <button
                  key={palette.name}
                  type="button"
                  onClick={() => {
                    setShowCustomColors(false)
                    updateTheme({
                      mode: palette.mode,
                      backgroundColor: palette.backgroundColor,
                      textColor: palette.textColor,
                      primaryColor: palette.primaryColor,
                      accentColor: palette.accentColor,
                      fontFamily: palette.fontFamily,
                    })
                  }}
                  className={`p-2 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                    isSelectedPalette
                      ? 'border-zinc-900 ring-1 ring-zinc-900'
                      : 'border-zinc-200 hover:border-zinc-400'
                  }`}
                  style={{ backgroundColor: palette.backgroundColor, color: palette.textColor }}
                >
                  <span className="text-xs font-bold">{palette.name}</span>
                  <div className="flex items-center gap-1">
                    <span
                      className="w-3 h-3 rounded-full border border-black/15"
                      style={{ backgroundColor: palette.primaryColor }}
                    />
                    <span
                      className="w-3 h-3 rounded-full border border-black/15"
                      style={{ backgroundColor: palette.accentColor }}
                    />
                  </div>
                </button>
              )
            })}

            {/* Custom Palette Option */}
            <button
              type="button"
              onClick={() => setShowCustomColors((prev) => !prev)}
              className={`col-span-2 p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                isCustomActive
                  ? 'border-zinc-900 ring-1 ring-zinc-900 bg-zinc-50'
                  : 'border-dashed border-zinc-300 hover:border-zinc-500 bg-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <Palette className="w-3.5 h-3.5 text-zinc-700" />
                <span className="text-xs font-bold text-zinc-800">Custom</span>
              </div>
              <div className="flex items-center gap-1">
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: doc.theme.backgroundColor }}
                  title="Background"
                />
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: doc.theme.primaryColor }}
                  title="Primary"
                />
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: doc.theme.textColor }}
                  title="Text"
                />
              </div>
            </button>
          </div>

          {isCustomActive && (
            <div className="mt-2.5 p-3 rounded-xl border border-zinc-200 bg-zinc-50/80 grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-zinc-600 font-medium mb-1">Primary Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={doc.theme.primaryColor}
                    onChange={(e) => {
                      setShowCustomColors(true)
                      updateTheme({ primaryColor: e.target.value })
                    }}
                    className="w-8 h-8 rounded border border-zinc-200 cursor-pointer p-0 bg-white"
                  />
                  <span className="font-mono text-[11px] text-zinc-600 uppercase">{doc.theme.primaryColor}</span>
                </div>
              </div>

              <div>
                <label className="block text-zinc-600 font-medium mb-1">Background</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={doc.theme.backgroundColor}
                    onChange={(e) => {
                      setShowCustomColors(true)
                      const bg = e.target.value
                      const dark = isDarkHex(bg)
                      updateTheme({
                        backgroundColor: bg,
                        mode: dark ? 'dark' : 'light',
                        textColor: dark ? '#f4f4f5' : '#18181b',
                      })
                    }}
                    className="w-8 h-8 rounded border border-zinc-200 cursor-pointer p-0 bg-white"
                  />
                  <span className="font-mono text-[11px] text-zinc-600 uppercase">{doc.theme.backgroundColor}</span>
                </div>
              </div>

              <div className="col-span-2 pt-1 border-t border-zinc-200/70">
                <label className="block text-zinc-600 font-medium mb-1">Text Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={doc.theme.textColor}
                    onChange={(e) => {
                      setShowCustomColors(true)
                      updateTheme({ textColor: e.target.value })
                    }}
                    className="w-8 h-8 rounded border border-zinc-200 cursor-pointer p-0 bg-white"
                  />
                  <span className="font-mono text-[11px] text-zinc-600 uppercase">{doc.theme.textColor}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-zinc-600 font-medium mb-1">Font Family</label>
            <select
              value={doc.theme.fontFamily}
              onChange={(e) => updateTheme({ fontFamily: e.target.value as Theme['fontFamily'] })}
              className="w-full p-2 border border-zinc-200 rounded-md bg-white font-medium text-zinc-800"
            >
              <option value="inter">Inter (Clean / Modern)</option>
              <option value="roboto">Roboto (Tech / Crisp)</option>
              <option value="playfair">Playfair Display (Editorial / Luxury)</option>
              <option value="space-grotesk">Space Grotesk (Bold / Future)</option>
              <option value="outfit">Outfit (Warm / Minimal)</option>
              <option value="system">System Default</option>
            </select>
          </div>

          <div>
            <label className="block text-zinc-600 font-medium mb-1">Border Radius</label>
            <div className="grid grid-cols-4 gap-1">
              {(['none', 'sm', 'md', 'full'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => updateTheme({ borderRadius: r })}
                  className={`py-1.5 text-xs font-medium rounded border cursor-pointer ${
                    doc.theme.borderRadius === r
                      ? 'border-zinc-900 bg-zinc-900 text-white'
                      : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    )
  }

  // Block Inspector
  return (
    <aside className="w-80 border-l border-zinc-200 bg-white p-4 overflow-y-auto h-[calc(100vh-3.5rem)] select-none">
      <div className="flex items-center justify-between border-b border-zinc-100 pb-2 mb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          Edit {selectedBlock.type}
        </span>
        <button
          onClick={() => selectBlock(null)}
          className="text-xs text-zinc-500 hover:text-zinc-900 font-medium cursor-pointer"
        >
          Close
        </button>
      </div>

      <div className="space-y-4 text-xs">
        {/* Alignment Control */}
        <div>
          <label className="block text-zinc-600 font-medium mb-1">Alignment</label>
          <div className="grid grid-cols-4 gap-1 p-0.5 bg-zinc-100 rounded-lg">
            {(['left', 'center', 'right', 'justify'] as const).map((align) => (
              <button
                key={align}
                onClick={() => updateBlock(selectedBlock!.id, { align })}
                className={`py-1 flex items-center justify-center rounded transition cursor-pointer ${
                  selectedBlock!.align === align ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                }`}
              >
                {align === 'left' && <AlignLeft className="w-3.5 h-3.5" />}
                {align === 'center' && <AlignCenter className="w-3.5 h-3.5" />}
                {align === 'right' && <AlignRight className="w-3.5 h-3.5" />}
                {align === 'justify' && <AlignJustify className="w-3.5 h-3.5" />}
              </button>
            ))}
          </div>
        </div>

        {/* Heading Block Fields */}
        {selectedBlock.type === 'heading' && (
          <>
            <div>
              <label className="block text-zinc-600 font-medium mb-1">Heading Text</label>
              <input
                type="text"
                value={selectedBlock.text}
                onChange={(e) => updateBlock(selectedBlock!.id, { text: e.target.value })}
                className="w-full p-2 border border-zinc-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-zinc-600 font-medium mb-1">Heading Tag</label>
              <div className="grid grid-cols-4 gap-1">
                {(['h1', 'h2', 'h3', 'h4'] as const).map((tag) => (
                  <button
                    key={tag}
                    onClick={() => updateBlock(selectedBlock!.id, { level: tag })}
                    className={`py-1 text-xs font-bold uppercase rounded border transition cursor-pointer ${
                      selectedBlock!.level === tag
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-zinc-600 font-medium">Text Color</label>
                {selectedBlock.color && (
                  <button
                    type="button"
                    onClick={() => updateBlock(selectedBlock!.id, { color: undefined })}
                    className="text-[10px] text-blue-600 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={selectedBlock.color || doc.theme.textColor}
                  onChange={(e) => updateBlock(selectedBlock!.id, { color: e.target.value })}
                  className="w-8 h-8 rounded border border-zinc-200 cursor-pointer p-0 bg-white"
                />
                <span className="font-mono text-[11px] text-zinc-500 uppercase">
                  {selectedBlock.color || 'Theme Default'}
                </span>
              </div>
            </div>
          </>
        )}

        {/* Text Block Fields */}
        {selectedBlock.type === 'text' && (
          <>
            <div>
              <label className="block text-zinc-600 font-medium mb-1">Content</label>
              <textarea
                rows={4}
                value={selectedBlock.content}
                onChange={(e) => updateBlock(selectedBlock!.id, { content: e.target.value })}
                className="w-full p-2 border border-zinc-200 rounded-md font-sans text-xs"
              />
            </div>
            <div>
              <label className="block text-zinc-600 font-medium mb-1">Text Size</label>
              <select
                value={selectedBlock.size}
                onChange={(e) => updateBlock(selectedBlock!.id, { size: e.target.value as any })}
                className="w-full p-2 border border-zinc-200 rounded-md bg-white font-medium"
              >
                <option value="sm">Small</option>
                <option value="base">Normal (Base)</option>
                <option value="lg">Large</option>
                <option value="xl">Extra Large</option>
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-zinc-600 font-medium">Text Color</label>
                {selectedBlock.color && (
                  <button
                    type="button"
                    onClick={() => updateBlock(selectedBlock!.id, { color: undefined })}
                    className="text-[10px] text-blue-600 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={selectedBlock.color || doc.theme.textColor}
                  onChange={(e) => updateBlock(selectedBlock!.id, { color: e.target.value })}
                  className="w-8 h-8 rounded border border-zinc-200 cursor-pointer p-0 bg-white"
                />
                <span className="font-mono text-[11px] text-zinc-500 uppercase">
                  {selectedBlock.color || 'Theme Default'}
                </span>
              </div>
            </div>
          </>
        )}

        {/* Button Block Fields */}
        {selectedBlock.type === 'button' && (
          <>
            <div>
              <label className="block text-zinc-600 font-medium mb-1">Button Label</label>
              <input
                type="text"
                value={selectedBlock.label}
                onChange={(e) => updateBlock(selectedBlock!.id, { label: e.target.value })}
                className="w-full p-2 border border-zinc-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-zinc-600 font-medium mb-1">Link URL</label>
              <input
                type="text"
                value={selectedBlock.url}
                onChange={(e) => updateBlock(selectedBlock!.id, { url: e.target.value })}
                className="w-full p-2 border border-zinc-200 rounded-md font-mono"
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="block text-zinc-600 font-medium mb-1">Variant</label>
              <div className="grid grid-cols-3 gap-1">
                {(['primary', 'secondary', 'outline'] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => updateBlock(selectedBlock!.id, { variant: v })}
                    className={`py-1 text-xs capitalize rounded border transition cursor-pointer ${
                      selectedBlock!.variant === v
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Enhanced Image Studio Inspector */}
        {selectedBlock.type === 'image' && (
          <ImageStudioInspector
            block={selectedBlock}
            onUpdate={(updates) => updateBlock(selectedBlock!.id, updates)}
          />
        )}

        {/* Form Block Editor */}
        {selectedBlock.type === 'form' && (
          <div className="space-y-4">
            <div>
              <label className="block text-zinc-600 font-medium mb-1">Submit Button Label</label>
              <input
                type="text"
                value={selectedBlock.submitLabel}
                onChange={(e) => updateBlock(selectedBlock!.id, { submitLabel: e.target.value })}
                className="w-full p-2 border border-zinc-200 rounded-md"
              />
            </div>

            <div>
              <label className="block text-zinc-600 font-medium mb-1">Success Message</label>
              <input
                type="text"
                value={selectedBlock.successMessage}
                onChange={(e) => updateBlock(selectedBlock!.id, { successMessage: e.target.value })}
                className="w-full p-2 border border-zinc-200 rounded-md"
              />
            </div>

            <div className="pt-2 border-t border-zinc-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-zinc-700 font-semibold">Form Fields</label>
                <button
                  type="button"
                  onClick={() => {
                    const nextFields = [
                      ...selectedBlock!.type === 'form' ? selectedBlock.fields : [],
                      {
                        id: `field_${Date.now()}`,
                        type: 'text' as const,
                        label: 'New Field',
                        placeholder: 'Enter value...',
                        required: false,
                      },
                    ]
                    updateBlock(selectedBlock!.id, { fields: nextFields })
                  }}
                  className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Field
                </button>
              </div>

              {selectedBlock.fields.map((field, idx) => (
                <div key={field.id} className="p-2.5 rounded-lg border border-zinc-200 bg-zinc-50 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => {
                        const next = [...selectedBlock.fields]
                        next[idx] = { ...field, label: e.target.value }
                        updateBlock(selectedBlock!.id, { fields: next })
                      }}
                      placeholder="Field Label"
                      className="flex-1 min-w-0 px-2 py-1 text-xs border border-zinc-200 rounded bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = selectedBlock.fields.filter((_, i) => i !== idx)
                        updateBlock(selectedBlock!.id, { fields: next })
                      }}
                      className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                      title="Remove field"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={field.type}
                      onChange={(e) => {
                        const next = [...selectedBlock.fields]
                        next[idx] = { ...field, type: e.target.value as 'text' | 'email' | 'textarea' }
                        updateBlock(selectedBlock!.id, { fields: next })
                      }}
                      className="px-2 py-1 text-[11px] border border-zinc-200 rounded bg-white"
                    >
                      <option value="text">Text</option>
                      <option value="email">Email</option>
                      <option value="textarea">Textarea</option>
                    </select>

                    <label className="flex items-center gap-1.5 text-[11px] text-zinc-600 px-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={(e) => {
                          const next = [...selectedBlock.fields]
                          next[idx] = { ...field, required: e.target.checked }
                          updateBlock(selectedBlock!.id, { fields: next })
                        }}
                      />
                      Required
                    </label>
                  </div>

                  <input
                    type="text"
                    value={field.placeholder || ''}
                    onChange={(e) => {
                      const next = [...selectedBlock.fields]
                      next[idx] = { ...field, placeholder: e.target.value }
                      updateBlock(selectedBlock!.id, { fields: next })
                    }}
                    placeholder="Placeholder text..."
                    className="w-full px-2 py-1 text-[11px] border border-zinc-200 rounded bg-white text-zinc-600"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}

function ImageStudioInspector({
  block,
  onUpdate,
}: {
  block: ImageBlock
  onUpdate: (updates: Partial<ImageBlock>) => void
}) {
  const [activeTab, setActiveTab] = useState<'upload' | 'stock' | 'url'>('upload')
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileProcess = async (file: File) => {
    setIsUploading(true)
    setUploadError(null)

    const res = await uploadImageFile(file)
    setIsUploading(false)

    if (res.success && res.url) {
      onUpdate({ url: res.url, alt: file.name.replace(/\.[^/.]+$/, '') })
    } else {
      setUploadError(res.error || 'Upload failed. Please try again.')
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

  const stockPresets = [
    { label: 'Workspace', url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&q=80' },
    { label: 'Tech Code', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80' },
    { label: 'Minimal', url: 'https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?w=800&q=80' },
    { label: 'Creative', url: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=800&q=80' },
    { label: 'Cafe & Desk', url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&q=80' },
    { label: 'Team Meeting', url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&q=80' },
    { label: 'Nature Calm', url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&q=80' },
    { label: 'Architecture', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80' },
  ]

  return (
    <div className="space-y-4 pt-1">
      {/* Current Preview Box */}
      <div className="relative rounded-lg overflow-hidden border border-zinc-200 bg-zinc-50 group">
        <img
          src={block.url}
          alt={block.alt}
          className="w-full h-32 object-cover transition duration-200 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1 bg-white text-zinc-900 rounded-md text-[11px] font-semibold shadow hover:bg-zinc-100 transition flex items-center gap-1 cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Change Image
          </button>
        </div>
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Source Selection Tabs */}
      <div>
        <div className="grid grid-cols-3 gap-1 p-0.5 bg-zinc-100 rounded-lg text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`py-1 rounded transition flex items-center justify-center gap-1 cursor-pointer ${
              activeTab === 'upload' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <UploadCloud className="w-3 h-3" />
            Upload
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('stock')}
            className={`py-1 rounded transition flex items-center justify-center gap-1 cursor-pointer ${
              activeTab === 'stock' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Sparkles className="w-3 h-3 text-amber-500" />
            Stock
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('url')}
            className={`py-1 rounded transition flex items-center justify-center gap-1 cursor-pointer ${
              activeTab === 'url' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <LinkIcon className="w-3 h-3" />
            URL
          </button>
        </div>
      </div>

      {/* Tab: Local File Upload */}
      {activeTab === 'upload' && (
        <div className="space-y-2">
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragOver(true)
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition ${
              isDragOver
                ? 'border-blue-500 bg-blue-50/50'
                : 'border-zinc-200 hover:border-zinc-400 bg-zinc-50/50 hover:bg-zinc-50'
            }`}
          >
            {isUploading ? (
              <div className="flex flex-col items-center justify-center py-2 space-y-1.5">
                <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                <span className="text-[11px] font-semibold text-zinc-700">Uploading to Toaststick...</span>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <UploadCloud className="w-4 h-4" />
                </div>
                <div className="text-xs font-semibold text-zinc-800">
                  Click or drag & drop image
                </div>
                <div className="text-[10px] text-zinc-400">
                  PNG, JPG, WEBP, SVG up to 10MB
                </div>
              </div>
            )}
          </div>

          {uploadError && (
            <div className="text-[11px] text-red-600 bg-red-50 p-2 rounded border border-red-200">
              {uploadError}
            </div>
          )}
        </div>
      )}

      {/* Tab: Stock Presets Grid */}
      {activeTab === 'stock' && (
        <div className="space-y-2">
          <label className="block text-[11px] text-zinc-500 font-medium">Click any photo to apply instantly:</label>
          <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto p-0.5">
            {stockPresets.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => onUpdate({ url: s.url, alt: s.label })}
                className={`relative group rounded-md overflow-hidden border text-left cursor-pointer transition ${
                  block.url === s.url ? 'ring-2 ring-blue-500 border-transparent' : 'border-zinc-200 hover:border-zinc-400'
                }`}
              >
                <img src={s.url} alt={s.label} className="w-full h-14 object-cover" />
                <div className="p-1 bg-white text-[10px] font-medium text-zinc-700 truncate">
                  {s.label}
                </div>
                {block.url === s.url && (
                  <div className="absolute top-1 right-1 w-4 h-4 bg-blue-600 text-white rounded-full flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Direct URL */}
      {activeTab === 'url' && (
        <div className="space-y-2">
          <div>
            <label className="block text-zinc-600 font-medium mb-1">External Image URL</label>
            <input
              type="text"
              value={block.url}
              onChange={(e) => onUpdate({ url: e.target.value })}
              className="w-full p-2 border border-zinc-200 rounded-md font-mono text-[11px]"
              placeholder="https://..."
            />
          </div>
        </div>
      )}

      {/* Aspect Ratio Controls */}
      <div>
        <label className="block text-zinc-600 font-medium mb-1">Aspect Ratio</label>
        <div className="grid grid-cols-4 gap-1">
          {[
            { id: 'auto', label: 'Auto' },
            { id: 'square', label: '1:1' },
            { id: 'video', label: '16:9' },
            { id: 'portrait', label: '4:5' },
          ].map((ratio) => (
            <button
              key={ratio.id}
              type="button"
              onClick={() => onUpdate({ aspectRatio: ratio.id as any })}
              className={`py-1 text-xs font-medium rounded border transition cursor-pointer ${
                (block.aspectRatio || 'auto') === ratio.id
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {ratio.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rounded Corner Controls */}
      <div>
        <label className="block text-zinc-600 font-medium mb-1">Corner Radius</label>
        <div className="grid grid-cols-5 gap-1">
          {(['none', 'sm', 'md', 'lg', 'full'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onUpdate({ rounded: r })}
              className={`py-1 text-[11px] font-medium capitalize rounded border transition cursor-pointer ${
                (block.rounded || 'md') === r
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Alt Text & Caption */}
      <div>
        <label className="block text-zinc-600 font-medium mb-1">Alt Text (SEO & Accessibility)</label>
        <input
          type="text"
          value={block.alt || ''}
          onChange={(e) => onUpdate({ alt: e.target.value })}
          placeholder="Brief image description..."
          className="w-full p-2 border border-zinc-200 rounded-md"
        />
      </div>

      <div>
        <label className="block text-zinc-600 font-medium mb-1">Caption</label>
        <input
          type="text"
          value={block.caption || ''}
          onChange={(e) => onUpdate({ caption: e.target.value })}
          placeholder="Photo credit or caption..."
          className="w-full p-2 border border-zinc-200 rounded-md"
        />
      </div>
    </div>
  )
}
