import React, { useState } from 'react'
import { Package, Puzzle, Download, Trash2, FolderOpen, Plus } from 'lucide-react'
import { useSkyyStore } from '@/store'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { toast } from '@/store/toast'
import type { ModLoader } from '@/types'

interface MockMod {
  id: string
  name: string
  category: string
  version: string
  mcVersion: string
  loader: ModLoader
  downloads: string
  description: string
  installed: boolean
}

const LOADERS: Array<{ value: ModLoader; label: string; recommended?: boolean }> = [
  { value: 'vanilla', label: 'VANILLA' },
  { value: 'fabric', label: 'FABRIC', recommended: true },
  { value: 'forge', label: 'FORGE' },
  { value: 'neoforge', label: 'NEOFORGE' },
  { value: 'quilt', label: 'QUILT' },
]

const MOCK_MODS: MockMod[] = [
  { id: 'm1', name: 'Sodium', category: 'Rendimiento', version: '0.6.1', mcVersion: '1.21', loader: 'fabric', downloads: '12M', description: 'Motor de renderizado moderno que mejora drásticamente el rendimiento.', installed: false },
  { id: 'm2', name: 'Lithium', category: 'Rendimiento', version: '0.13', mcVersion: '1.21', loader: 'fabric', downloads: '5M', description: 'Optimizaciones al motor del juego sin cambiar el comportamiento.', installed: false },
  { id: 'm3', name: 'Fabric API', category: 'Librería', version: '0.104', mcVersion: '1.21', loader: 'fabric', downloads: '20M', description: 'API esencial para la mayoría de los mods de Fabric.', installed: true },
  { id: 'm4', name: 'JEI', category: 'Utilidad', version: '17.0', mcVersion: '1.21', loader: 'forge', downloads: '15M', description: 'Just Enough Items - muestra recetas e ítems.', installed: false },
  { id: 'm5', name: 'OptiFine', category: 'Rendimiento', version: 'HD U I5', mcVersion: '1.20', loader: 'forge', downloads: '30M', description: 'Optimizaciones y shaders para Minecraft.', installed: false },
  { id: 'm6', name: 'JourneyMap', category: 'Mapa', version: '5.10', mcVersion: '1.21', loader: 'fabric', downloads: '8M', description: 'Mapa en tiempo real con marcadores y waypoints.', installed: false },
]

export default function Mods() {
  const [loaderFilter, setLoaderFilter] = useState<ModLoader | 'all'>('all')
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [newModUrl, setNewModUrl] = useState('')

  const filtered = MOCK_MODS.filter((m) => {
    const matchesLoader = loaderFilter === 'all' || m.loader === loaderFilter
    const matchesSearch = m.name.toLowerCase().includes(search.toLowerCase())
    return matchesLoader && matchesSearch
  })

  const handleAdd = () => {
    setAddOpen(false)
    setNewModUrl('')
    toast.success('Mod añadido', 'El mod se ha agregado a tu biblioteca.')
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-skyy-text tracking-wide">
            MODS / MODPACKS
          </h1>
          <p className="text-sm text-skyy-muted mt-1">
            Gestiona tus mods y modpacks
          </p>
        </div>
        <Button icon={<Plus size={15} />} onClick={() => setAddOpen(true)}>
          Añadir mod
        </Button>
      </div>

      {/* Loader filter */}
      <div className="flex flex-wrap gap-2">
        <LoaderPill active={loaderFilter === 'all'} onClick={() => setLoaderFilter('all')}>
          Todos
        </LoaderPill>
        {LOADERS.map((l) => (
          <LoaderPill
            key={l.value}
            active={loaderFilter === l.value}
            onClick={() => setLoaderFilter(l.value)}
          >
            {l.label}
            {l.recommended && <span className="text-[8px] text-skyy-violet ml-1">★</span>}
          </LoaderPill>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar mods..."
          className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-skyy-text placeholder-skyy-muted focus:outline-none focus:border-skyy-violet/50"
        />
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 flex-1">
        {filtered.map((mod) => (
          <div key={mod.id} className="glass rounded-2xl p-5 flex flex-col hover:bg-white/[0.05] transition-colors">
            <div className="flex items-start justify-between mb-2">
              <div className="flex gap-3 items-center">
                <div className="w-10 h-10 rounded-xl bg-skyy-surface border border-skyy-violet/20 flex items-center justify-center text-skyy-violet">
                  <Puzzle size={20} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-skyy-text">{mod.name}</div>
                  <div className="text-[10px] text-skyy-muted">v{mod.version} · MC {mod.mcVersion}</div>
                </div>
              </div>
              <Badge variant={mod.loader === 'fabric' ? 'violet' : mod.loader === 'forge' ? 'info' : 'neutral'}>
                {mod.loader}
              </Badge>
            </div>
            <p className="text-xs text-skyy-muted leading-relaxed mb-3 flex-1">{mod.description}</p>
            <div className="flex items-center gap-2">
              <Badge variant="neutral">{mod.category}</Badge>
              <Badge variant="neutral">⬇ {mod.downloads}</Badge>
              <div className="flex-1" />
              {mod.installed ? (
                <Button size="sm" variant="success" icon={<FolderOpen size={14} />}>
                  Instalado
                </Button>
              ) : (
                <Button size="sm" variant="outline" icon={<Download size={14} />}>
                  Descargar
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Añadir mod desde URL">
        <p className="text-sm text-skyy-muted mb-4">
          Introduce la URL de descarga de un archivo <span className="text-skyy-violet">.jar</span>
          o <span className="text-skyy-violet">.zip</span> de un mod o modpack.
        </p>
        <input
          value={newModUrl}
          onChange={(e) => setNewModUrl(e.target.value)}
          placeholder="https://example.com/mod.jar"
          className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-skyy-text placeholder-skyy-muted focus:outline-none focus:border-skyy-violet/50 mb-4"
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setAddOpen(false)}>Cancelar</Button>
          <Button onClick={handleAdd} disabled={!newModUrl.trim()}>Añadir</Button>
        </div>
      </Modal>
    </div>
  )
}

function LoaderPill({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={[
        'px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors',
        active
          ? 'bg-skyy-violet/30 text-violet-300 border border-skyy-violet/40'
          : 'text-skyy-muted hover:text-skyy-text border border-transparent',
      ].join(' ')}
    >
      {children}
    </button>
  )
}
