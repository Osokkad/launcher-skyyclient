import React from 'react'
import { Minus, Square, X } from 'lucide-react'

export function TitleBar() {
  return (
    <div
      className="h-8 flex items-center justify-between px-0 bg-[#050505] border-b border-skyy-border select-none shrink-0"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      <div
        className="flex items-center gap-2 px-4"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div className="w-4 h-4 rounded bg-skyy-gradient flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-sm bg-white/80" />
        </div>
        <span className="text-xs font-semibold tracking-wide text-skyy-muted font-minecraft">
          SKYY CLIENT
        </span>
      </div>
      <div
        className="flex items-center h-full"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <TitleBtn onClick={() => window.skyy.minimize()}>
          <Minus size={14} strokeWidth={2} />
        </TitleBtn>
        <TitleBtn onClick={() => window.skyy.maximize()}>
          <Square size={11} strokeWidth={2} />
        </TitleBtn>
        <TitleBtn
          onClick={() => window.skyy.close()}
          className="hover:bg-rose-500 hover:text-white"
        >
          <X size={14} strokeWidth={2} />
        </TitleBtn>
      </div>
    </div>
  )
}

function TitleBtn({
  children,
  onClick,
  className = '',
}: {
  children: React.ReactNode
  onClick: () => void
  className?: string
}) {
  return (
    <button
      onClick={onClick}
      className={[
        'h-8 w-11 flex items-center justify-center transition-colors text-skyy-muted hover:text-white hover:bg-white/5',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}
