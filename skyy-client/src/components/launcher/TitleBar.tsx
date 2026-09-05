import React, { useEffect, useState } from 'react'
import { X, Globe2, Headset, MessageCircle, LogOut } from 'lucide-react'
import { useClosingStore } from '@/store/closing'
import { useSkyyStore } from '@/store'

import logoImage from '../../img/logo.png'
import defaultHead from '../../img/default-head.png'

function OnlineIndicator() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const unsub = window.skyy.onOnlineCount(setCount)
    return unsub
  }, [])

  if (count <= 0) return null

  return (
    <div
      className="group relative flex items-center gap-1.5 px-3 h-8 rounded-md bg-gradient-to-r from-emerald-500/15 via-emerald-400/10 to-emerald-500/15 border border-emerald-400/25 shadow-[0_0_12px_-4px_rgba(16,185,129,0.6)] transition-all hover:border-emerald-400/50 whitespace-nowrap"
      title={`${count} jugador${count !== 1 ? 'es' : ''} conectado${count !== 1 ? 's' : ''} al launcher`}
    >
      <Globe2
        size={15}
        className="text-emerald-300 animate-[spin_16s_linear_infinite] shrink-0"
        strokeWidth={2.4}
      />
      <span className="text-[12px] font-extrabold leading-none text-emerald-300 tabular-nums tracking-wide">
        {count}
      </span>
      <span className="text-[12px] font-extrabold leading-none text-emerald-300 tracking-wide">
        EN LINEA
      </span>
    </div>
  )
}

export function TitleBar() {
  return (
    <div
      className="h-16 flex items-center justify-between bg-[#000000] border-b border-black select-none shrink-0 overflow-visible pr-[108px]"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      {/* Logo y nombre */}
      <div
        className="flex items-center gap-3 px-2 h-full"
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

        <OnlineIndicator />

        <button
          onClick={() => window.skyy.openExternal('https://discord.gg/8BAfv3c4eJ')}
          title="Foro / Discord"
          className="h-9 w-9 flex items-center justify-center text-white hover:bg-white/10 rounded-lg transition-colors"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <MessageCircle size={20} strokeWidth={2} />
        </button>

        <button
          onClick={() => window.skyy.openExternal('mailto:skyyclient@hotmail.com')}
          title="Contactar soporte (skyyclient@hotmail.com)"
          className="h-9 w-9 flex items-center justify-center text-white hover:bg-white/10 rounded-lg transition-colors"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <Headset size={20} strokeWidth={2} />
        </button>
      </div>
    </div>
  )
}

