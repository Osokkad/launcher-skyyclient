import React, { useState } from 'react'
import { Sparkles, ChevronRight, ArrowLeft, Calendar } from 'lucide-react'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Badge } from '@/components/ui/Badge'

interface Novedad {
  id: string
  title: string
  description: string
  fullDescription: string
  date: string
  type: 'update' | 'feature' | 'fix' | 'announcement'
  version?: string
  image?: string
}

// ============================================================
// NOVEDADES — DATOS DE EJEMPLO (MOCK)
// ------------------------------------------------------------
// Estos son datos de demostración. Para usar datos reales,
// reemplazá el contenido de NOVEDADES_DATA por tus propias
// novedades, o conectalo a tu fuente (API/archivo) en vez de
// esta constante. Cada publicacion: { id, title, description,
// fullDescription, date, type, version?, image? }
//   - type: 'update' | 'feature' | 'fix' | 'announcement'
// ============================================================
const NOVEDADES_DATA: Novedad[] = [
  {
    id: '1',
    title: 'SKYY CLIENT v1.1.0',
    description: 'Nueva página de Mods con búsqueda en Modrinth, icons de redes sociales, fuente Minecraft en todo el launcher.',
    fullDescription: 'En esta versión importante del launcher hemos agregado múltiples mejoras:\n\n• Nueva sección de Mods con búsqueda en tiempo real usando la API de Modrinth\n• Filtros por versión de Minecraft, loader y categoría\n• Descarga e instalación automática de mods en .skyyclient/mods/\n• Iconos de redes sociales en los Enlaces Rápidos\n• Fuente Silkscreen (Minecraft) aplicada a todo el launcher\n• Nuevo icono personalizado del launcher\n• Login con Discord con invitación automática al servidor\n• Resolución por defecto cambiada a 1920x1080\n• Navegación "Novedades" agregada\n\nEsperamos que disfruten estas nuevas funcionalidades.',
    date: '2026-08-28',
    type: 'update',
    version: '1.1.0',
  },
  {
    id: '2',
    title: 'Búsqueda de Mods integrada',
    description: 'Ahora podés buscar y descargar mods directamente desde el launcher usando la API de Modrinth.',
    fullDescription: 'La nueva integración con Modrinth permite buscar entre miles de mods.\n\nCaracterísticas:\n• Búsqueda en tiempo real con debounce\n• Filtros por versión de Minecraft\n• Filtros por loader (Fabric, Forge, NeoForge, Quilt)\n• Filtros por categoría (performance, magic, adventure, etc.)\n• Vista detallada de cada mod con todas sus versiones\n• Descarga directa a .skyyclient/mods/\n• Pestaña de mods instalados con opción de desinstalar\n\nModrinth es una plataforma open-source de mods, completamente gratuita y sin API key.',
    date: '2026-08-28',
    type: 'feature',
    version: '1.1.0',
  },
  {
    id: '3',
    title: 'Comunidad de Discord',
    description: 'Unite a nuestro servidor de Discord desde el menú de cuenta del launcher.',
    fullDescription: 'Ahora podés acceder a nuestra comunidad de Discord directamente desde el launcher.\n\nEl flujo es simple:\n1. Abrí el menú de cuenta en la barra lateral\n2. Tocá "Unirse al Discord"\n3. Se abre la invitación a nuestro servidor en tu navegador\n\nTambién seguimos ofreciendo login offline (estilo TLauncher) para jugar sin necesidad de cuenta de Microsoft.',
    date: '2026-08-27',
    type: 'feature',
    version: '1.0.5',
  },
  {
    id: '4',
    title: 'Corrección de UUID offline',
    description: 'Se arregló el formato del UUID para cuentas offline que causaba errores al iniciar.',
    fullDescription: 'El UUID generado para cuentas offline tenía un formato incorrecto que causaba problemas al iniciar el juego.\n\nAntes: "offline-nombredeusuario"\nAhora: UUID v4 válido con hash del nombre\n\nEste cambio ensure que las cuentas offline funcionen correctamente con todos los modloaders y servidores.',
    date: '2026-08-26',
    type: 'fix',
    version: '1.0.4',
  },
  {
    id: '5',
    title: 'SKYY CLIENT v1.0.0',
    description: 'Primera versión oficial del launcher. Login con Discord, gestión de perfiles, descarga de versiones vanilla.',
    fullDescription: '¡Lanzamos la primera versión oficial de SKYY CLIENT!\n\nFunciones principales:\n• Login con Discord y cuentas offline\n• Gestión de perfiles de juego\n• Descarga automática de versiones vanilla de Minecraft\n• Selector de versiones con búsqueda\n• Panel de noticias con la API de Mojang\n• Configuración de memoria, resolución y más\n• Console de logs en tiempo real\n• Interfaz moderna con tema violeta/magenta\n\nEste es solo el comienzo. Próximamente agregaremos mods, modpacks, y muchas funciones más.',
    date: '2026-08-25',
    type: 'announcement',
    version: '1.0.0',
  },
]

