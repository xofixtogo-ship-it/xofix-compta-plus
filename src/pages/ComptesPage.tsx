import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, Shield, ToggleLeft, ToggleRight, Users, XCircle } from 'lucide-react'
import { getStaff, setStockPermission } from '../lib/backend'
import type { StaffAccount } from '../lib/backend'
import type { User } from '../lib/types'
import { cn } from '../lib/utils'

interface Props {
  user: User
}

export default function ComptesPage({ user }: Props) {
  const [accounts, setAccounts] = useState<StaffAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      setAccounts((await getStaff()).filter((account) => account.role === 'caissier'))
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger les comptes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const togglePermission = async (account: StaffAccount) => {
    setUpdating(account.id)
    setError('')
    setNotice('')
    try {
      await setStockPermission(account.id, !account.canStockEntry)
      setAccounts((current) => current.map((item) =>
        item.id === account.id ? { ...item, canStockEntry: !account.canStockEntry } : item,
      ))
      setNotice(`Permission mise à jour pour ${account.name}.`)
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Modification de la permission impossible.')
    } finally {
      setUpdating(null)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <header>
        <h1 className="text-xl font-bold flex items-center gap-2"><Users className="w-5 h-5 text-cyan-400" /> Comptes & permissions</h1>
        <p className="text-sm text-slate-400 mt-1">Gestion réelle des permissions d’entrée de stock pour les caissiers.</p>
      </header>

      <div className="glass-card border-cyan-500/20">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div className="text-sm text-slate-300 leading-relaxed">
            <p className="font-medium text-cyan-300 mb-1">Accès contrôlé côté serveur</p>
            <p>Seul un administrateur peut changer cette permission. Toute tentative est vérifiée dans la base et inscrite au journal d’audit.</p>
          </div>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">{notice}</p>}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Caissiers</h2>
          <button onClick={() => void load()} className="btn-ghost p-2" aria-label="Actualiser les comptes"><RefreshCw className="w-4 h-4" /></button>
        </div>
        {loading && <p className="text-sm text-slate-400">Chargement…</p>}
        {!loading && accounts.length === 0 && (
          <div className="glass-card text-sm text-slate-400">
            Aucun compte caissier. Les comptes d’accès se créent dans Supabase Auth, puis leur profil doit être ajouté à la table profiles.
          </div>
        )}
        {accounts.map((account) => (
          <article key={account.id} className="glass-card flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 to-gold-500/20 flex items-center justify-center text-sm font-bold text-cyan-300 shrink-0">
                {account.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}
              </div>
              <div className="min-w-0">
                <p className="font-medium truncate">{account.name}</p>
                <p className="text-xs text-slate-500 truncate">{account.email} · {account.boutiqueName ?? 'Sans boutique'}</p>
                {!account.active && <p className="text-xs text-rose-400">Compte désactivé</p>}
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <span className={cn('flex items-center gap-1.5 text-xs', account.canStockEntry ? 'text-emerald-400' : 'text-slate-500')}>
                {account.canStockEntry ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                {account.canStockEntry ? 'Entrée stock autorisée' : 'Entrée stock bloquée'}
              </span>
              <button
                onClick={() => void togglePermission(account)}
                disabled={updating === account.id || !account.active}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all disabled:opacity-50',
                  account.canStockEntry
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25'
                    : 'bg-white/5 text-slate-400 border border-white/10 hover:bg-white/10 hover:text-slate-200',
                )}
              >
                {account.canStockEntry ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                {updating === account.id ? 'Mise à jour…' : account.canStockEntry ? 'Actif' : 'Inactif'}
              </button>
            </div>
          </article>
        ))}
      </section>
      <p className="text-xs text-slate-600 text-center">Connecté en tant que {user.name}. Chaque changement de permission est audité.</p>
    </div>
  )
}
