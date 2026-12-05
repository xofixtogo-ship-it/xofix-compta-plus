import { useState, useEffect } from 'react'
import { Wifi, WifiOff, RefreshCw, CloudOff } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '../lib/utils'

type Status = 'online' | 'offline' | 'syncing'

export default function OfflineStatus() {
  const [status, setStatus] = useState<Status>(navigator.onLine ? 'online' : 'offline')
  const [pending, setPending] = useState(0)

  useEffect(() => {
    const goOnline = () => {
      setStatus('syncing')
      // Simulate sync of pending actions
      const stored = localStorage.getItem('xofix_pending_queue')
      const queue = stored ? JSON.parse(stored) : []
      setPending(queue.length)

      setTimeout(() => {
        // Clear queue after "sync"
        localStorage.setItem('xofix_pending_queue', '[]')
        setPending(0)
        setStatus('online')
      }, 1800)
    }

    const goOffline = () => setStatus('offline')

    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)

    // Load pending count
    try {
      const stored = localStorage.getItem('xofix_pending_queue')
      if (stored) setPending(JSON.parse(stored).length)
    } catch {}

    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  const config = {
    online: {
      icon: Wifi,
      label: 'En ligne',
      className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
    },
    offline: {
      icon: WifiOff,
      label: 'Hors ligne',
      className: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
    },
    syncing: {
      icon: RefreshCw,
      label: 'Synchronisation...',
      className: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/20',
    },
  }[status]

  const Icon = config.icon

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          'fixed top-3 right-3 z-50 flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium backdrop-blur-md shadow-lg',
          config.className
        )}
      >
        <Icon className={cn('w-3.5 h-3.5', status === 'syncing' && 'animate-spin')} />
        <span>{config.label}</span>
        {pending > 0 && status !== 'syncing' && (
          <span className="flex items-center gap-1 ml-1 pl-1.5 border-l border-current/30">
            <CloudOff className="w-3 h-3" />
            {pending}
          </span>
        )}
      </motion.div>
    </AnimatePresence>
  )
}

/** Helper to push an action into the offline queue */
export function queueOfflineAction(action: { type: string; payload: any; timestamp?: number }) {
  try {
    const stored = localStorage.getItem('xofix_pending_queue')
    const queue = stored ? JSON.parse(stored) : []
    queue.push({
      ...action,
      timestamp: action.timestamp || Date.now(),
      id: crypto.randomUUID?.() || String(Date.now())
    })
    localStorage.setItem('xofix_pending_queue', JSON.stringify(queue))
    // Dispatch event so OfflineStatus can update
    window.dispatchEvent(new Event('xofix-queue-updated'))
  } catch (e) {
    console.warn('Failed to queue offline action', e)
  }
}
