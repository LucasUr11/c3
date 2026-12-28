import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AppSidebar } from './Sidebar'
import { SpaceDrawer } from './SpaceDrawer'
import { Topbar } from './Topbar'

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [spaceOpen, setSpaceOpen] = useState(false)

  return (
    <div className="min-h-dvh bg-canvas">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(139,92,246,0.10),transparent_70%)]" />
      <AppSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onOpenSpace={() => setSpaceOpen(true)} />
      <div className="relative lg:pl-[272px]">
        <Topbar
          onOpenMenu={() => setSidebarOpen(true)}
          onOpenSpace={() => setSpaceOpen(true)}
        />
        <main className="mx-auto w-full max-w-[1480px] px-4 pb-16 pt-6 sm:px-6 lg:px-9 lg:pt-8">
          <Outlet />
        </main>
      </div>
      <SpaceDrawer open={spaceOpen} onClose={() => setSpaceOpen(false)} />
    </div>
  )
}
