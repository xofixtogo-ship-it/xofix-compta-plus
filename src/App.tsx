import { useEffect, useState } from 'react'
import LoginPage from './pages/LoginPage'
import Layout from './components/Layout'
import CaissePage from './pages/CaissePage'
import DashboardPage from './pages/DashboardPage'
import ComptesPage from './pages/ComptesPage'
import PasswordRecoveryPage from './pages/PasswordRecoveryPage'
import ProductsPage from './pages/ProductsPage'
import StockPage from './pages/StockPage'
import OfflineStatus from './components/OfflineStatus'
import { getProfile, signOut } from './lib/backend'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import type { User } from './lib/types'
import { Package, Users, Store, FileText, Settings, Lock } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

function Placeholder({ title, icon: Icon, desc }: { title: string; icon: LucideIcon; desc: string }) {
  return (
    <div className="max-w-lg mx-auto text-center py-20">
      <div className="w-16 h-16 mx-auto rounded-2xl glass-strong flex items-center justify-center mb-4">
        <Icon className="w-7 h-7 text-cyan-400" />
      </div>
      <h2 className="text-xl font-bold mb-2">{title}</h2>
      <p className="text-sm text-slate-400">{desc}</p>
      <p className="text-xs text-amber-400 mt-4">Module non activé — ne pas utiliser pour des opérations réelles</p>
    </div>
  )
}

function StockBlocked() {
  return (
    <div className="max-w-md mx-auto text-center py-20">
      <div className="w-16 h-16 mx-auto rounded-2xl glass-strong flex items-center justify-center mb-4 border border-amber-500/30">
        <Lock className="w-7 h-7 text-amber-400" />
      </div>
      <h2 className="text-xl font-bold mb-2">Entrée de stock non autorisée</h2>
      <p className="text-sm text-slate-400">
        L’Administrateur n’a pas encore activé la permission « Entrée de stock » sur votre compte.
        Contactez-le pour obtenir l’autorisation (elle peut être temporaire).
      </p>
    </div>
  )
}

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [activeTab, setActiveTab] = useState('')
  const [loadingSession, setLoadingSession] = useState(isSupabaseConfigured)
  const [sessionError, setSessionError] = useState('')
  const [passwordRecovery, setPasswordRecovery] = useState(
    () => new URLSearchParams(window.location.search).get('flow') === 'recovery',
  )

  useEffect(() => {
    if (!supabase) return

    let active = true
    const loadProfile = async (userId: string) => {
      try {
        const profile = await getProfile(userId)
        if (active) {
          setUser(profile)
          setActiveTab(profile.role === 'caissier' ? 'caisse' : 'dashboard')
          setSessionError('')
        }
      } catch (error) {
        if (active) setSessionError(error instanceof Error ? error.message : 'Session invalide.')
      } finally {
        if (active) setLoadingSession(false)
      }
    }

    const recoveryRedirect = new URLSearchParams(window.location.search).get('flow') === 'recovery'
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY' || recoveryRedirect) {
        setPasswordRecovery(true)
        setLoadingSession(false)
        return
      }
      if (!session) {
        setUser(null)
        setActiveTab('')
        setLoadingSession(false)
        return
      }
      window.setTimeout(() => void loadProfile(session.user.id), 0)
    })

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) {
        setSessionError(error.message)
        setLoadingSession(false)
      } else if (data.session) {
        if (recoveryRedirect) {
          setPasswordRecovery(true)
          setLoadingSession(false)
        } else {
          void loadProfile(data.session.user.id)
        }
      } else {
        setLoadingSession(false)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const handlePasswordUpdated = async () => {
    if (!supabase) throw new Error('Le backend Supabase n’est pas configuré.')
    const { data, error } = await supabase.auth.getSession()
    if (error) throw error
    if (!data.session) throw new Error('La session a expiré. Demande un nouveau lien de réinitialisation.')

    const profile = await getProfile(data.session.user.id)
    setUser(profile)
    setActiveTab(profile.role === 'caissier' ? 'caisse' : 'dashboard')
    setPasswordRecovery(false)
    setSessionError('')
    window.history.replaceState({}, document.title, window.location.pathname)
  }

  const handleLogin = (u: User) => {
    setUser(u)
    setSessionError('')
    if (u.role === 'caissier') setActiveTab('caisse')
    else setActiveTab('dashboard')
  }

  const handleLogout = async () => {
    try {
      await signOut()
      setUser(null)
      setActiveTab('')
      setSessionError('')
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : 'La déconnexion a échoué.')
    }
  }

  if (loadingSession) {
    return <div className="min-h-dvh flex items-center justify-center text-sm text-slate-400">Chargement de la session…</div>
  }

  if (passwordRecovery) {
    return <PasswordRecoveryPage onComplete={handlePasswordUpdated} />
  }

  if (!user) {
    return (
      <>
        <OfflineStatus />
        <LoginPage onLogin={handleLogin} />
        {sessionError && (
          <div role="alert" className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-lg rounded-xl border border-rose-500/30 bg-rose-950/90 p-3 text-center text-sm text-rose-200">
            {sessionError}
          </div>
        )}
      </>
    )
  }

  const canDoStockEntry =
    user.role === 'admin' ||
    user.role === 'responsable' ||
    (user.role === 'caissier' && user.canStockEntry === true)

  const renderContent = () => {
    switch (activeTab) {
      case 'caisse':
        return <CaissePage user={user} />
      case 'dashboard':
        return <DashboardPage user={user} />
      case 'stock':
        return canDoStockEntry
          ? <StockPage user={user} />
          : <StockBlocked />
      case 'produits':
        return <ProductsPage user={user} />
      case 'analytics':
        return <DashboardPage user={user} />
      case 'alertes':
        return <Placeholder title="Centre d’alertes" icon={FileText} desc="Alertes stock bas / rupture + notifications remises" />
      case 'boutiques':
        return <Placeholder title="Gestion des boutiques" icon={Store} desc="Création, logo, coordonnées, en-tête de facture" />
      case 'comptes':
        return <ComptesPage user={user} />
      case 'compta':
        return <Placeholder title="Comptabilité" icon={FileText} desc="Journaux, bilans, valorisation stock, corrections manuelles" />
      case 'audit':
        return <Placeholder title="Journal d’audit" icon={Settings} desc="Historique complet de toutes les actions sensibles" />
      case 'profil':
        return <Placeholder title="Mon profil" icon={Users} desc="Modification de la photo de profil uniquement" />
      default:
        return <DashboardPage user={user} />
    }
  }

  return (
    <>
      <OfflineStatus />
      <Layout
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={handleLogout}
      >
        {renderContent()}
      </Layout>
    </>
  )
}
