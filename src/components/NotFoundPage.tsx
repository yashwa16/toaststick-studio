import { ArrowLeft, Sparkles } from 'lucide-react'
import { ToaststickLogo } from './ToaststickLogo'

interface NotFoundPageProps {
  onGoHome: () => void
  onOpenStudio: () => void
}

export function NotFoundPage({ onGoHome, onOpenStudio }: NotFoundPageProps) {
  const path = window.location.pathname

  return (
    <div className="min-h-screen bg-[#faf9f5] text-zinc-900 flex flex-col items-center justify-center px-6 py-12 font-sans antialiased">
      <div className="w-full max-w-md text-center space-y-6">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onGoHome}
            className="cursor-pointer focus:outline-none"
            title="Go to Home"
          >
            <ToaststickLogo variant="full" height={28} />
          </button>
        </div>

        <div className="inline-flex items-center px-3 py-1 rounded-full bg-zinc-200/70 text-zinc-700 text-xs font-bold tracking-wider uppercase">
          404 · Not Found
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900">
            Page not found
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed">
            There is no page at{' '}
            <code className="px-1.5 py-0.5 rounded bg-zinc-200/70 text-zinc-800 font-mono text-xs break-all">
              {path}
            </code>
            . Check the URL or head back home.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onGoHome}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-900 hover:bg-black text-white text-sm font-semibold shadow-sm transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <button
            type="button"
            onClick={onOpenStudio}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 text-sm font-semibold transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-zinc-600" />
            Open Studio
          </button>
        </div>
      </div>
    </div>
  )
}
