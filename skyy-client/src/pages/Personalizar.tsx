import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Upload,
  Trash2,
  Check,
  Shirt,
  Palette,
  Sparkles,
  Loader2,
  RotateCw,
  Play,
  Pause,
} from 'lucide-react'
import { useSkyyStore } from '@/store'
import { toast } from '@/store/toast'
import type { SavedSkin, SkinModel, SkinsState } from '@/types'

/**
 * Coordenadas UV oficiales de una skin de Minecraft 64x64.
 * Cada parte tiene 6 caras (top, bottom, front, back, right, left).
 */
type Face = 'top' | 'bottom' | 'front' | 'back' | 'right' | 'left'
type PartUV = Record<Face, { x: number; y: number; w: number; h: number }>

const HEAD_UV: PartUV = {
  top:    { x: 8,  y: 0,  w: 8, h: 8 },
  bottom: { x: 16, y: 0,  w: 8, h: 8 },
  right:  { x: 0,  y: 8,  w: 8, h: 8 },
  front:  { x: 8,  y: 8,  w: 8, h: 8 },
  left:   { x: 16, y: 8,  w: 8, h: 8 },
  back:   { x: 24, y: 8,  w: 8, h: 8 },
}
const BODY_UV: PartUV = {
  top:    { x: 20, y: 16, w: 8, h: 4 },
  bottom: { x: 28, y: 16, w: 8, h: 4 },
  right:  { x: 16, y: 20, w: 4, h: 12 },
  front:  { x: 20, y: 20, w: 8, h: 12 },
  left:   { x: 28, y: 20, w: 4, h: 12 },
  back:   { x: 32, y: 20, w: 8, h: 12 },
}
const R_ARM_UV_CLASSIC: PartUV = {
  top:    { x: 44, y: 16, w: 4, h: 4 },
  bottom: { x: 48, y: 16, w: 4, h: 4 },
  right:  { x: 40, y: 20, w: 4, h: 12 },
  front:  { x: 44, y: 20, w: 4, h: 12 },
  left:   { x: 48, y: 20, w: 4, h: 12 },
  back:   { x: 52, y: 20, w: 4, h: 12 },
}
const R_ARM_UV_SLIM: PartUV = {
  top:    { x: 44, y: 16, w: 3, h: 4 },
  bottom: { x: 47, y: 16, w: 3, h: 4 },
  right:  { x: 40, y: 20, w: 4, h: 12 },
  front:  { x: 44, y: 20, w: 3, h: 12 },
  left:   { x: 47, y: 20, w: 4, h: 12 },
  back:   { x: 51, y: 20, w: 3, h: 12 },
}
const L_ARM_UV_CLASSIC: PartUV = {
  top:    { x: 36, y: 48, w: 4, h: 4 },
  bottom: { x: 40, y: 48, w: 4, h: 4 },
  right:  { x: 32, y: 52, w: 4, h: 12 },
  front:  { x: 36, y: 52, w: 4, h: 12 },
  left:   { x: 40, y: 52, w: 4, h: 12 },
  back:   { x: 44, y: 52, w: 4, h: 12 },
}
const L_ARM_UV_SLIM: PartUV = {
  top:    { x: 36, y: 48, w: 3, h: 4 },
  bottom: { x: 39, y: 48, w: 3, h: 4 },
  right:  { x: 32, y: 52, w: 4, h: 12 },
  front:  { x: 36, y: 52, w: 3, h: 12 },
  left:   { x: 39, y: 52, w: 4, h: 12 },
  back:   { x: 43, y: 52, w: 3, h: 12 },
}
const R_LEG_UV: PartUV = {
  top:    { x: 4,  y: 16, w: 4, h: 4 },
  bottom: { x: 8,  y: 16, w: 4, h: 4 },
  right:  { x: 0,  y: 20, w: 4, h: 12 },
  front:  { x: 4,  y: 20, w: 4, h: 12 },
  left:   { x: 8,  y: 20, w: 4, h: 12 },
  back:   { x: 12, y: 20, w: 4, h: 12 },
}
const L_LEG_UV: PartUV = {
  top:    { x: 20, y: 48, w: 4, h: 4 },
  bottom: { x: 24, y: 48, w: 4, h: 4 },
  right:  { x: 16, y: 52, w: 4, h: 12 },
  front:  { x: 20, y: 52, w: 4, h: 12 },
  left:   { x: 24, y: 52, w: 4, h: 12 },
  back:   { x: 28, y: 52, w: 4, h: 12 },
}

