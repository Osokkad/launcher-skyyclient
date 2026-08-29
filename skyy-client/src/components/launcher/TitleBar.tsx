import React from 'react'
import { Minus, Square, X, Bell, Folder } from 'lucide-react'
import { toast } from '@/store/toast'
import { useClosingStore } from '@/store/closing'

import logoImage from '../../img/logo.png'

export function TitleBar() {
  return (
    <div
      className="h-16 flex items-center justify-between bg-[#000000] border-b border-black select-none shrink-0 overflow-visible"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      {/* Logo y nombre */}
      <div
        className="flex items-center gap-3 px-4 h-full"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        {/* Logo grande */}
        <div className="relative z-10 w-16 h-16 flex items-center justify-center shrink-0">
          <img
            src={logoImage}
            alt="Skyy Client Logo"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Nombre */}
        <span className="text-2xl font-bold tracking-[0.22em] text-skyy-text font-minecraft leading-none">
          SKYYCLIENT
        </span>
      </div>

      {/* Botones de ventana */}
      <div
        className="flex items-center h-full"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <TitleBtn
          onClick={() => window.skyy.openAppFolder()}
          title="Abrir carpeta de SKYY Client (.skyyclient)"
        >
          <Folder size={18} strokeWidth={2} />
        </TitleBtn>

        <TitleBtn onClick={() => toast.info('Notificaciones', 'No tienes notificaciones nuevas')}>
          <div className="relative">
            <Bell size={18} strokeWidth={2} />
            <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-skyy-pink border border-black" />
          </div>
        </TitleBtn>

        <TitleBtn onClick={() => window.skyy.minimize()}>
          <Minus size={16} strokeWidth={2} />
        </TitleBtn>

        <TitleBtn onClick={() => window.skyy.maximize()}>
          <Square size={13} strokeWidth={2} />
        </TitleBtn>

        <TitleBtn
          onClick={() => useClosingStore.getState().startClose()}
          className="hover:bg-rose-500 hover:text-white"
        >
          <X size={16} strokeWidth={2} />
        </TitleBtn>
      </div>
    </div>
  )
}

function TitleBtn({
  children,
  onClick,
  className = '',
  title,
}: {
  children: React.ReactNode
  onClick: () => void
  className?: string
  title?: string
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={[
        'h-14 w-14 flex items-center justify-center transition-colors',
        'text-white hover:bg-white/10',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}