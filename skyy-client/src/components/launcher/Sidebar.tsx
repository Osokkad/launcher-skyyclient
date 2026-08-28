import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Home,
  FolderOpen,
  Package,
  Settings,
  User,
  LogOut,
} from 'lucide-react'

import { useSkyyStore } from '@/store'
import type { Page } from '@/types'

interface NavItem {
  key: Page
  label: string
  icon: React.ReactNode
}

const NAV: NavItem[] = [
  {
    key: 'home',
    label: 'Inicio',
    icon: <Home size={22} />,
  },
  {
    key: 'installations',
    label: 'Instalaciones',
    icon: <FolderOpen size={22} />,
  },
  {
    key: 'mods',
    label: 'Mods',
    icon: <Package size={22} />,
  },
  {
    key: 'settings',
    label: 'Opciones',
    icon: <Settings size={22} />,
  },
]

export function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()

  const account = useSkyyStore((s) => s.account)
  const logout = useSkyyStore((s) => s.logout)

  const currentPage = (location.pathname.slice(1) || 'home') as Page

  const go = (page: Page) => {
    navigate(`/${page === 'home' ? '' : page}`)
  }

  return (
    <aside className="w-64 shrink-0 flex flex-col bg-[#000000] border-r border-skyy-border overflow-hidden">
      <nav className="flex-1 px-3 pt-4 pb-4 space-y-4">
        {NAV.map((item) => (
          <button
            key={item.key}
            onClick={() => go(item.key)}
            className={[
              'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-base font-semibold transition-all duration-150',
              currentPage === item.key
                ? 'bg-skyy-violet/15 text-skyy-violet'
                : 'text-skyy-muted hover:text-white hover:bg-white/5',
            ].join(' ')}
          >
            <span
              className={
                currentPage === item.key
                  ? 'text-skyy-violet'
                  : 'text-skyy-muted'
              }
            >
              {item.icon}
            </span>

            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="px-3 pb-3 border-t border-skyy-border pt-3">
        {account ? (
          <div className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/5 transition-colors w-full">
            <button
              onClick={() => go('settings')}
              className="flex items-center gap-3 flex-1 min-w-0 text-left"
            >
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-skyy-violet/20 border border-skyy-violet/30 flex items-center justify-center text-skyy-violet font-bold text-base shrink-0">
                {account.avatar ? (
                  <img
                    src={account.avatar}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  account.username.slice(0, 1).toUpperCase()
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-skyy-text truncate">
                  {account.username}
                </div>

                <div className="text-xs flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-emerald-400">
                    Conectado
                  </span>
                </div>
              </div>
            </button>

            <button
              onClick={() => {
                void logout()
              }}
              className="text-skyy-muted hover:text-skyy-pink transition-colors p-2"
              title="Cerrar sesión"
            >
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => go('settings')}
            className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/5 transition-colors w-full"
          >
            <div className="w-10 h-10 rounded-lg bg-skyy-surface border border-skyy-border flex items-center justify-center text-skyy-muted shrink-0">
              <User size={20} />
            </div>

            <div className="text-sm font-semibold text-skyy-muted">
              Iniciar sesión
            </div>
          </button>
        )}
      </div>
    </aside>
  )
}