const PX = 8 // píxeles por bloque de textura

/**
 * Renderiza una parte del cuerpo como un caja 3D CSS usando la textura de la skin.
 */
function BodyPart({
  uv,
  width,
  height,
  depth,
  skinUrl,
  style,
  className,
}: {
  uv: PartUV
  width: number
  height: number
  depth: number
  skinUrl: string | null
  style?: React.CSSProperties
  className?: string
}) {
  const faceStyle = (face: Face, w: number, h: number): React.CSSProperties => {
    const src = uv[face]
    return skinUrl
      ? {
          width: `${w}px`,
          height: `${h}px`,
          backgroundImage: `url(${skinUrl})`,
          backgroundRepeat: 'no-repeat',
          imageRendering: 'pixelated',
          backgroundSize: `${64 * PX}px ${64 * PX}px`,
          backgroundPosition: `-${src.x * PX}px -${src.y * PX}px`,
          position: 'absolute',
          top: 0,
          left: 0,
        }
      : {
          width: `${w}px`,
          height: `${h}px`,
          background: '#2a2a3a',
          position: 'absolute',
          top: 0,
          left: 0,
        }
  }

  return (
    <div
      className={className}
      style={{
        position: 'absolute',
        width: `${width}px`,
        height: `${height}px`,
        transformStyle: 'preserve-3d',
        ...style,
      }}
    >
      {/* front */}
      <div style={{ ...faceStyle('front', width, height), transform: `translateZ(${depth / 2}px)` }} />
      {/* back */}
      <div style={{ ...faceStyle('back', width, height), transform: `translateZ(-${depth / 2}px) rotateY(180deg)` }} />
      {/* right */}
      <div style={{ ...faceStyle('right', depth, height), transform: `translateX(-${depth / 2}px) rotateY(-90deg)` }} />
      {/* left */}
      <div style={{ ...faceStyle('left', depth, height), transform: `translateX(${width - depth / 2}px) rotateY(90deg)` }} />
      {/* top */}
      <div style={{ ...faceStyle('top', width, depth), transform: `translateY(-${depth / 2}px) rotateX(90deg)` }} />
      {/* bottom */}
      <div style={{ ...faceStyle('bottom', width, depth), transform: `translateY(${height - depth / 2}px) rotateX(-90deg)` }} />
    </div>
  )
}

