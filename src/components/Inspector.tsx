import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Check,
  Link as LinkIcon,
  Loader2,
  Palette,
  Shuffle,
  Sparkles,
  UploadCloud,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { useEditorStore } from '../store/editorStore'
import type { Block, ImageBlock, Theme } from '../types/schema'
import { uploadImageFile } from '../utils/upload'

export function Inspector() {
  const { doc, selectedBlockId, selectBlock, updateBlock, updateTheme } = useEditorStore()

  // Find currently selected block
  let selectedBlock: Block | null = null
  for (const s of doc.sections) {
    for (const c of s.containers) {
      const b = c.blocks.find((x) => x.id === selectedBlockId)
      if (b) {
        selectedBlock = b
        break
      }
    }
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
      { name: 'Paper', mode: 'light', backgroundColor: '#faf9f5', textColor: '#18181b', primaryColor: '#18181b', accentColor: '#2563eb', fontFamily: 'inter' },
      { name: 'Ink', mode: 'dark', backgroundColor: '#09090b', textColor: '#f4f4f5', primaryColor: '#ffffff', accentColor: '#6366f1', fontFamily: 'space-grotesk' },
      { name: 'Clay', mode: 'light', backgroundColor: '#f4ede4', textColor: '#2c221e', primaryColor: '#7c4d3a', accentColor: '#b45309', fontFamily: 'playfair' },
      { name: 'Sol', mode: 'light', backgroundColor: '#fef7ed', textColor: '#431407', primaryColor: '#ea580c', accentColor: '#f59e0b', fontFamily: 'outfit' },
      { name: 'Fern', mode: 'light', backgroundColor: '#f0f5f1', textColor: '#143322', primaryColor: '#166534', accentColor: '#059669', fontFamily: 'outfit' },
      { name: 'Orbit', mode: 'dark', backgroundColor: '#0f1021', textColor: '#eef2ff', primaryColor: '#818cf8', accentColor: '#38bdf8', fontFamily: 'space-grotesk' },
      { name: 'Muse', mode: 'light', backgroundColor: '#f6f2eb', textColor: '#27272a', primaryColor: '#9f1239', accentColor: '#e11d48', fontFamily: 'playfair' },
      { name: 'Signal', mode: 'light', backgroundColor: '#eef2ff', textColor: '#1e1b4b', primaryColor: '#4338ca', accentColor: '#3b82f6', fontFamily: 'inter' },
    ]

    const handleShuffleTheme = () => {
      const others = themePalettes.filter((p) => p.backgroundColor !== doc.theme.backgroundColor)
      const pick = others[Math.floor(Math.random() * others.length)] || themePalettes[0]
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
            title="Shuffle curated palette"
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
            {themePalettes.map((palette) => {
              const isSelectedPalette = doc.theme.backgroundColor.toLowerCase() === palette.backgroundColor.toLowerCase()
              return (
                <button
                  key={palette.name}
                  type="button"
                  onClick={() =>
                    updateTheme({
                      mode: palette.mode,
                      backgroundColor: palette.backgroundColor,
                      textColor: palette.textColor,
                      primaryColor: palette.primaryColor,
                      accentColor: palette.accentColor,
                      fontFamily: palette.fontFamily,
                    })
                  }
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
                      className="w-3 h-3 rounded-full border border-black/10"
                      style={{ backgroundColor: palette.primaryColor }}
                    />
                    <span
                      className="w-3 h-3 rounded-full border border-black/10"
                      style={{ backgroundColor: palette.accentColor }}
                    />
                  </div>
                </button>
              )
            })}
          </div>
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

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-zinc-600 font-medium mb-1">Primary Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={doc.theme.primaryColor}
                  onChange={(e) => updateTheme({ primaryColor: e.target.value })}
                  className="w-8 h-8 rounded border border-zinc-200 cursor-pointer p-0"
                />
                <span className="font-mono text-zinc-500 uppercase">{doc.theme.primaryColor}</span>
              </div>
            </div>

            <div>
              <label className="block text-zinc-600 font-medium mb-1">Background</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={doc.theme.backgroundColor}
                  onChange={(e) => updateTheme({ backgroundColor: e.target.value })}
                  className="w-8 h-8 rounded border border-zinc-200 cursor-pointer p-0"
                />
                <span className="font-mono text-zinc-500 uppercase">{doc.theme.backgroundColor}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-zinc-600 font-medium mb-1">Border Radius</label>
            <div className="grid grid-cols-4 gap-1">
              {(['none', 'sm', 'md', 'full'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => updateTheme({ borderRadius: r })}
                  className={`py-1.5 text-xs font-medium rounded border ${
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
