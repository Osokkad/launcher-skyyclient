import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, Shield, KeyRound, RefreshCw, LogOut, ExternalLink, CheckCircle2, Sparkles } from 'lucide-react'
import { useSkyyStore } from '@/store'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { toast } from '@/store/toast'

export default function Account() {
  const navigate = useNavigate()
  const account = useSkyyStore((s) => s.account)
  const setAccount = useSkyyStore((s) => s.setAccount)
  const logout = useSkyyStore((s) => s.logout)
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    setLoading(true)
    try {
      const result = await window.skyy.microsoftLogin()
      if (result) {
        setAccount(result)
        toast.success('Iniciaste sesión', `Bienvenido, ${result.username}`)
      }
    } catch (error) {
      toast.error('Error de sesión', error instanceof Error ? error.message : 'No se pudo iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    toast.info('Sesión cerrada')
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-display text-skyy-text tracking-wide">
          CUENTA
        </h1>
        <p className="text-sm text-skyy-muted mt-1">Gestiona tu sesión de Microsoft</p>
      </div>

      {account ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile card */}
          <GlassPanel className="p-6 flex flex-col items-center text-center lg:col-span-1">
            <div className="w-24 h-24 rounded-full overflow-hidden bg-skyy-gradient flex items-center justify-center text-3xl font-bold text-white shadow-glow mb-4">
              {account.avatar ? (
                <img src={account.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                account.username.slice(0, 1).toUpperCase()
              )}
            </div>
            <h2 className="text-xl font-bold text-skyy-text font-display">{account.username}</h2>
            <div className="flex items-center gap-2 mt-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <Badge variant="success">Sesión activa</Badge>
            </div>
            <p className="text-xs text-skyy-muted mt-3 font-mono break-all">
              UUID: {account.uuid}
            </p>
            <div className="flex gap-2 mt-5">
              <Button size="sm" variant="danger" icon={<LogOut size={14} />} onClick={() => void handleLogout()}>
                Cerrar sesión
              </Button>
            </div>
          </GlassPanel>

          {/* Details */}
          <GlassPanel className="p-6 lg:col-span-2">
            <h3 className="text-sm font-semibold text-skyy-text mb-4">Detalles de la cuenta</h3>
            <div className="space-y-3">
              <DetailRow icon={<User size={16} />} label="Nombre de jugador" value={account.username} />
              <DetailRow icon={<KeyRound size={16} />} label="UUID" value={account.uuid} mono />
              <DetailRow
                icon={<Shield size={16} />}
                label="Autenticación"
                value="Microsoft (OAuth seguro)"
              />
              <DetailRow
                icon={<CheckCircle2 size={16} />}
                label="Estado"
                value="Autenticado"
                accent="text-emerald-300"
              />
              {account.expiresAt && (
                <DetailRow
                  icon={<RefreshCw size={16} />}
                  label="Expira el"
                  value={new Date(account.expiresAt).toLocaleString()}
                />
              )}
            </div>

            <div className="mt-6 rounded-xl bg-skyy-gradient/10 border border-skyy-violet/20 p-4 flex items-start gap-3">
              <Sparkles size={18} className="text-skyy-violet shrink-0 mt-0.5" />
              <p className="text-xs text-skyy-muted leading-relaxed">
                SKYY CLIENT nunca almacena ni solicita tu contraseña de Microsoft.
                La autenticación se realiza mediante OAuth seguro, y solo se guardan
                los tokens de sesión de forma local y cifrada.
              </p>
            </div>
          </GlassPanel>
        </div>
      ) : (
        <GlassPanel className="p-12 text-center">
          <div className="w-20 h-20 mx-auto rounded-full bg-skyy-gradient/20 border border-skyy-violet/30 flex items-center justify-center mb-5">
            <User size={36} className="text-skyy-violet" />
          </div>
          <h2 className="text-2xl font-bold text-skyy-text font-display">INICIAR SESIÓN</h2>
          <p className="text-sm text-skyy-muted mt-3 max-w-md mx-auto leading-relaxed">
            Conéctate con tu cuenta de Microsoft para jugar Minecraft Java Edition.
            Tu contraseña nunca se comparte con SKYY CLIENT.
          </p>
          <Button
            className="mt-8"
            size="lg"
            loading={loading}
            icon={<ExternalLink size={18} />}
            onClick={() => void handleLogin()}
          >
            CONTINUAR CON MICROSOFT
          </Button>

          <div className="mt-8 flex items-center justify-center gap-2 text-[11px] text-skyy-muted">
            <Shield size={14} className="text-emerald-400" />
            Autenticación OAuth segura · Sin contraseñas
          </div>
        </GlassPanel>
      )}
    </div>
  )
}

function DetailRow({
  icon,
  label,
  value,
  mono,
  accent,
}: {
  icon: React.ReactNode
  label: string
  value: string
  mono?: boolean
  accent?: string
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03]">
      <div className="text-skyy-violet shrink-0">{icon}</div>
      <div className="text-xs text-skyy-muted w-44 shrink-0">{label}</div>
      <div className={`text-sm font-medium text-skyy-text ${mono ? 'font-mono text-xs break-all' : ''} ${accent ?? ''}`}>
        {value}
      </div>
    </div>
  )
}
