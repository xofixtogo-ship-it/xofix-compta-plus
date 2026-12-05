import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, Package, AlertTriangle, ShoppingBag } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { getDashboardData } from '../lib/backend'
import type { DashboardData } from '../lib/backend'
import type { User } from '../lib/types'

interface Props {
  user: User
}

const money = (value: number) => `${value.toLocaleString('fr-FR')} F CFA`

export default function DashboardPage({ user }: Props) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      setData(await getDashboardData(user.boutiqueId))
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger le tableau de bord.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [user.boutiqueId])

  if (loading) return <p className="text-sm text-slate-400">Chargement des données réelles…</p>
  if (error) return <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>
  if (!data) return null

  const lowStock = data.products.filter((product) => product.stock > 0 && product.stock <= 5)
  const outOfStock = data.products.filter((product) => product.stock === 0)
  const stats = [
    { label: 'Ventes du jour', value: money(data.salesTotal), icon: TrendingUp },
    { label: 'Tickets aujourd’hui', value: String(data.ticketCount), icon: ShoppingBag },
    { label: 'Stock critique', value: String(lowStock.length + outOfStock.length), icon: AlertTriangle },
    { label: 'Produits actifs', value: String(data.products.length), icon: Package },
  ]

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-xl font-bold">{user.role === 'admin' ? 'Vue globale' : 'Tableau de bord'}</h1>
        <p className="text-sm text-slate-400">{user.role === 'admin' ? 'Toutes les boutiques' : user.boutiqueName}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat, index) => {
          const Icon = stat.icon
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="glass-card"
            >
              <div className="p-2 rounded-xl bg-cyan-400/10 w-fit mb-3"><Icon className="w-4 h-4 text-cyan-400" /></div>
              <p className="text-xl sm:text-2xl font-bold tracking-tight">{stat.value}</p>
              <p className="text-xs text-slate-500 mt-1">{stat.label}</p>
            </motion.div>
          )
        })}
      </div>

      <div className="grid lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 glass-card">
          <h2 className="font-semibold mb-4">Ventes enregistrées (7 jours)</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.sales}>
                <defs>
                  <linearGradient id="colorVentes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
                <Tooltip
                  contentStyle={{ background: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '13px' }}
                  formatter={(value: number) => [money(value), 'Ventes']}
                />
                <Area type="monotone" dataKey="total" stroke="#22D3EE" strokeWidth={2} fill="url(#colorVentes)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 glass-card">
          <h2 className="font-semibold mb-4">Produits les plus vendus</h2>
          {data.topProducts.length === 0 ? (
            <p className="text-sm text-slate-500">Aucune vente enregistrée sur la période.</p>
          ) : (
            <div className="space-y-3">
              {data.topProducts.map((product, index) => (
                <div key={product.name} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center text-xs font-bold text-slate-400">{index + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{product.name}</p>
                    <p className="text-xs text-slate-500">{product.qty} vendu(s)</p>
                  </div>
                  <p className="text-sm font-semibold text-cyan-400">{money(product.revenue)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {(lowStock.length > 0 || outOfStock.length > 0) && (
        <div className="glass-card border-amber-500/20">
          <h2 className="font-semibold mb-3 flex items-center gap-2 text-amber-400"><AlertTriangle className="w-4 h-4" /> Alertes stock</h2>
          <div className="grid sm:grid-cols-2 gap-2">
            {outOfStock.map((product) => (
              <div key={product.id} className="flex items-center justify-between p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <span className="text-sm">{product.name}</span><span className="text-xs font-medium text-rose-400">Rupture</span>
              </div>
            ))}
            {lowStock.map((product) => (
              <div key={product.id} className="flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <span className="text-sm">{product.name}</span><span className="text-xs font-medium text-amber-400">Stock : {product.stock}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <section className="glass-card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Dernières ventes</h2>
          <button onClick={() => void load()} className="text-xs text-cyan-300 hover:text-cyan-200">Actualiser</button>
        </div>
        {data.recentSales.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune vente pour le moment.</p>
        ) : (
          <div className="space-y-2">
            {data.recentSales.map((sale) => (
              <div key={sale.id} className="flex items-center justify-between border-t border-white/5 py-2 text-sm">
                <span className="text-slate-400">Reçu n° {sale.receiptNumber} · {new Date(sale.createdAt).toLocaleString('fr-FR')}</span>
                <span className="font-medium text-cyan-300">{money(sale.total)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
      <p className="text-right text-[11px] text-slate-600">Données issues du serveur</p>
    </div>
  )
}
