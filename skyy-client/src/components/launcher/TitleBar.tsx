import React from 'react'
import { Minus, Square, X } from 'lucide-react'

import logoImage from '../../img/logo.png'

export function TitleBar() {
  return (
    <div
      className="h-12 flex items-center justify-between bg-[#000000] border-b border-skyy-border select-none shrink-0 overflow-visible"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      {/* Logo y nombre */}
      <div
        className="flex items-center gap-3 px-4 h-full"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        {/* Logo grande */}
        <div className="relative z-10 w-12 h-12 flex items-center justify-center shrink-0">
          <img
            src={logoImage}
            alt="Skyy Client Logo"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Nombre */}
        <span className="text-xl font-bold tracking-wider text-skyy-text font-minecraft leading-none">
          SKYYCLIENT
        </span>
        <span className="text-xs font-semibold text-skyy-violet mt-3">v1.0.0</span>
      </div>

      {/* Botones de ventana */}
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
        'h-12 w-12 flex items-center justify-center transition-colors',
        'text-skyy-muted hover:text-white hover:bg-white/5',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}