const TYPE_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  update: { bg: 'bg-skyy-violet/20', text: 'text-violet-300', label: 'Actualización' },
  feature: { bg: 'bg-emerald-500/20', text: 'text-emerald-300', label: 'Nueva función' },
  fix: { bg: 'bg-amber-500/20', text: 'text-amber-300', label: 'Corrección' },
  announcement: { bg: 'bg-sky-500/20', text: 'text-sky-300', label: 'Anuncio' },
}

export default function Novedades() {
  const [filter, setFilter] = useState<string>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const formatted = [...NOVEDADES_DATA].sort((a, b) => b.date.localeCompare(a.date))
  const filtered = filter === 'all' ? formatted : formatted.filter((n) => n.type === filter)
  const selected = formatted.find((n) => n.id === selectedId)

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
  }

  if (selected) {
    const typeStyle = TYPE_COLORS[selected.type] || TYPE_COLORS.update
    return (
      <div className="flex flex-col gap-6">
        <button
          onClick={() => setSelectedId(null)}
          className="flex items-center gap-2 text-skyy-muted hover:text-skyy-text w-fit transition-colors"
        >
          <ArrowLeft size={16} /> Volver
        </button>
        <GlassPanel className="p-8">
          <div className="flex items-center gap-3 mb-3">
            <Badge className={`${typeStyle.bg} ${typeStyle.text}`}>
              {typeStyle.label}
            </Badge>
            {selected.version && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-skyy-muted">
                v{selected.version}
              </span>
            )}
            <span className="text-xs text-skyy-muted flex items-center gap-1">
              <Calendar size={12} />
              {formatDate(selected.date)}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-skyy-text font-display">
            {selected.title}
          </h1>
          <div className="mt-4 rounded-xl overflow-hidden h-48 bg-skyy-gradient/20 flex items-center justify-center">
            {selected.image ? (
              <img src={selected.image} alt={selected.title} className="w-full h-full object-cover" />
            ) : (
              <Sparkles size={48} className="text-skyy-violet/50" />
            )}
          </div>
          <div className="mt-5 text-sm text-skyy-muted leading-relaxed whitespace-pre-line">
            {selected.fullDescription}
          </div>
        </GlassPanel>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-display text-skyy-text tracking-wide">
          NOVEDADES
        </h1>
        <p className="text-sm text-skyy-muted mt-1">
          Últimas actualizaciones y novedades del launcher
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: 'Todas' },
          { key: 'update', label: 'Actualizaciones' },
          { key: 'feature', label: 'Nuevas funciones' },
          { key: 'fix', label: 'Correcciones' },
          { key: 'announcement', label: 'Anuncios' },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === f.key
                ? 'bg-skyy-violet/30 text-violet-300 border border-skyy-violet/40'
                : 'text-skyy-muted hover:text-skyy-text border border-transparent'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <GlassPanel className="p-12 text-center text-skyy-muted text-sm">
          No hay novedades para mostrar.
        </GlassPanel>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((novedad, i) => {
            const typeStyle = TYPE_COLORS[novedad.type] || TYPE_COLORS.update
            return (
              <button
                key={novedad.id}
                onClick={() => setSelectedId(novedad.id)}
                className={`glass rounded-2xl p-6 text-left hover:bg-white/[0.05] transition-colors group ${
                  i === 0 ? 'md:col-span-2' : ''
                }`}
              >
                <div
                  className={`rounded-xl overflow-hidden mb-4 flex items-center justify-center bg-skyy-gradient/20 ${
                    i === 0 ? 'h-44' : 'h-28'
                  }`}
                >
                  {novedad.image ? (
                    <img src={novedad.image} alt={novedad.title} className="w-full h-full object-cover" />
                  ) : (
                    <Sparkles size={i === 0 ? 40 : 28} className="text-skyy-violet/40" />
                  )}
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <Badge className={`${typeStyle.bg} ${typeStyle.text}`}>
                    {typeStyle.label}
                  </Badge>
                  {novedad.version && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-skyy-muted">
                      v{novedad.version}
                    </span>
                  )}
                  <span className="text-[10px] text-skyy-muted flex items-center gap-1">
                    <Calendar size={10} />
                    {formatDate(novedad.date)}
                  </span>
                </div>
                <h3 className={`font-bold text-skyy-text font-display ${i === 0 ? 'text-xl' : 'text-base'}`}>
                  {novedad.title}
                </h3>
                <p className="text-xs text-skyy-muted mt-2 line-clamp-3">{novedad.description}</p>
                <div className="mt-3 flex items-center gap-1 text-skyy-violet text-xs group-hover:gap-2 transition-all">
                  Leer más <ChevronRight size={13} />
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
