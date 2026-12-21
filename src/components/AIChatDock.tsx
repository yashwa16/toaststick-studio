import {
  ArrowUp,
  Bot,
  ChevronDown,
  ChevronUp,
  Lock,
  RotateCcw,
  Sparkles,
  User as UserIcon,
  Wand2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { apiUrl } from '../config/api'
import { useAuthStore } from '../store/authStore'
import { useEditorStore } from '../store/editorStore'
import type { Block } from '../types/schema'

interface AIChatDockProps {
  onOpenAuth: (mode?: 'login' | 'register') => void
  onOpenPricing?: () => void
}

interface ChatMessage {
  id: string
  sender: 'user' | 'assistant'
  text: string
  timestamp: string
  target?: string
}

interface CreditsInfo {
  is_guest: boolean
  plan: string
  used: number
  limit: number
  remaining: number
}

export function AIChatDock({ onOpenAuth, onOpenPricing }: AIChatDockProps) {
  const { doc, loadDoc, selectedBlockId, selectBlock, undo, past } = useEditorStore()
  const { user, token, isAuthenticated, refreshUserCredits } = useAuthStore()
  const [prompt, setPrompt] = useState('')
  const [isExpanded, setIsExpanded] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [credits, setCredits] = useState<CreditsInfo>({
    is_guest: !isAuthenticated,
    plan: user?.plan || 'guest',
    used: user?.ai_credits_used || 0,
    limit: user?.ai_credits_limit || 2,
    remaining: user?.credits_remaining ?? 2,
  })
  const [quotaExceeded, setQuotaExceeded] = useState<'guest_limit' | 'quota_limit' | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Hi! I am your AI Design Partner. Select any element to edit it, or tell me to change colors, add sections, or generate whole pages.',
      timestamp: 'Just now',
    },
  ])

  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Find currently selected block
  let selectedBlock: Block | null = null
  if (selectedBlockId) {
    for (const section of doc.sections) {
      for (const container of section.containers) {
        const found = container.blocks.find((b) => b.id === selectedBlockId)
        if (found) {
          selectedBlock = found
          break
        }
      }
    }
  }

  // Fetch initial credits or sync with user
  useEffect(() => {
    fetchCredits()
  }, [isAuthenticated, user?.email])

  // Clear quota exceeded state if user has remaining credits
  useEffect(() => {
    if (user && user.credits_remaining > 0) {
      setQuotaExceeded(null)
      setCredits({
        is_guest: false,
        plan: user.plan,
        used: user.ai_credits_used,
        limit: user.ai_credits_limit,
        remaining: user.credits_remaining,
      })
    }
  }, [user])

  // Auto-scroll chat drawer
  useEffect(() => {
    if (isExpanded) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isExpanded])

  const fetchCredits = async () => {
    try {
      const url = user?.email
        ? apiUrl(`/api/ai/credits?email=${encodeURIComponent(user.email)}`)
        : apiUrl('/api/ai/credits')
      const headers: Record<string, string> = { Accept: 'application/json' }
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const res = await fetch(url, { headers })
      if (res.ok) {
        const data = await res.json()
        if (data.credits) {
          setCredits(data.credits)
          if (data.credits.remaining <= 0) {
            setQuotaExceeded(data.credits.is_guest ? 'guest_limit' : 'quota_limit')
          } else {
            setQuotaExceeded(null)
          }
        }
      }
    } catch {
      // Backend offline or unreachable
    }
  }

  const handleSend = async (overridePrompt?: string) => {
    const textToSend = overridePrompt || prompt
    if (!textToSend.trim() || isGenerating) return

    // If quota already exhausted, open auth or alert
    if (quotaExceeded) {
      setIsExpanded(true)
      return
    }

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      sender: 'user',
      text: textToSend,
      timestamp: 'Now',
      target: selectedBlock ? `${selectedBlock.type}: ${getBlockSummary(selectedBlock)}` : 'Whole Page',
    }

    setMessages((prev) => [...prev, userMsg])
    setPrompt('')
    setIsGenerating(true)

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const res = await fetch(apiUrl('/api/ai/generate'), {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt: textToSend,
          current_doc: doc,
          target_block_id: selectedBlockId || undefined,
          email: user?.email,
        }),
      })

      const data = await res.json()

      if (res.ok && data.success && data.doc) {
        loadDoc(data.doc)
        refreshUserCredits()
        if (data.credits) {
          setCredits(data.credits)
          if (data.credits.remaining <= 0) {
            setQuotaExceeded(data.credits.is_guest ? 'guest_limit' : 'quota_limit')
          } else {
            setQuotaExceeded(null)
          }
        }

        setMessages((prev) => [
          ...prev,
          {
            id: String(Date.now() + 1),
            sender: 'assistant',
            text: data.message || 'Page updated with your requested changes!',
            timestamp: 'Just now',
          },
        ])
      } else {
        if (data.code === 'LOGIN_REQUIRED') {
          setQuotaExceeded('guest_limit')
          setMessages((prev) => [
            ...prev,
            {
              id: String(Date.now() + 1),
              sender: 'assistant',
              text: '🔒 Free Guest Limit Reached! Sign in to get 10 more free monthly credits and save your work.',
              timestamp: 'Just now',
            },
          ])
        } else if (data.code === 'QUOTA_EXCEEDED') {
          setQuotaExceeded('quota_limit')
          setMessages((prev) => [
            ...prev,
            {
              id: String(Date.now() + 1),
              sender: 'assistant',
              text: '⭐ Monthly Credit Limit Reached! Upgrade to Pro to get 250 monthly credits.',
              timestamp: 'Just now',
            },
          ])
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: String(Date.now() + 1),
              sender: 'assistant',
              text: `⚠️ ${data.message || 'Could not apply change. Please try again.'}`,
              timestamp: 'Just now',
            },
          ])
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          sender: 'assistant',
          text: '⚠️ Network error: Could not connect to AI service. Please ensure the backend server is running.',
          timestamp: 'Just now',
        },
      ])
    } finally {
      setIsGenerating(false)
    }
  }

  // Contextual chips based on selected element
  const getContextChips = () => {
    if (!selectedBlock) {
      return [
        { label: '🌙 Dark Mode', prompt: 'Switch site to dark mode' },
        { label: '☀️ Light Mode', prompt: 'Switch site to light mode' },
        { label: '🍊 Orange Accent', prompt: 'Make accent color orange' },
        { label: '📋 Add Waitlist Form', prompt: 'Add contact form to bottom' },
        { label: '🚀 SaaS Template', prompt: 'Create dark SaaS waitlist page' },
      ]
    }

    switch (selectedBlock.type) {
      case 'heading':
        return [
          { label: '🔥 Make punchier', prompt: 'Make this headline punchier and higher converting' },
          { label: '⚡ Action-oriented', prompt: 'Rewrite headline with strong action verbs' },
          { label: '🎯 Target Fitness', prompt: 'Crush your fitness goals in 30 days' },
        ]
      case 'button':
        return [
          { label: '👉 "Get Started Free"', prompt: 'Get Started Free' },
          { label: '📞 "Book a Demo"', prompt: 'Book a Live Demo' },
          { label: '🔲 Outline Style', prompt: 'Change button to outline variant' },
        ]
      case 'image':
        return [
          { label: '💻 Tech Workspace', prompt: 'Change image to modern tech laptop workspace' },
          { label: '☕ Cozy Cafe', prompt: 'Change image to coffee cafe atmosphere' },
          { label: '🏋️ Gym / Fitness', prompt: 'Change image to fitness gym workout' },
        ]
      default:
        return [
          { label: '✏️ Polish Text', prompt: 'Improve clarity and flow of this text' },
          { label: '🌙 Dark Mode', prompt: 'Switch site to dark mode' },
        ]
    }
  }

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-2xl select-none">
      {/* Floating Card Container */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-zinc-200/90 overflow-hidden transition-all duration-300">
        {/* Expanded Chat Drawer */}
        {isExpanded && (
          <div className="border-b border-zinc-100 flex flex-col max-h-80 min-h-52">
            {/* Drawer Header */}
            <div className="px-4 py-2.5 bg-zinc-50/90 flex items-center justify-between border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center justify-center text-white">
                  <Sparkles className="w-3 h-3" />
                </div>
                <span className="text-xs font-semibold text-zinc-800">AI Design Conversation</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">
                  {credits.is_guest ? 'Guest Tier' : `${credits.plan.toUpperCase()} Tier`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {past.length > 0 && (
                  <button
                    onClick={undo}
                    title="Undo last AI change"
                    className="flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-800 px-2 py-1 rounded bg-zinc-200/60 transition cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Undo
                  </button>
                )}
                <button
                  onClick={() => setIsExpanded(false)}
                  className="text-zinc-400 hover:text-zinc-700 p-1 rounded-md transition cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-start gap-2.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.sender === 'assistant' && (
                    <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div
                    className={`max-w-[80%] rounded-xl p-3 leading-relaxed shadow-xs ${
                      m.sender === 'user'
                        ? 'bg-zinc-900 text-white rounded-br-xs'
                        : 'bg-zinc-100 text-zinc-800 rounded-bl-xs border border-zinc-200/60'
                    }`}
                  >
                    {m.target && (
                      <div className="text-[10px] text-zinc-400 font-mono mb-1 pb-1 border-b border-zinc-700/40">
                        Target: {m.target}
                      </div>
                    )}
                    <p>{m.text}</p>
                  </div>

                  {m.sender === 'user' && (
                    <div className="w-6 h-6 rounded-full bg-zinc-300 text-zinc-700 flex items-center justify-center shrink-0 mt-0.5">
                      <UserIcon className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              ))}

              {isGenerating && (
                <div className="flex items-center gap-2 text-zinc-500 text-xs italic pl-8">
                  <Sparkles className="w-3.5 h-3.5 animate-spin text-blue-600" />
                  Generating changes with AI...
                </div>
              )}

              {/* Guest Quota Exceeded Inline Banner */}
              {quotaExceeded === 'guest_limit' && (
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 text-amber-900 text-xs space-y-2 mt-2">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Lock className="w-4 h-4 text-amber-600" />
                    Free Guest Limit Reached (2/2 Used)
                  </div>
                  <p className="text-[11px] text-amber-800 leading-normal">
                    You've experienced the speed of AI editing! Sign in or create a free account to unlock 10 more
                    monthly credits and save your site.
                  </p>
                  <button
                    onClick={() => onOpenAuth('register')}
                    className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg text-xs shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    Sign Up to Unlock 10 Free Credits →
                  </button>
                </div>
              )}

              {/* Pro Quota Exceeded Inline Banner */}
              {quotaExceeded === 'quota_limit' && (
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs space-y-2 mt-2">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    Monthly Quota Reached ({credits.used}/{credits.limit})
                  </div>
                  <p className="text-[11px] text-blue-800">
                    You have used all credits for your current tier. Contact support or upgrade to Pro for 250 monthly
                    credits.
                  </p>
                  <button
                    onClick={() => {
                      if (onOpenPricing) onOpenPricing()
                      else onOpenAuth('login')
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs shadow-xs transition cursor-pointer"
                  >
                    View Plans & Upgrade →
                  </button>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>
          </div>
        )}

        {/* Quick Suggestion Chips Bar */}
        <div className="px-3 pt-2 pb-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-zinc-100 bg-zinc-50/50">
          <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider shrink-0 pl-1">
            Suggestions:
          </span>
          {getContextChips().map((chip, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(chip.prompt)}
              disabled={isGenerating || !!quotaExceeded}
              className="text-[11px] font-medium text-zinc-700 bg-white hover:bg-zinc-100 hover:text-zinc-900 px-2.5 py-1 rounded-full border border-zinc-200/80 shrink-0 transition active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Main Dock Input Bar */}
        <div className="p-2.5 flex items-center gap-2">
          {/* Active Target Chip */}
          {selectedBlock ? (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200/80 text-blue-700 text-[11px] font-medium shrink-0 animate-in fade-in duration-150">
              <span className="font-bold capitalize">{selectedBlock.type}:</span>
              <span className="max-w-[110px] truncate">{getBlockSummary(selectedBlock)}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  selectBlock(null)
                }}
                title="Target whole page instead"
                className="hover:text-blue-900 p-0.5 rounded cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-600 text-[11px] font-medium shrink-0">
              <Wand2 className="w-3 h-3 text-zinc-500" />
              <span>Whole Page</span>
            </div>
          )}

          {/* Text Input */}
          <input
            ref={inputRef}
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder={
              selectedBlock
                ? `Ask AI to rewrite, style, or adjust this ${selectedBlock.type}...`
                : 'Ask AI to change, add, rewrite or style anything...'
            }
            disabled={isGenerating || !!quotaExceeded}
            className="flex-1 text-xs font-sans text-zinc-900 placeholder-zinc-400 bg-transparent px-2 py-1.5 focus:outline-none disabled:opacity-50"
          />

          {/* Credit status pill */}
          <div
            onClick={() => setIsExpanded(true)}
            title="Click to view conversation and credit balance"
            className="flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-100 hover:bg-zinc-200/80 text-[10px] font-semibold text-zinc-600 cursor-pointer transition shrink-0"
          >
            <Sparkles className="w-3 h-3 text-blue-600" />
            <span>
              {credits.is_guest
                ? `${credits.remaining}/${credits.limit} Guest`
                : `${credits.remaining}/${credits.limit} Credits`}
            </span>
          </div>

          {/* Toggle Expand / Conversation Button */}
          <button
            onClick={() => setIsExpanded((prev) => !prev)}
            title={isExpanded ? 'Collapse conversation' : 'Expand conversation'}
            className="p-2 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded-lg transition cursor-pointer"
          >
            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>

          {/* Send Button */}
          <button
            onClick={() => handleSend()}
            disabled={!prompt.trim() || isGenerating || !!quotaExceeded}
            className="p-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl shadow-md shadow-blue-500/20 disabled:opacity-40 transition active:scale-95 cursor-pointer shrink-0"
          >
            {isGenerating ? (
              <Sparkles className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowUp className="w-4 h-4 stroke-[2.5]" />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

function getBlockSummary(block: Block): string {
  switch (block.type) {
    case 'heading':
      return block.text
    case 'text':
      return block.content
    case 'button':
      return block.label
    case 'image':
      return block.alt || 'Image'
    case 'form':
      return 'Contact Form'
    default:
      return block.type
  }
}