export function WindowControlsBar() {
  const account = useSkyyStore((s) => s.account)
  const loginOffline = useSkyyStore((s) => s.loginOffline)
  const loginDiscord = useSkyyStore((s) => s.loginDiscord)
  const logout = useSkyyStore((s) => s.logout)

  const [showMenu, setShowMenu] = useState(false)
  const [showOfflineModal, setShowOfflineModal] = useState(false)
  const [offlineName, setOfflineName] = useState('')
  const menuRef = React.useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!showMenu) return
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [showMenu])

  const handleOfflineLogin = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = offlineName.trim()
    if (!trimmed || trimmed.length < 3 || trimmed.length > 16) return
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) return
    loginOffline(trimmed)
    setShowOfflineModal(false)
    setOfflineName('')
  }

  return (
    <>
      {/* Close button — fixed top-right */}
      <button
        onClick={() => useClosingStore.getState().startClose()}
        title="Cerrar"
        className="fixed top-0 right-1 z-50 h-16 w-11 flex items-center justify-center"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <div className="h-9 w-11 flex items-center justify-center rounded-md bg-white/10 text-white hover:bg-rose-500 hover:text-white transition-colors mr-2">
          <X size={18} strokeWidth={2} />
        </div>
      </button>

      {/* Profile box — a la izquierda del cerrar */}
      <div
        className="fixed top-0 right-14 z-50 flex items-center h-16 pr-2"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <div className="flex items-center gap-2.5 px-3 py-0.5 rounded-lg bg-skyy-gradient bg-[length:200%_200%] shadow-lg shadow-skyy-violet/30">
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
            >
              <div className="relative w-7 h-7 rounded-md overflow-hidden shrink-0">
                {account ? (
                  account.avatar ? (
                    <img src={account.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <img src={defaultHead} alt="" className="w-full h-full object-cover" />
                  )
                ) : (
                  <div className="w-full h-full rounded-md bg-white/10 flex items-center justify-center">
                    <Headset size={14} className="text-white/60" />
                  </div>
                )}
                {account && (
                  <span
                    className={[
                      'absolute bottom-0 right-0 w-2 h-2 rounded-full border border-black',
                      account.accessToken === 'offline' ? 'bg-zinc-400' : 'bg-emerald-400',
                    ].join(' ')}
                  />
                )}
              </div>
              <span className="text-xs font-bold text-white truncate max-w-[120px]">
                {account ? account.username : 'Invitado'}
              </span>
            </button>

            {showMenu && (
              <div className="absolute top-full right-0 mt-2 w-64 bg-[#111111] border border-black rounded-xl shadow-2xl overflow-hidden z-50 animate-fade-in-up">
                {account && (
                  <>
                    <div className="flex items-center gap-3 px-4 py-3 bg-white/[0.02]">
                      <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0">
                        {account.avatar ? (
                          <img src={account.avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <img src={defaultHead} alt="" className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-skyy-text truncate">{account.username}</div>
                        <div className="text-[10px] text-skyy-muted">
                          {account.accessToken === 'offline' ? 'Sesion offline' : 'Conectado'}
                        </div>
                      </div>
                    </div>
                    <div className="border-t border-black" />
                  </>
                )}

                <button
                  onClick={() => { setShowMenu(false); setShowOfflineModal(true) }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-skyy-text hover:bg-white/5 transition-colors text-left"
                >
                  <span className="w-4 h-4 rounded-full bg-zinc-500 border border-black shrink-0" />
                  <div>
                    <div className="font-semibold">Cuenta offline</div>
                    <div className="text-[10px] text-skyy-muted">
                      {account ? 'Cambiar a offline' : 'Jugar sin sesion'}
                    </div>
                  </div>
                </button>
                <div className="border-t border-black" />
                <button
                  onClick={() => { setShowMenu(false); void loginDiscord() }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-skyy-text hover:bg-white/5 transition-colors text-left"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-[#5865F2] shrink-0">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" fill="currentColor"/>
                  </svg>
                  <div>
                    <div className="font-semibold">
                      {account ? 'Cambiar a Discord' : 'Unirse al Discord'}
                    </div>
                    <div className="text-[10px] text-skyy-muted">
                      {account ? 'Reloguearse' : 'Abrir invitacion'}
                    </div>
                  </div>
                </button>

                {account && (
                  <>
                    <div className="border-t border-black" />
                    <button
                      onClick={() => { setShowMenu(false); void logout() }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-rose-300 hover:bg-rose-500/10 transition-colors text-left"
                    >
                      <LogOut size={16} className="shrink-0" />
                      <div>
                        <div className="font-semibold">Cerrar sesion</div>
                      </div>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showOfflineModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowOfflineModal(false)} />
          <div className="relative bg-[#111111] border border-black rounded-2xl w-[380px] shadow-2xl animate-fade-in-up">
            <div className="p-6">
              <h2 className="font-minecraft text-base text-skyy-text mb-1">Cuenta offline</h2>
              <p className="text-xs text-skyy-muted mb-5">Ingresa un nombre para jugar sin conexion.</p>
              <form onSubmit={handleOfflineLogin}>
                <input
                  autoFocus
                  value={offlineName}
                  onChange={(e) => setOfflineName(e.target.value)}
                  placeholder="Tu nombre de jugador"
                  maxLength={16}
                  className="w-full bg-skyy-surface border border-black rounded-lg px-4 py-3 text-sm text-skyy-text placeholder-skyy-muted focus:outline-none focus:border-skyy-violet/50 transition-colors mb-4"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowOfflineModal(false)} className="px-4 py-2.5 rounded-lg text-sm text-skyy-muted hover:text-white hover:bg-white/5 transition-colors">
                    Cancelar
                  </button>
                  <button type="submit" className="px-5 py-2.5 rounded-lg bg-skyy-gradient bg-[length:200%_200%] hover:bg-[position:100%_50%] text-white text-sm font-semibold transition-all duration-300 hover:-translate-y-0.5 shadow-glow">
                    Entrar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
