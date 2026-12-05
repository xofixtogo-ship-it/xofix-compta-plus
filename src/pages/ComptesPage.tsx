import { useState } from 'react'
import { motion } from 'framer-motion'
import { Users, Shield, ToggleLeft, ToggleRight, CheckCircle2, XCircle } from 'lucide-react'
import { MOCK_CAISSIERS } from '../lib/mockData'
import { cn } from '../lib/utils'

export default function ComptesPage() {
  const [caissiers, setCaissiers] = useState(MOCK_CAISSIERS)

  const toggleStockPermission = (id: string) => {
    setCaissiers(prev =>
      prev.map(c =>
        c.id === id ? { ...c, canStockEntry: !c.canStockEntry } : c
      )
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Users className="w-5 h-5 text-cyan-400" />
          Comptes & Permissions
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Gérez les caissiers et autorisez individuellement les entrées de stock
        </p>
      </div>

      <div className="glass-card border-cyan-500/20">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div className="text-sm text-slate-300 leading-relaxed">
            <p className="font-medium text-cyan-300 mb-1">Règle de sécurité (v1.4)</p>
            <p>
              Les caissiers ne peuvent effectuer d’entrées de stock que si vous activez explicitement
              la permission sur leur profil. Vous pouvez l’activer ou la désactiver à tout moment
              (y compris de façon temporaire). Les Responsables et l’Administrateur conservent
              toujours ce droit.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {caissiers.map((c, i) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="glass-card flex flex-col sm:flex-row sm:items-center gap-4"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 to-gold-500/20 flex items-center justify-center text-sm font-bold text-cyan-300 shrink-0">
                {c.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className="min-w-0">
                <p className="font-medium truncate">{c.name}</p>
                <p className="text-xs text-slate-500 truncate">{c.boutique} · {c.phone}</p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <div className="flex items-center gap-2 text-xs">
                {c.canStockEntry ? (
                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Entrée stock autorisée
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <XCircle className="w-3.5 h-3.5" />
                    Entrée stock bloquée
                  </span>
                )}
              </div>

              <button
                onClick={() => toggleStockPermission(c.id)}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all',
                  c.canStockEntry
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25'
                    : 'bg-white/5 text-slate-400 border border-white/10 hover:bg-white/10 hover:text-slate-200'
                )}
              >
                {c.canStockEntry ? (
                  <>
                    <ToggleRight className="w-5 h-5" />
                    Actif
                  </>
                ) : (
                  <>
                    <ToggleLeft className="w-5 h-5" />
                    Inactif
                  </>
                )}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <p className="text-xs text-slate-600 text-center">
        Chaque activation / désactivation est enregistrée dans le journal d’audit.
      </p>
    </div>
  )
}
