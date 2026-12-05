import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Search, Camera, ScanBarcode, Plus, Minus, Trash2, 
  Percent, FileText, X, Check, Sparkles
} from 'lucide-react'
import { MOCK_PRODUCTS, type Product } from '../lib/mockData'
import { cn } from '../lib/utils'
import { queueOfflineAction } from '../components/OfflineStatus'

interface CartItem extends Product {
  qty: number
}

export default function CaissePage() {
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [showCamera, setShowCamera] = useState(false)
  const [proposals, setProposals] = useState<Product[]>([])
  const [scanning, setScanning] = useState(false)
  const [discount, setDiscount] = useState(0)
  const [showDiscount, setShowDiscount] = useState(false)

  const filtered = query
    ? MOCK_PRODUCTS.filter(p =>
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.secondaryName?.toLowerCase().includes(query.toLowerCase()) ||
        p.barcode?.includes(query)
      )
    : []

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id)
      if (existing) {
        return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i)
      }
      return [...prev, { ...product, qty: 1 }]
    })
    setQuery('')
    setProposals([])
    setShowCamera(false)
  }

  const updateQty = (id: string, delta: number) => {
    setCart(prev =>
      prev
        .map(i => i.id === id ? { ...i, qty: Math.max(0, i.qty + delta) } : i)
        .filter(i => i.qty > 0)
    )
  }

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0)
  const total = Math.max(0, subtotal - discount)

  // Simulate intelligent agent
  const simulateAgent = () => {
    setShowCamera(true)
    setScanning(true)
    setProposals([])
    setTimeout(() => {
      // Mock visual recognition → return 3 closest products
      const shuffled = [...MOCK_PRODUCTS].sort(() => 0.5 - Math.random()).slice(0, 3)
      setProposals(shuffled)
      setScanning(false)
    }, 1800)
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Caisse</h1>
          <p className="text-sm text-slate-400">Agent intelligent activé</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-cyan-400/80 glass px-3 py-1.5 rounded-full">
          <Sparkles className="w-3.5 h-3.5" />
          Reconnaissance multi-modale
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-5">
        {/* Left: Search + Agent */}
        <div className="lg:col-span-3 space-y-4">
          {/* Search bar */}
          <div className="glass-card !p-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nom, code-barres ou nom secondaire..."
                className="input-glass !py-2.5 pl-10 !text-sm"
              />
            </div>
            <button
              onClick={simulateAgent}
              className="btn-primary !px-4 !py-2.5 flex items-center gap-2 text-sm"
            >
              <Camera className="w-4 h-4" />
              Photo
            </button>
            <button className="btn-ghost !px-3">
              <ScanBarcode className="w-5 h-5" />
            </button>
          </div>

          {/* Text search results */}
          <AnimatePresence>
            {filtered.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="glass-card space-y-2"
              >
                {filtered.map(p => (
                  <button
                    key={p.id}
                    onClick={() => addToCart(p)}
                    className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition text-left"
                  >
                    <div>
                      <p className="font-medium text-sm">{p.name}</p>
                      <p className="text-xs text-slate-500">{p.secondaryName}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-cyan-400">{p.price.toLocaleString()} F</p>
                      <p className={cn('text-xs', p.stock <= 5 ? 'text-amber-400' : 'text-slate-500')}>
                        Stock: {p.stock}
                      </p>
                    </div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Camera / Agent simulation */}
          <AnimatePresence>
            {showCamera && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="glass-strong rounded-2xl overflow-hidden"
              >
                <div className="relative aspect-video bg-navy-900 flex items-center justify-center">
                  {scanning ? (
                    <div className="text-center space-y-3">
                      <div className="w-16 h-16 mx-auto rounded-full border-2 border-cyan-400/30 border-t-cyan-400 animate-spin" />
                      <p className="text-sm text-cyan-300">Agent intelligent en analyse...</p>
                      <p className="text-xs text-slate-500">OCR + similarité visuelle</p>
                    </div>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-navy-950/80 to-transparent">
                      <p className="text-sm text-slate-400">Simulation caméra — propositions ci-dessous</p>
                    </div>
                  )}
                  <button
                    onClick={() => { setShowCamera(false); setProposals([]) }}
                    className="absolute top-3 right-3 p-2 rounded-full bg-black/40 text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {proposals.length > 0 && (
                  <div className="p-4 space-y-2">
                    <p className="text-xs text-slate-400 mb-2 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      L’agent propose {proposals.length} produits — choisissez :
                    </p>
                    {proposals.map((p, idx) => (
                      <motion.button
                        key={p.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        onClick={() => addToCart(p)}
                        className="w-full flex items-center gap-3 p-3 rounded-xl glass hover:bg-cyan-400/10 hover:border-cyan-400/30 transition text-left"
                      >
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-gold-500/20 flex items-center justify-center text-xs font-bold text-cyan-300">
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{p.name}</p>
                          <p className="text-xs text-slate-500 truncate">{p.description?.slice(0, 50)}...</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-cyan-400 text-sm">{p.price.toLocaleString()} F</p>
                          <p className="text-[11px] text-slate-500">Stock {p.stock}</p>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Empty state */}
          {!showCamera && filtered.length === 0 && cart.length === 0 && (
            <div className="glass-card text-center py-12">
              <Camera className="w-10 h-10 mx-auto text-slate-600 mb-3" />
              <p className="text-slate-400 text-sm">Scannez, recherchez ou prenez une photo</p>
              <p className="text-xs text-slate-600 mt-1">L’agent intelligent vous proposera les produits</p>
            </div>
          )}
        </div>

        {/* Right: Cart */}
        <div className="lg:col-span-2">
          <div className="glass-strong rounded-2xl p-5 sticky top-4">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              Panier
              {cart.length > 0 && (
                <span className="text-xs bg-cyan-400/20 text-cyan-300 px-2 py-0.5 rounded-full">
                  {cart.reduce((s, i) => s + i.qty, 0)}
                </span>
              )}
            </h2>

            {cart.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">Aucun article</p>
            ) : (
              <div className="space-y-3 mb-5 max-h-64 overflow-y-auto">
                {cart.map(item => (
                  <div key={item.id} className="flex items-center gap-3 p-2 rounded-xl bg-white/5">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.price.toLocaleString()} F</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => updateQty(item.id, -1)} className="p-1 rounded-lg hover:bg-white/10">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-medium">{item.qty}</span>
                      <button onClick={() => updateQty(item.id, 1)} className="p-1 rounded-lg hover:bg-white/10">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => updateQty(item.id, -item.qty)} className="p-1 rounded-lg text-rose-400 hover:bg-rose-500/10 ml-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {cart.length > 0 && (
              <>
                <div className="space-y-2 text-sm border-t border-white/10 pt-4">
                  <div className="flex justify-between text-slate-400">
                    <span>Sous-total</span>
                    <span>{subtotal.toLocaleString()} F</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-amber-400">
                      <span>Remise</span>
                      <span>-{discount.toLocaleString()} F</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-cyan-400">{total.toLocaleString()} F</span>
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => setShowDiscount(true)}
                    className="btn-ghost flex-1 flex items-center justify-center gap-1.5 text-sm"
                  >
                    <Percent className="w-4 h-4" />
                    Remise
                  </button>
                  <button
                    onClick={() => {
                      if (cart.length === 0) return
                      queueOfflineAction({
                        type: "SALE",
                        payload: { items: cart, discount, total: Math.max(0, cart.reduce((s,i)=>s+i.price*i.qty,0) - discount) }
                      })
                      setCart([])
                      setDiscount(0)
                      alert(navigator.onLine
                        ? "Facture enregistrée et synchronisée"
                        : "Facture enregistrée hors-ligne — sera synchronisée au retour de la connexion")
                    }}
                    className="btn-primary flex-1 flex items-center justify-center gap-1.5 text-sm"
                  >
                    <FileText className="w-4 h-4" />
                    Facturer
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Discount modal */}
      <AnimatePresence>
        {showDiscount && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setShowDiscount(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong rounded-2xl p-6 w-full max-w-sm"
            >
              <h3 className="font-semibold mb-4">Appliquer une remise</h3>
              <input
                type="number"
                value={discount || ''}
                onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                placeholder="Montant de la remise (F CFA)"
                className="input-glass mb-4"
              />
              <p className="text-xs text-slate-500 mb-4">
                Une note interne optionnelle pourra être ajoutée (non visible sur la facture client).
              </p>
              <div className="flex gap-2">
                <button onClick={() => setShowDiscount(false)} className="btn-ghost flex-1">Annuler</button>
                <button onClick={() => setShowDiscount(false)} className="btn-primary flex-1 flex items-center justify-center gap-1">
                  <Check className="w-4 h-4" /> Valider
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
