import { useState } from 'react'
import { motion } from 'framer-motion'
import { Lock } from 'lucide-react'
import Particles from '../components/Particles'
import { updatePassword } from '../lib/backend'
import { isSupabaseConfigured } from '../lib/supabase'

interface Props {
  onComplete: () => Promise<void>
}

export default function PasswordRecoveryPage({ onComplete }: Props) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    if (password.length < 12) {
      setError('Choisis un mot de passe d’au moins 12 caractères.')
      return
    }
    if (password !== confirmation) {
      setError('Les deux mots de passe ne correspondent pas.')
      return
    }

    setLoading(true)
    try {
      await updatePassword(password)
      await onComplete()
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'La mise à jour du mot de passe a échoué.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-dvh flex items-center justify-center overflow-hidden px-4">
      <Particles count={50} />
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl glass-strong mb-4 shadow-glow-cyan">
            <img src="/xofix-logo.svg" alt="Logo XOFIX" className="h-full w-full" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            <span className="text-gradient">Créer un mot de passe</span>
          </h1>
          <p className="mt-2 text-slate-400 text-sm">
            Utilise au moins 12 caractères et un mot de passe unique.
          </p>
        </div>

        <div className="glass-strong rounded-3xl p-8 shadow-glass relative overflow-hidden">
          <div className="absolute inset-0 shine opacity-30 pointer-events-none" />
          <form onSubmit={handleSubmit} className="relative space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 ml-1">
                Nouveau mot de passe
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input-glass pl-11"
                  autoComplete="new-password"
                  minLength={12}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 ml-1">
                Confirmer le mot de passe
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="password"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  className="input-glass pl-11"
                  autoComplete="new-password"
                  minLength={12}
                  required
                />
              </div>
            </div>

            {error && (
              <motion.p
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="text-sm text-rose-400 text-center"
              >
                {error}
              </motion.p>
            )}

            <button
              type="submit"
              disabled={loading || !isSupabaseConfigured}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-navy-950/30 border-t-navy-950 rounded-full animate-spin" />
              ) : (
                'Enregistrer le mot de passe'
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  )
}
