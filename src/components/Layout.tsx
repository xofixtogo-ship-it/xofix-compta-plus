import { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { 
  LayoutDashboard, ShoppingCart, Package, BarChart3, 
  Users, Settings, LogOut, Bell, Store
} from 'lucide-react'
import type { User, Role } from '../lib/types'
import { cn } from '../lib/utils'

interface Props {
  user: User
  children: ReactNode
  activeTab: string
  onTabChange: (tab: string) => void
  onLogout: () => void
}

const NAV_BY_ROLE: Record<Role, { id: string; label: string; icon: typeof ShoppingCart }[]> = {
  caissier: [
    { id: 'caisse', label: 'Caisse', icon: ShoppingCart },
    { id: 'stock', label: 'Entrée stock', icon: Package },
    { id: 'profil', label: 'Mon profil', icon: Users },
  ],
  responsable: [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'produits', label: 'Produits', icon: Package },
    { id: 'stock', label: 'Entrée stock', icon: Package },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'alertes', label: 'Alertes', icon: Bell },
  ],
  admin: [
    { id: 'dashboard', label: 'Vue globale', icon: LayoutDashboard },
    { id: 'produits', label: 'Produits', icon: Package },
    { id: 'stock', label: 'Entrée stock', icon: Package },
    { id: 'boutiques', label: 'Boutiques', icon: Store },
    { id: 'comptes', label: 'Comptes', icon: Users },
    { id: 'compta', label: 'Comptabilité', icon: BarChart3 },
    { id: 'audit', label: 'Journal d’audit', icon: Settings },
  ]
}

export default function Layout({ user, children, activeTab, onTabChange, onLogout }: Props) {
  const nav = NAV_BY_ROLE[user.role]

  return (
    <div className="min-h-dvh flex flex-col md:flex-row">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex flex-col w-64 glass border-r border-white/5 p-4">
        <div className="flex items-center gap-3 px-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center shadow-glow-cyan">
            <img src="/xofix-logo.svg" alt="Logo XOFIX" className="h-full w-full rounded-xl" />
          </div>
          <div>
            <p className="font-semibold text-sm leading-tight">XOFIX Compta +</p>
            <p className="text-[11px] text-slate-500 capitalize">{user.role}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {nav.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                  active
                    ? 'bg-cyan-400/15 text-cyan-300 shadow-inner-glow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                )}
              >
                <Icon className="w-4.5 h-4.5" />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="pt-4 border-t border-white/10">
          <div className="px-3 mb-3">
            <p className="text-sm font-medium truncate">{user.name}</p>
            {user.boutiqueName && (
              <p className="text-xs text-slate-500 truncate">{user.boutiqueName}</p>
            )}
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
          >
            <LogOut className="w-4.5 h-4.5" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-h-dvh">
        {/* Mobile header */}
        <header className="md:hidden glass border-b border-white/5 px-4 py-3 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center">
              <img src="/xofix-logo.svg" alt="Logo XOFIX" className="h-full w-full rounded-lg" />
            </div>
            <span className="font-semibold text-sm">XOFIX</span>
          </div>
          <button onClick={onLogout} className="p-2 text-slate-400">
            <LogOut className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 p-4 md:p-6 overflow-y-auto">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {children}
          </motion.div>
        </div>

        {/* Mobile bottom nav */}
        <nav className="md:hidden glass border-t border-white/5 px-2 py-2 flex justify-around sticky bottom-0 z-20">
          {nav.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={cn(
                  'flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] transition',
                  active ? 'text-cyan-400' : 'text-slate-500'
                )}
              >
                <Icon className="w-5 h-5" />
                {item.label.split(' ')[0]}
              </button>
            )
          })}
        </nav>
      </main>
    </div>
  )
}
