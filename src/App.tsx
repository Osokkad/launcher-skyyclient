import React, { useEffect } from 'react'
import {
  HashRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'
import { useSkyyStore } from '@/store'
import { TitleBar } from '@/components/launcher/TitleBar'
import { Sidebar } from '@/components/launcher/Sidebar'
import { ToastContainer } from '@/components/common/ToastContainer'
import { Spinner } from '@/components/ui/Spinner'

import Home from '@/pages/Home'
import Play from '@/pages/Play'
import Versions from '@/pages/Versions'
import Mods from '@/pages/Mods'
import Installations from '@/pages/Installations'
import News from '@/pages/News'
import Settings from '@/pages/Settings'
import Account from '@/pages/Account'
import Downloads from '@/pages/Downloads'
import Console from '@/pages/Console'
import Novedades from '@/pages/Novedades'
import Shop from '@/pages/Shop'

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-screen flex flex-col bg-[#000000] overflow-hidden relative">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto bg-[#080808]">
          {children}
        </main>
      </div>
      <div className="absolute bottom-1.5 right-3 text-xs font-bold text-skyy-violet tracking-[0.18em] pointer-events-none select-none">
        v1.0.1
      </div>
      <ToastContainer />
    </div>
  )
}

function BootScreen() {
  return (
    <div className="h-screen flex flex-col items-center justify-center bg-[#000]">
      <div className="relative z-10 flex flex-col items-center gap-3">
        <div className="w-14 h-14 rounded-xl bg-skyy-gradient shadow-glow flex items-center justify-center animate-pulse-glow">
          <div className="w-5 h-5 rounded bg-white/80" />
        </div>
        <div className="font-minecraft text-xl tracking-wider text-skyy-text">
          SKYY CLIENT
        </div>
        <p className="text-[10px] tracking-[0.4em] text-skyy-violet font-medium uppercase">
          Elevate Your Game
        </p>
        <Spinner className="mt-3" />
      </div>
    </div>
  )
}

export default function App() {
  const initialized = useSkyyStore((s) => s.initialized)
  const bootstrap = useSkyyStore((s) => s.bootstrap)

  useEffect(() => {
    if (!initialized) void bootstrap()
  }, [initialized, bootstrap])

  if (!initialized) {
    return <BootScreen />
  }

  return (
    <HashRouter>
      <Shell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/play" element={<Play />} />
          <Route path="/versions" element={<Versions />} />
          <Route path="/mods" element={<Mods />} />
          <Route path="/novedades" element={<Novedades />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/installations" element={<Installations />} />
          <Route path="/news" element={<News />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/account" element={<Account />} />
          <Route path="/downloads" element={<Downloads />} />
          <Route path="/console" element={<Console />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
    </HashRouter>
  )
}
