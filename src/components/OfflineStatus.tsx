import { useEffect, useState } from 'react'
import { Wifi, WifiOff } from 'lucide-react'
import { motion } from 'framer-motion'
import { cn } from '../lib/utils'

export default function OfflineStatus() {
  const [online, setOnline] = useState(navigator.onLine)

  useEffect(() => {
    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const Icon = online ? Wifi : WifiOff

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'fixed top-3 right-3 z-50 flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium backdrop-blur-md shadow-lg',
        online
          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20'
          : 'bg-amber-500/15 text-amber-400 border-amber-500/20',
      )}
    >
      <Icon className="w-3.5 h-3.5" />
      <span>{online ? 'En ligne' : 'Hors ligne — connexion requise'}</span>
    </motion.div>
  )
}
