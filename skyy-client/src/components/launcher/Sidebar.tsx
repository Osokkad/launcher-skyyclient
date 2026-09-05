import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Home,
  Package,
  Settings,
  Sparkles,
  Store,
  Shirt,
} from 'lucide-react'
import type { Page } from '@/types'

interface NavItem {
  key: Page
  label: string
  icon: React.ReactNode
  href?: string
}

// Grupos separados visualmente por un divider. Sin labels (icon-only nav),
// agrupar por semantica ayuda a leer la jerarquia: primero acciones internas
// del launcher, despues links a comunidad/externos.
const NAV_GROUPS: Array<{ items: NavItem[] }> = [
  {
    items: [
      { key: 'home', label: 'Inicio', icon: <Home size={24} /> },
      { key: 'mods', label: 'Mods', icon: <Package size={24} /> },
      { key: 'personalizar', label: 'Personalizar', icon: <Shirt size={24} /> },
    ],
  },
  {
    items: [
      { key: 'novedades', label: 'Novedades', icon: <Sparkles size={24} /> },
      { key: 'shop', label: 'Tienda', icon: <Store size={24} />, href: 'https://skyyclient.site/' },
    ],
  },
]

export function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()

  const currentPage = (location.pathname.slice(1) || 'home') as Page
  const go = (page: Page) => navigate(`/${page === 'home' ? '' : page}`)

  const handleNav = (item: NavItem) => {
    if (item.href) {
      void window.skyy.openExternal(item.href)
      return
    }
    go(item.key)
  }

  return (
    <aside className="w-20 shrink-0 flex flex-col bg-[#000000] border-r border-black overflow-hidden">
      <nav className="flex-1 min-h-0 overflow-y-auto px-2 pt-4 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {NAV_GROUPS.map((group, groupIdx) => (
          <React.Fragment key={groupIdx}>
            {groupIdx > 0 && (
              <div className="my-3 mx-3 h-px bg-white/[0.06]" aria-hidden />
            )}
            <div className="space-y-3">
              {group.items.map((item) => (
                <button
                  key={item.key}
                  onClick={() => handleNav(item)}
                  title={item.label}
                  className={[
                    'w-full aspect-square flex items-center justify-center rounded-xl transition-all duration-150',
                    currentPage === item.key && !item.href
                      ? 'bg-skyy-violet/15 text-skyy-violet'
                      : 'text-white hover:bg-white/5',
                  ].join(' ')}
                >
                  {item.icon}
                </button>
              ))}
            </div>
          </React.Fragment>
        ))}
      </nav>

      {/* Opciones — sin zona de cuenta separada. El perfil vive ahora en el hero
          del Home (componente AccountMenu), donde el user pidio agrandarlo. */}
      <div className="px-2 pb-3 border-t border-black pt-3">
        <button
          onClick={() => go('settings')}
          title="Opciones"
          className={[
            'w-full aspect-square flex items-center justify-center rounded-xl transition-all duration-150',
            currentPage === 'settings'
              ? 'bg-skyy-violet/15 text-skyy-violet'
              : 'text-white hover:bg-white/5',
          ].join(' ')}
        >
          <Settings size={24} />
        </button>
      </div>
    </aside>
  )
}
