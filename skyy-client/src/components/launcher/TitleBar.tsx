import React, { useEffect, useState } from 'react'
import { Minus, Square, X, Bell, Folder, Globe2, Headset } from 'lucide-react'
import { toast } from '@/store/toast'
import { useClosingStore } from '@/store/closing'

import logoImage from '../../img/logo.png'

function OnlineIndicator() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const unsub = window.skyy.onOnlineCount(setCount)
    return unsub
  }, [])

  if (count <= 0) return null

  return (
    <div
      className="group relative flex items-center gap-1.5 px-2.5 h-7 rounded-md bg-gradient-to-r from-emerald-500/15 via-emerald-400/10 to-emerald-500/15 border border-emerald-400/25 shadow-[0_0_12px_-4px_rgba(16,185,129,0.6)] transition-all hover:border-emerald-400/50 whitespace-nowrap"
      title={`${count} jugador${count !== 1 ? 'es' : ''} conectado${count !== 1 ? 's' : ''} al launcher`}
    >
      <Globe2
        size={13}
        className="text-emerald-300 animate-[spin_16s_linear_infinite] shrink-0"
        strokeWidth={2.4}
      />
      <span className="text-[11px] font-extrabold leading-none text-emerald-300 tabular-nums tracking-wide">
        {count}
      </span>
      <span className="text-[11px] font-extrabold leading-none text-emerald-300 tracking-wide">
        en línea
      </span>
    </div>
  )
}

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
        <div className="flex items-center mr-0.5">
          <OnlineIndicator />
        </div>

        <TitleBtn
          onClick={() => window.skyy.openExternal('mailto:skyyclient@hotmail.com')}
          title="Contactar soporte (skyyclient@hotmail.com)"
        >
          <Headset size={18} strokeWidth={2} />
        </TitleBtn>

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
