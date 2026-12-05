import { useState } from 'react'
import { motion } from 'framer-motion'
import { Lock, Mail, Eye, EyeOff, ArrowRight } from 'lucide-react'
import Particles from '../components/Particles'
import { requestPasswordReset, signIn } from '../lib/backend'
import { isSupabaseConfigured } from '../lib/supabase'
import type { User as UserType } from '../lib/types'

interface Props {
  onLogin: (user: UserType) => void
}

export default function LoginPage({ onLogin }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [resetMode, setResetMode] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)

    try {
      if (resetMode) {
        await requestPasswordReset(email)
        setNotice('Si un compte correspond à cette adresse, un e-mail de réinitialisation a été envoyé.')
        return
      }
      onLogin(await signIn(email, password))
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Connexion impossible.')
    } finally {
      setLoading(false)
    }
  }

  const toggleResetMode = () => {
    setResetMode((current) => !current)
    setPassword('')
    setError('')
    setNotice('')
  }

  return (
    <div className="relative min-h-dvh flex items-center justify-center overflow-hidden px-4">
      <Particles count={50} />

      {/* Decorative glow orbs */}
      <div className="absolute top-1/4 -left-20 w-72 h-72 bg-cyan-500/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-gold-500/15 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl glass-strong mb-4 shadow-glow-cyan"
          >
            <img src="/xofix-logo.svg" alt="Logo XOFIX" className="h-full w-full" />
          </motion.div>
          <h1 className="text-3xl font-bold tracking-tight">
            <span className="text-gradient">XOFIX</span>
            <span className="text-slate-300 font-medium"> Compta +</span>
          </h1>
          <p className="mt-2 text-slate-400 text-sm">
            Gestion multi-boutiques intelligente
          </p>
        </div>

        {/* Glass card */}
        <div className="glass-strong rounded-3xl p-8 shadow-glass relative overflow-hidden">
          <div className="absolute inset-0 shine opacity-30 pointer-events-none" />
          
          <form onSubmit={handleSubmit} className="relative space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 ml-1">
                Adresse e-mail
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="input-glass pl-11"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {!resetMode && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 ml-1">
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-glass pl-11 pr-11"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
                  >
                    {showPass ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <motion.p
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-sm text-rose-400 text-center"
              >
                {error}
              </motion.p>
            )}

            <button
              type="submit"
              disabled={loading || !isSupabaseConfigured}
              className="btn-primary w-full flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-navy-950/30 border-t-navy-950 rounded-full animate-spin" />
              ) : (
                <>
                  {resetMode ? 'Envoyer le lien de réinitialisation' : 'Se connecter'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {notice && (
              <p role="status" aria-live="polite" className="text-sm text-emerald-300 text-center">
                {notice}
              </p>
            )}

            <button
              type="button"
              onClick={toggleResetMode}
              disabled={loading || !isSupabaseConfigured}
              className="w-full text-xs text-cyan-300 hover:text-cyan-200 disabled:opacity-50 transition"
            >
              {resetMode ? 'Retour à la connexion' : 'Mot de passe oublié ?'}
            </button>
          </form>

          {!isSupabaseConfigured && (
            <p className="mt-5 text-xs text-amber-400 text-center leading-relaxed">
              Backend non configuré. Ajoutez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.
            </p>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          Accès sécurisé • Données réelles • Multi-boutiques
        </p>
      </motion.div>
    </div>
  )
}
