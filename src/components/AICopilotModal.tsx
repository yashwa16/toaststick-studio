import { Loader2, Sparkles, Wand2, X } from 'lucide-react'
import { useState } from 'react'
import { apiUrl } from '../config/api'
import { useEditorStore } from '../store/editorStore'

interface AICopilotModalProps {
  isOpen: boolean
  onClose: () => void
}

const quickPrompts = [
  { label: '🚀 Dark SaaS Waitlist', text: 'Create a dark mode SaaS waitlist landing page for an AI automation startup' },
  { label: '🎨 Creative Portfolio', text: 'Build a clean, minimalist design portfolio for a senior product engineer' },
  { label: '🔗 Creator Link-in-Bio', text: 'Create a modern mobile link-in-bio page for a digital content creator' },
  { label: '⚡ Startup Launch', text: 'Build a bold high-converting launch page with a headline, key benefits, and email signup' },
]

export function AICopilotModal({ isOpen, onClose }: AICopilotModalProps) {
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { doc, loadDoc } = useEditorStore()

  if (!isOpen) return null

  const handleGenerate = async (targetPrompt?: string) => {
    const finalPrompt = targetPrompt || prompt
    if (!finalPrompt.trim()) return

    setIsGenerating(true)
    setError(null)

    try {
      const res = await fetch(apiUrl('/api/ai/generate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: finalPrompt,
          current_doc: doc,
        }),
      })

      const data = await res.json()

      if (res.ok && data.success && data.doc) {
        loadDoc(data.doc)
        onClose()
      } else {
        setError(data.message || 'Generation failed. Please try again.')
      }
    } catch {
      setError('Could not connect to AI service. Please check your backend connection.')
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-150 select-none">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 relative border border-zinc-100">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-700 p-1 rounded-full transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2 mb-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-900 tracking-tight">AI Page Co-Pilot</h2>
            <p className="text-xs text-zinc-500">Describe what you want, and AI will construct the full page.</p>
          </div>
        </div>

        {error && (
          <div className="my-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-600 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Prompt Input */}
        <div className="mt-4">
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Build a dark-mode portfolio for an AI developer with a hero section, skills list, and contact form..."
            className="w-full p-3 rounded-xl border border-zinc-200 text-xs font-sans text-zinc-800 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition resize-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                handleGenerate()
              }
            }}
          />
        </div>

        {/* Quick Inspiration Pills */}
        <div className="mt-3">
          <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 block mb-2">
            Quick Starters:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((item, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setPrompt(item.text)
                  handleGenerate(item.text)
                }}
                disabled={isGenerating}
                className="px-2.5 py-1 rounded-full bg-zinc-100 hover:bg-zinc-200/80 text-[11px] font-medium text-zinc-700 transition active:scale-95 text-left disabled:opacity-50"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex items-center justify-between border-t border-zinc-100 pt-4">
          <span className="text-[10px] text-zinc-400">
            Press <kbd className="px-1.5 py-0.5 rounded bg-zinc-100 font-mono border border-zinc-200">Ctrl+Enter</kbd> to generate
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-zinc-600 hover:text-zinc-900 transition"
            >
              Cancel
            </button>
            <button
              onClick={() => handleGenerate()}
              disabled={isGenerating || !prompt.trim()}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg text-xs font-semibold shadow-md shadow-blue-500/20 transition disabled:opacity-50 active:scale-95 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Wand2 className="w-3.5 h-3.5" />
                  Generate Page
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

