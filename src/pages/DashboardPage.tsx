import { motion } from 'framer-motion'
import { 
  TrendingUp, Package, AlertTriangle, ShoppingBag, 
  ArrowUpRight, ArrowDownRight
} from 'lucide-react'
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts'
import { MOCK_SALES_DATA, TOP_PRODUCTS, MOCK_PRODUCTS } from '../lib/mockData'
import type { User } from '../lib/mockData'

interface Props {
  user: User
}

export default function DashboardPage({ user }: Props) {
  const lowStock = MOCK_PRODUCTS.filter(p => p.stock > 0 && p.stock <= 5)
  const outOfStock = MOCK_PRODUCTS.filter(p => p.stock === 0)

  const stats = [
    { label: 'Ventes du jour', value: '195 000 F', change: '+12%', up: true, icon: TrendingUp },
    { label: 'Tickets', value: '47', change: '+5%', up: true, icon: ShoppingBag },
    { label: 'Stock critique', value: String(lowStock.length + outOfStock.length), change: outOfStock.length > 0 ? 'Alerte' : 'OK', up: false, icon: AlertTriangle },
    { label: 'Produits actifs', value: String(MOCK_PRODUCTS.length), change: '', up: true, icon: Package },
  ]

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-xl font-bold">
          {user.role === 'admin' ? 'Vue globale' : 'Tableau de bord'}
        </h1>
        <p className="text-sm text-slate-400">
          {user.role === 'admin' ? 'Toutes les boutiques' : user.boutiqueName}
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s, i) => {
          const Icon = s.icon
          return (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="glass-card"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="p-2 rounded-xl bg-cyan-400/10">
                  <Icon className="w-4 h-4 text-cyan-400" />
                </div>
                {s.change && (
                  <span className={`text-xs flex items-center gap-0.5 ${s.up ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {s.up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {s.change}
                  </span>
                )}
              </div>
              <p className="text-2xl font-bold tracking-tight">{s.value}</p>
              <p className="text-xs text-slate-500 mt-1">{s.label}</p>
            </motion.div>
          )
        })}
      </div>

      <div className="grid lg:grid-cols-5 gap-5">
        {/* Chart */}
        <div className="lg:col-span-3 glass-card">
          <h2 className="font-semibold mb-4">Évolution des ventes (7 jours)</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MOCK_SALES_DATA}>
                <defs>
                  <linearGradient id="colorVentes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip
                  contentStyle={{
                    background: 'rgba(15, 23, 42, 0.95)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '13px'
                  }}
                  formatter={(value: number) => [`${value.toLocaleString()} F`, 'Ventes']}
                />
                <Area
                  type="monotone"
                  dataKey="ventes"
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fill="url(#colorVentes)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top products */}
        <div className="lg:col-span-2 glass-card">
          <h2 className="font-semibold mb-4">Top produits</h2>
          <div className="space-y-3">
            {TOP_PRODUCTS.map((p, i) => (
              <div key={p.name} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center text-xs font-bold text-slate-400">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <p className="text-xs text-slate-500">{p.qty} vendus</p>
                </div>
                <p className="text-sm font-semibold text-cyan-400">{(p.ca / 1000).toFixed(0)}k</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Alerts */}
      {(lowStock.length > 0 || outOfStock.length > 0) && (
        <div className="glass-card border-amber-500/20">
          <h2 className="font-semibold mb-3 flex items-center gap-2 text-amber-400">
            <AlertTriangle className="w-4 h-4" />
            Alertes stock
          </h2>
          <div className="grid sm:grid-cols-2 gap-2">
            {outOfStock.map(p => (
              <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <span className="text-sm">{p.name}</span>
                <span className="text-xs font-medium text-rose-400">Rupture</span>
              </div>
            ))}
            {lowStock.map(p => (
              <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <span className="text-sm">{p.name}</span>
                <span className="text-xs font-medium text-amber-400">Stock: {p.stock}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