function SkinViewer({
  dataUrl,
  model,
  rotating,
  angle,
  onDrag,
}: {
  dataUrl: string | null
  model: SkinModel
  rotating: boolean
  angle: number
  onDrag: (delta: number) => void
}) {
  const armUv = model === 'slim' ? R_ARM_UV_SLIM : R_ARM_UV_CLASSIC
  const lArmUv = model === 'slim' ? L_ARM_UV_SLIM : L_ARM_UV_CLASSIC
  const armWidth = model === 'slim' ? 3 * PX : 4 * PX

  const dragging = useRef<{ x: number } | null>(null)

  const handleMouseDown = (e: React.MouseEvent) => {
    dragging.current = { x: e.clientX }
  }
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging.current) return
    const dx = e.clientX - dragging.current.x
    dragging.current.x = e.clientX
    onDrag(dx)
  }
  const handleMouseUp = () => {
    dragging.current = null
  }

  return (
    <div
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className="relative w-full h-full flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
      style={{ perspective: '900px' }}
    >
      <div
        className={rotating ? 'animate-[skyy-spin_9s_linear_infinite]' : ''}
        style={{
          position: 'relative',
          width: '128px',
          height: '288px',
          transformStyle: 'preserve-3d',
          transform: rotating ? undefined : `rotateY(${angle}deg) rotateX(-8deg)`,
        }}
      >
        {/* Head */}
        <BodyPart
          uv={HEAD_UV}
          width={8 * PX}
          height={8 * PX}
          depth={8 * PX}
          skinUrl={dataUrl}
          style={{ left: '32px', top: '0px' }}
        />
        {/* Body */}
        <BodyPart
          uv={BODY_UV}
          width={8 * PX}
          height={12 * PX}
          depth={4 * PX}
          skinUrl={dataUrl}
          style={{ left: '32px', top: `${8 * PX}px` }}
        />
        {/* Right arm */}
        <BodyPart
          uv={armUv}
          width={armWidth}
          height={12 * PX}
          depth={4 * PX}
          skinUrl={dataUrl}
          style={{ left: `${32 - armWidth}px`, top: `${8 * PX}px` }}
        />
        {/* Left arm */}
        <BodyPart
          uv={lArmUv}
          width={armWidth}
          height={12 * PX}
          depth={4 * PX}
          skinUrl={dataUrl}
          style={{ left: `${32 + 8 * PX}px`, top: `${8 * PX}px` }}
        />
        {/* Right leg */}
        <BodyPart
          uv={R_LEG_UV}
          width={4 * PX}
          height={12 * PX}
          depth={4 * PX}
          skinUrl={dataUrl}
          style={{ left: '32px', top: `${20 * PX}px` }}
        />
        {/* Left leg */}
        <BodyPart
          uv={L_LEG_UV}
          width={4 * PX}
          height={12 * PX}
          depth={4 * PX}
          skinUrl={dataUrl}
          style={{ left: `${32 + 4 * PX}px`, top: `${20 * PX}px` }}
        />
      </div>

      <style>{`
        @keyframes skyy-spin {
          from { transform: rotateY(0deg) rotateX(-8deg); }
          to   { transform: rotateY(360deg) rotateX(-8deg); }
        }
      `}</style>
    </div>
  )
}

