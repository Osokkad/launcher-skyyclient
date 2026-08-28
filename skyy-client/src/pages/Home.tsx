import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Play as PlayIcon,
  ChevronDown,
  ExternalLink,
  Newspaper,
  ArrowRight,
} from 'lucide-react'
import { useSkyyStore } from '@/store'
import { toast } from '@/store/toast'

export default function Home() {
  const navigate = useNavigate()
  const account = useSkyyStore((s) => s.account)
  const versions = useSkyyStore((s) => s.versions)
  const installedVersions = useSkyyStore((s) => s.installedVersions)
  const profiles = useSkyyStore((s) => s.profiles)
  const news = useSkyyStore((s) => s.news)

  const [selectedVersion, setSelectedVersion] = useState(() => {
    const installed = installedVersions.filter((v) => v.installed)
    return installed[0]?.id ?? versions[0]?.id ?? ''
  })
  const [selectedProfile, setSelectedProfile] = useState(() => profiles[0]?.id ?? '')

  const installedIds = useMemo(
    () => installedVersions.filter((v) => v.installed).map((v) => v.id),
    [installedVersions]
  )

  const availableVersions = useMemo(() => {
    return versions.filter(
      (v) => installedIds.includes(v.id) || v.type === 'release' || v.type === 'snapshot'
    ).slice(0, 20)
  }, [versions, installedIds])

  const isInstalled = installedIds.includes(selectedVersion)

  const handlePlay = () => {
    if (!account) {
      toast.info('Inicia sesion', 'Necesitas una cuenta Microsoft.')
      navigate('/settings')
      return
    }
    if (!selectedVersion) {
      toast.warning('Sin version', 'Selecciona una version primero.')
      navigate('/versions')
      return
    }
    if (selectedProfile) {
      window.skyy.launchGame(selectedProfile).then((res) => {
        if (res.success) toast.success('Lanzando Minecraft')
        else toast.error('Error', res.error)
      })
    } else {
      navigate('/installations')
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Banner */}
      <div className="relative w-full h-64 sm:h-72 md:h-80 shrink-0 overflow-hidden bg-[#0a0a0a]">
        {/* Gradient background simulating Minecraft landscape */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, #1a0030 0%, #0d001a 30%, #0a1628 50%, #1a3a1a 70%, #0a2a0a 100%)',
          }}
        />
        {/* Sun/glow effect */}
        <div
          className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full opacity-40"
          style={{
            background:
              'radial-gradient(circle, rgba(240,0,240,0.3) 0%, rgba(128,0,240,0.1) 40%, transparent 70%)',
          }}
        />
        {/* Grid overlay for pixel feel */}
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        {/* Title overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
          <h1 className="font-minecraft text-4xl sm:text-5xl md:text-6xl text-skyy-text tracking-wider text-center drop-shadow-[0_0_30px_rgba(128,0,240,0.4)]">
            MINECRAFT
          </h1>
        </div>
        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[#080808] to-transparent" />
      </div>

      {/* Controls bar */}
      <div className="flex items-center gap-4 px-6 py-4 -mt-6 relative z-10">
        {/* Version select */}
        <div className="flex-1 max-w-[220px]">
          <label className="block text-[11px] font-semibold text-skyy-muted uppercase tracking-wider mb-1.5">
            Version
          </label>
          <div className="relative">
            <select
              value={selectedVersion}
              onChange={(e) => setSelectedVersion(e.target.value)}
              className="w-full bg-skyy-surface border border-skyy-border rounded-lg px-3 py-2.5 text-sm text-skyy-text focus:outline-none focus:border-skyy-violet/50 transition-colors"
            >
              {availableVersions.length === 0 ? (
                <option value="">Cargando...</option>
              ) : (
                availableVersions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id}
                    {installedIds.includes(v.id) ? ' (instalado)' : ''}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Profile select */}
        <div className="flex-1 max-w-[220px]">
          <label className="block text-[11px] font-semibold text-skyy-muted uppercase tracking-wider mb-1.5">
            Perfil
          </label>
          <select
            value={selectedProfile}
            onChange={(e) => setSelectedProfile(e.target.value)}
            className="w-full bg-skyy-surface border border-skyy-border rounded-lg px-3 py-2.5 text-sm text-skyy-text focus:outline-none focus:border-skyy-violet/50 transition-colors"
          >
            {profiles.length === 0 ? (
              <option value="">Sin perfiles</option>
            ) : (
              profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))
            )}
          </select>
        </div>

        {/* Play button */}
        <button
          onClick={handlePlay}
          className="flex-shrink-0 px-10 py-3 mt-4 rounded-lg bg-skyy-gradient bg-[length:200%_200%] hover:bg-[position:100%_50%] text-white font-bold text-base tracking-wide transition-all duration-300 hover:-translate-y-0.5 hover:shadow-glow active:translate-y-0"
        >
          <div className="flex items-center gap-2">
            <PlayIcon size={18} fill="currentColor" />
            JUGAR
          </div>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* News */}
          <div className="lg:col-span-2">
            <h2 className="font-minecraft text-sm text-skyy-text mb-3 tracking-wide">
              Noticias
            </h2>
            <div className="space-y-3">
              {news.length === 0 ? (
                <div className="rounded-xl bg-skyy-surface border border-skyy-border p-8 text-center text-skyy-muted text-sm">
                  No hay noticias disponibles.
                </div>
              ) : (
                news.slice(0, 3).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => navigate('/news')}
                    className="w-full rounded-xl bg-skyy-surface border border-skyy-border p-4 text-left hover:border-skyy-violet/30 transition-colors group"
                  >
                    <div className="flex gap-4">
                      <div className="w-24 h-16 rounded-lg bg-skyy-violet/10 border border-skyy-violet/20 flex items-center justify-center shrink-0 overflow-hidden">
                        {n.image ? (
                          <img src={n.image} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <Newspaper size={20} className="text-skyy-violet/40" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-semibold text-skyy-violet uppercase tracking-wider">
                            {n.category}
                          </span>
                          <span className="text-[10px] text-skyy-muted">{n.date}</span>
                        </div>
                        <h3 className="text-sm font-semibold text-skyy-text truncate group-hover:text-skyy-violet transition-colors">
                          {n.title}
                        </h3>
                        <p className="text-xs text-skyy-muted mt-1 line-clamp-2">{n.description}</p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h2 className="font-minecraft text-sm text-skyy-text mb-3 tracking-wide">
              Enlaces rapidos
            </h2>
            <div className="rounded-xl bg-skyy-surface border border-skyy-border divide-y divide-skyy-border">
              <QuickLink
                href="https://www.minecraft.net"
                label="Sitio oficial"
              />
              <QuickLink
                href="https://www.minecraft.net/es-es/forum"
                label="Foro"
              />
              <QuickLink
                href="https://aka.ms/minecraftmarketplace"
                label="Tienda"
              />
              <QuickLink
                href="https://discord.gg/skyyclient"
                label="Discord"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between px-4 py-3 text-sm text-skyy-violet hover:bg-white/[0.03] transition-colors"
    >
      <span>{label}</span>
      <ExternalLink size={14} className="text-skyy-muted" />
    </a>
  )
}
