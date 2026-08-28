import React, { useState } from 'react'
import { RefreshCw, FolderOpen, Coffee, Gamepad2, Database } from 'lucide-react'
import { useSkyyStore } from '@/store'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { RamSlider } from '@/components/minecraft/ProfileForm'
import { toast } from '@/store/toast'
import type { LauncherSettings } from '@/types'

export default function Settings() {
  const settings = useSkyyStore((s) => s.settings)
  const setSettings = useSkyyStore((s) => s.setSettings)
  const java = useSkyyStore((s) => s.java)
  const setJava = useSkyyStore((s) => s.setJava)

  const [memory, setMemory] = useState(settings?.memory ?? 4)
  const [resW, setResW] = useState(settings?.resolution.width ?? 1366)
  const [resH, setResH] = useState(settings?.resolution.height ?? 768)
  const [theme, setTheme] = useState(settings?.theme ?? 'sky')
  const [autoLogin, setAutoLogin] = useState(settings?.autoLogin ?? true)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    const patch: Partial<LauncherSettings> = {
      memory,
      resolution: { width: resW, height: resH },
      theme,
      autoLogin,
    }
    const updated = await window.skyy.setSettings(patch)
    setSettings(updated)
    setSaving(false)
    toast.success('Ajustes guardados')
  }

  const handleDetectJava = async () => {
    const result = await window.skyy.detectJava()
    setJava(result)
    if (result) toast.success('Java detectado', `Java ${result.version}`)
    else toast.warning('Java no encontrado', 'No se pudo detectar Java en tu sistema')
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-display text-skyy-text tracking-wide">
          AJUSTES
        </h1>
        <p className="text-sm text-skyy-muted mt-1">Configuración de SKYY CLIENT</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Java */}
        <GlassPanel className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Coffee size={18} className="text-skyy-violet" />
            <h3 className="text-sm font-semibold text-skyy-text">Java Manager</h3>
          </div>

          <div className="rounded-xl bg-white/[0.03] p-4 mb-4">
            {java ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-skyy-muted">Installación detectada</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <div className="text-lg font-bold text-skyy-text mt-1">Java {java.version}</div>
                <div className="text-xs text-skyy-muted break-all mt-1 font-mono">{java.path}</div>
              </>
            ) : (
              <div className="text-center py-6 text-skyy-muted text-sm">
                No se ha detectado Java
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              icon={<RefreshCw size={14} />}
              onClick={() => void handleDetectJava()}
            >
              Detectar de nuevo
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<FolderOpen size={14} />}
              onClick={async () => {
                const chosen = await window.skyy.detectJava()
                setJava(chosen)
              }}
            >
              Ruta personalizada
            </Button>
          </div>
        </GlassPanel>

        {/* Memory */}
        <GlassPanel className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Database size={18} className="text-skyy-magenta" />
            <h3 className="text-sm font-semibold text-skyy-text">Memoria RAM</h3>
          </div>
          <RamSlider value={memory} onChange={setMemory} />
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <MiniGauge label="Min" value="2 GB" />
            <MiniGauge label="Recomendado" value="8 GB" highlight />
            <MiniGauge label="Max seguro" value="16 GB" />
          </div>
        </GlassPanel>

        {/* Resolution */}
        <GlassPanel className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Gamepad2 size={18} className="text-skyy-violet" />
            <h3 className="text-sm font-semibold text-skyy-text">Resolución del juego</h3>
          </div>
          <select
            value={`${resW}x${resH}`}
            onChange={(e) => {
              const [w, h] = e.target.value.split('x').map(Number)
              setResW(w)
              setResH(h)
            }}
            className="w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-skyy-text focus:outline-none focus:border-skyy-violet/50"
          >
            <option value="854x480">854 × 480</option>
            <option value="1280x720">1280 × 720</option>
            <option value="1366x768">1366 × 768</option>
            <option value="1600x900">1600 × 900</option>
            <option value="1920x1080">1920 × 1080</option>
          </select>
        </GlassPanel>

        {/* Appearance & behavior */}
        <GlassPanel className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-3 h-3 rounded-full bg-skyy-gradient" />
            <h3 className="text-sm font-semibold text-skyy-text">Apariencia y comportamiento</h3>
          </div>
          <div className="space-y-4">
            <ToggleRow
              label="Inicio de sesión automático"
              checked={autoLogin}
              onChange={setAutoLogin}
            />
            <div>
              <label className="block text-xs font-semibold text-skyy-muted mb-1.5 uppercase tracking-wider">
                Tema
              </label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as LauncherSettings['theme'])}
                className="w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-skyy-text focus:outline-none focus:border-skyy-violet/50"
              >
                <option value="sky">SKYY Sky</option>
                <option value="dark">Oscuro</option>
              </select>
            </div>
          </div>
        </GlassPanel>
      </div>

      <div className="flex justify-end">
        <Button loading={saving} onClick={() => void handleSave()}>
          Guardar cambios
        </Button>
      </div>
    </div>
  )
}

function MiniGauge({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-lg p-2 ${highlight ? 'bg-skyy-gradient/20 border border-skyy-violet/30' : 'bg-white/[0.02]'}`}>
      <div className={`text-[9px] uppercase tracking-wider ${highlight ? 'text-skyy-violet' : 'text-skyy-muted'}`}>
        {label}
      </div>
      <div className="text-sm font-bold text-skyy-text">{value}</div>
    </div>
  )
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-skyy-text">{label}</span>
      <button
        onClick={() => onChange(!checked)}
        className={[
          'w-10 h-5 rounded-full relative transition-colors',
          checked ? 'bg-skyy-violet' : 'bg-white/10',
        ].join(' ')}
      >
        <span
          className={[
            'absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all',
            checked ? 'left-5.5' : 'left-0.5',
          ].join(' ')}
          style={{ left: checked ? '22px' : '2px' }}
        />
      </button>
    </div>
  )
}