export default function Personalizar() {
  const account = useSkyyStore((s) => s.account)
  const [state, setState] = useState<SkinsState>({ active: null, skins: [] })
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [previewDraft, setPreviewDraft] = useState<{ dataUrl: string; model: SkinModel } | null>(null)
  const [rotating, setRotating] = useState(true)
  const [angle, setAngle] = useState(-20)
  const [modelChoice, setModelChoice] = useState<SkinModel>('classic')
  const fileRef = useRef<HTMLInputElement>(null)

  const refresh = useCallback(async () => {
    try {
      const data = await window.skyy.listSkins()
      setState(data)
      if (!selectedId) setSelectedId(data.active ?? data.skins[0]?.id ?? null)
    } catch (err) {
      console.error(err)
      toast.error('Error', 'No se pudieron cargar las skins')
    } finally {
      setLoading(false)
    }
  }, [selectedId])

  useEffect(() => { void refresh() }, [refresh])

  const selected: SavedSkin | null = useMemo(() => {
    if (previewDraft) return null
    return state.skins.find((s) => s.id === selectedId) ?? null
  }, [state.skins, selectedId, previewDraft])

  const currentDataUrl = previewDraft?.dataUrl ?? selected?.dataUrl ?? null
  const currentModel = previewDraft?.model ?? selected?.model ?? modelChoice

  const handleFile = async (file: File) => {
    if (!file) return
    if (file.type !== 'image/png') {
      toast.warning('Formato inválido', 'Solo se admiten archivos PNG')
      return
    }
    if (file.size > 200 * 1024) {
      toast.warning('Archivo muy grande', 'Máximo 200 KB')
      return
    }
    const buf = await file.arrayBuffer()
    // Validar dimensiones (64x64 o 64x32)
    const img = new Image()
    const url = URL.createObjectURL(new Blob([buf], { type: 'image/png' }))
    img.src = url
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('PNG inválido'))
    })
    if (img.width !== 64 || (img.height !== 64 && img.height !== 32)) {
      URL.revokeObjectURL(url)
      toast.warning('Dimensiones inválidas', 'La skin debe ser 64x64 o 64x32 píxeles')
      return
    }

    // Convertir a data URL para preview
    const reader = new FileReader()
    const dataUrl: string = await new Promise((resolve) => {
      reader.onload = () => resolve(reader.result as string)
      reader.readAsDataURL(file)
    })
    URL.revokeObjectURL(url)

    setPreviewDraft({ dataUrl, model: modelChoice })
    // Guardar buffer temporal en ref para el "confirmar"
    pendingBuffer.current = { buf, name: file.name.replace(/\.png$/i, '') || 'Nueva skin' }
  }

  const pendingBuffer = useRef<{ buf: ArrayBuffer; name: string } | null>(null)

  const confirmUpload = async () => {
    if (!pendingBuffer.current || !previewDraft) return
    setUploading(true)
    try {
      const saved = await window.skyy.saveSkin({
        name: pendingBuffer.current.name,
        model: previewDraft.model,
        data: pendingBuffer.current.buf,
      })
      await window.skyy.setActiveSkin(saved.id)
      pendingBuffer.current = null
      setPreviewDraft(null)
      setSelectedId(saved.id)
      toast.success('Skin guardada', `${saved.name} añadida y activada`)
      await refresh()
    } catch (err) {
      toast.error('Error', (err as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const cancelUpload = () => {
    pendingBuffer.current = null
    setPreviewDraft(null)
  }

  const handleDelete = async (id: string) => {
    try {
      const next = await window.skyy.deleteSkin(id)
      setState(next)
      if (selectedId === id) setSelectedId(next.active ?? next.skins[0]?.id ?? null)
      toast.info('Skin eliminada')
    } catch (err) {
      toast.error('Error', (err as Error).message)
    }
  }

  const handleActivate = async (id: string) => {
    try {
      const next = await window.skyy.setActiveSkin(id)
      setState(next)
      toast.success('Skin activada', 'Se aplicará en tu próxima partida')
    } catch (err) {
      toast.error('Error', (err as Error).message)
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-skyy-gradient/20 border border-skyy-violet/30 flex items-center justify-center">
              <Shirt size={20} className="text-skyy-violet" />
            </div>
            <div>
              <h1 className="text-2xl font-bold font-display text-skyy-text tracking-wide">
                PERSONALIZAR
              </h1>
              <p className="text-sm text-skyy-muted mt-0.5">
                Personaliza tu skin de Minecraft · Compatible con todas las versiones
              </p>
            </div>
          </div>
        </div>
        {account && (
          <div className="text-right">
            <div className="text-xs text-skyy-muted">Jugador</div>
            <div className="text-sm font-bold text-skyy-text">{account.username}</div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-6">
        {/* Visor 3D */}
        <div className="relative rounded-2xl border border-white/5 bg-gradient-to-b from-[#0e0820] via-[#080018] to-[#04000f] overflow-hidden">
          <div className="absolute inset-0 opacity-30 pointer-events-none"
               style={{
                 backgroundImage:
                   'radial-gradient(circle at 30% 20%, rgba(192,0,240,0.25), transparent 55%), radial-gradient(circle at 70% 85%, rgba(120,0,240,0.18), transparent 55%)',
               }}
          />
          <div className="relative h-[440px] flex flex-col">
            <div className="flex items-center justify-between px-4 pt-4">
              <div className="flex items-center gap-2 text-xs text-skyy-muted">
                <Palette size={13} />
                <span>Vista 3D</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setRotating((r) => !r)}
                  className="p-1.5 rounded-lg text-skyy-muted hover:text-skyy-violet hover:bg-white/5 transition-colors"
                  title={rotating ? 'Pausar rotación' : 'Girar automáticamente'}
                >
                  {rotating ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <button
                  onClick={() => { setAngle(-20); setRotating(false) }}
                  className="p-1.5 rounded-lg text-skyy-muted hover:text-skyy-violet hover:bg-white/5 transition-colors"
                  title="Resetear vista"
                >
                  <RotateCw size={14} />
                </button>
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center">
              {loading ? (
                <Loader2 size={32} className="text-skyy-violet animate-spin" />
              ) : (
                <SkinViewer
                  dataUrl={currentDataUrl}
                  model={currentModel}
                  rotating={rotating}
                  angle={angle}
                  onDrag={(dx) => { setRotating(false); setAngle((a) => a + dx * 0.6) }}
                />
              )}
            </div>

            {/* Base pedestal */}
            <div className="mx-auto mb-4 w-32 h-2 rounded-full bg-black/60 blur-sm" />
          </div>

          {/* Selector de modelo */}
          <div className="px-4 pb-4 flex items-center justify-center gap-2">
            {(['classic', 'slim'] as const).map((m) => {
              const active = (previewDraft ? previewDraft.model : modelChoice) === m
              return (
                <button
                  key={m}
                  onClick={() => {
                    setModelChoice(m)
                    if (previewDraft) setPreviewDraft({ ...previewDraft, model: m })
                  }}
                  className={[
                    'px-4 py-2 rounded-lg text-xs font-bold tracking-wider uppercase transition-all',
                    active
                      ? 'bg-skyy-gradient text-white shadow-glow'
                      : 'bg-white/5 text-skyy-muted hover:bg-white/10',
                  ].join(' ')}
                >
                  {m === 'classic' ? 'Clásico (4px)' : 'Slim (3px)'}
                </button>
              )
            })}
          </div>
        </div>

        {/* Panel derecho */}
        <div className="flex flex-col gap-4">
          {/* Zona de subida */}
          <div
            className={[
              'rounded-2xl border-2 border-dashed p-6 transition-all',
              previewDraft
                ? 'border-skyy-violet/40 bg-skyy-violet/5'
                : 'border-white/10 hover:border-skyy-violet/40 hover:bg-white/[0.02]',
            ].join(' ')}
            onDragOver={(e) => { e.preventDefault() }}
            onDrop={(e) => {
              e.preventDefault()
              const file = e.dataTransfer.files[0]
              if (file) void handleFile(file)
            }}
          >
            {previewDraft ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={previewDraft.dataUrl}
                    alt=""
                    className="w-14 h-14 rounded-lg bg-black/40"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-skyy-text truncate">
                      {pendingBuffer.current?.name}
                    </div>
                    <div className="text-xs text-skyy-muted">
                      Nueva skin · Modelo {previewDraft.model === 'slim' ? 'Slim' : 'Clásico'}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={cancelUpload}
                    className="px-3 py-2 rounded-lg text-xs text-skyy-muted hover:text-white hover:bg-white/5 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    disabled={uploading}
                    onClick={() => void confirmUpload()}
                    className="px-4 py-2 rounded-lg bg-skyy-gradient text-white text-xs font-bold flex items-center gap-2 shadow-glow disabled:opacity-60"
                  >
                    {uploading ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                    Guardar y activar
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center">
                <div className="w-12 h-12 mx-auto rounded-xl bg-skyy-violet/10 border border-skyy-violet/20 flex items-center justify-center mb-3">
                  <Upload size={20} className="text-skyy-violet" />
                </div>
                <h3 className="text-sm font-bold text-skyy-text">Sube tu skin</h3>
                <p className="text-xs text-skyy-muted mt-1">
                  Arrastra un PNG aquí o haz click para elegir uno
                </p>
                <p className="text-[10px] text-skyy-muted mt-2 tracking-wide">
                  Formato: PNG · 64×64 o 64×32 · Máx 200 KB
                </p>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="mt-4 px-5 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-skyy-text text-xs font-bold tracking-wider transition-colors inline-flex items-center gap-2"
                >
                  <Upload size={13} />
                  Elegir archivo
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void handleFile(file)
                    e.target.value = ''
                  }}
                />
              </div>
            )}
          </div>

          {/* Galería */}
          <div className="rounded-2xl border border-white/5 bg-white/[0.015] p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles size={14} className="text-skyy-violet" />
                <h3 className="text-sm font-bold text-skyy-text tracking-wider uppercase">
                  Mis skins
                </h3>
              </div>
              <span className="text-xs text-skyy-muted">{state.skins.length}</span>
            </div>

            {state.skins.length === 0 ? (
              <div className="text-center py-8 text-xs text-skyy-muted">
                No tenés skins guardadas todavía
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {state.skins.map((skin) => (
                  <SkinCard
                    key={skin.id}
                    skin={skin}
                    isActive={state.active === skin.id}
                    isSelected={selectedId === skin.id && !previewDraft}
                    onSelect={() => { setSelectedId(skin.id); setPreviewDraft(null) }}
                    onActivate={() => void handleActivate(skin.id)}
                    onDelete={() => void handleDelete(skin.id)}
                  />
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}

function SkinCard({
  skin,
  isActive,
  isSelected,
  onSelect,
  onActivate,
  onDelete,
}: {
  skin: SavedSkin
  isActive: boolean
  isSelected: boolean
  onSelect: () => void
  onActivate: () => void
  onDelete: () => void
}) {
  return (
    <div
      className={[
        'group relative rounded-xl overflow-hidden border transition-all cursor-pointer',
        isActive
          ? 'border-emerald-400/50 shadow-[0_0_18px_-6px_rgba(16,185,129,0.6)]'
          : isSelected
          ? 'border-skyy-violet/60 shadow-glow'
          : 'border-white/5 hover:border-white/20',
      ].join(' ')}
      onClick={onSelect}
    >
      {/* Preview: cabeza aislada */}
      <div className="aspect-square bg-gradient-to-b from-[#0c0620] to-[#04000f] flex items-center justify-center relative">
        <SkinHeadThumb dataUrl={skin.dataUrl} />
        {isActive && (
          <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-emerald-500/90 text-white text-[9px] font-black tracking-wider">
            ACTIVA
          </div>
        )}
      </div>

      <div className="p-2.5 bg-black/40">
        <div className="text-xs font-bold text-skyy-text truncate">{skin.name}</div>
        <div className="text-[10px] text-skyy-muted uppercase tracking-wider">
          {skin.model === 'slim' ? 'Slim' : 'Clásico'}
        </div>
      </div>

      {/* Acciones on hover */}
      <div className="absolute inset-x-0 bottom-0 p-2 bg-black/80 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
        {!isActive && (
          <button
            onClick={(e) => { e.stopPropagation(); onActivate() }}
            className="flex-1 px-2 py-1.5 rounded-md bg-skyy-gradient text-white text-[10px] font-bold flex items-center justify-center gap-1"
          >
            <Check size={10} /> Activar
          </button>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); onDelete() }}
          className="px-2 py-1.5 rounded-md bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 transition-colors"
          title="Eliminar"
        >
          <Trash2 size={11} />
        </button>
      </div>
    </div>
  )
}

function SkinHeadThumb({ dataUrl }: { dataUrl: string }) {
  // Renderiza sólo la cara frontal de la cabeza (8x8 desde x=8,y=8) escalada
  return (
    <div
      style={{
        width: '64px',
        height: '64px',
        backgroundImage: `url(${dataUrl})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: `${64 * 8}px ${64 * 8}px`,
        backgroundPosition: `-${8 * 8}px -${8 * 8}px`,
        imageRendering: 'pixelated',
      }}
    />
  )
}
