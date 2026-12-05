import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, ScanBarcode, Plus, Minus, Trash2, Percent, FileText, Check } from 'lucide-react'
import { createSale, getProducts } from '../lib/backend'
import type { Product, User } from '../lib/types'
import { cn } from '../lib/utils'

interface Props {
  user: User
}

interface CartItem extends Product {
  qty: number
}

export default function CaissePage({ user }: Props) {
  const [query, setQuery] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [discount, setDiscount] = useState(0)
  const [showDiscount, setShowDiscount] = useState(false)
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [pendingSaleKey, setPendingSaleKey] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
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

  useEffect(() => {
    setPendingSaleKey(null)
  }, [cart, discount])

  const loadProducts = async () => {
    setLoadingProducts(true)
    try {
      setProducts(await getProducts(user.boutiqueId))
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger les produits.')
    } finally {
      setLoadingProducts(false)
    }
  }

  useEffect(() => {
    void loadProducts()
  }, [user.boutiqueId])

  const filtered = useMemo(() => {
    const value = query.trim().toLocaleLowerCase()
    if (!value) return []
    return products.filter((product) =>
      product.name.toLocaleLowerCase().includes(value)
      || product.secondaryName?.toLocaleLowerCase().includes(value)
      || product.barcode?.toLocaleLowerCase().includes(value),
    )
  }, [products, query])

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const total = Math.max(0, subtotal - discount)

  const addToCart = (product: Product) => {
    setNotice('')
    setError('')
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id)
      if ((existing?.qty ?? 0) >= product.stock) {
        setError(`Stock insuffisant pour ${product.name}.`)
        return current
      }
      if (existing) {
        return current.map((item) => item.id === product.id ? { ...item, qty: item.qty + 1 } : item)
      }
      return [...current, { ...product, qty: 1 }]
    })
    setQuery('')
  }

  const updateQty = (id: string, delta: number) => {
    setCart((current) => current
      .map((item) => item.id === id
        ? { ...item, qty: Math.min(item.stock, Math.max(0, item.qty + delta)) }
        : item)
      .filter((item) => item.qty > 0))
  }

  const submitSale = async () => {
    if (!online) {
      setError('Une connexion Internet est nécessaire pour confirmer et enregistrer la vente.')
      return
    }
    if (!cart.length || discount < 0 || discount > subtotal) {
      setError('Vérifiez les articles et le montant de la remise.')
      return
    }

    setSubmitting(true)
    setError('')
    setNotice('')
    const idempotencyKey = pendingSaleKey ?? crypto.randomUUID()
    setPendingSaleKey(idempotencyKey)
    try {
      const sale = await createSale({
        items: cart.map(({ id, qty }) => ({ id, qty })),
        discount,
        idempotencyKey,
      })
      setCart([])
      setDiscount(0)
      setPendingSaleKey(null)
      setNotice(`Vente enregistrée — reçu n° ${sale.receipt_number}.`)
      await loadProducts()
    } catch (saleError) {
      setError(saleError instanceof Error ? saleError.message : 'La vente n’a pas pu être confirmée.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold">Caisse</h1>
        <p className="text-sm text-slate-400">Les ventes sont enregistrées en ligne et déduisent le stock automatiquement.</p>
      </div>

      {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">{notice}</p>}

      <div className="grid lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 space-y-4">
          <div className="glass-card !p-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher un produit ou saisir un code-barres…"
                className="input-glass !py-2.5 pl-10 !text-sm"
                autoComplete="off"
              />
            </div>
            <button type="button" className="btn-ghost !px-3" title="Saisissez le code-barres dans la recherche" aria-label="Recherche par code-barres">
              <ScanBarcode className="w-5 h-5" />
            </button>
          </div>

          <AnimatePresence>
            {filtered.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="glass-card space-y-2"
              >
                {filtered.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    disabled={product.stock === 0}
                    className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition text-left disabled:opacity-40"
                  >
                    <div>
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-slate-500">{product.secondaryName}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-cyan-400">{product.price.toLocaleString()} F CFA</p>
                      <p className={cn('text-xs', product.stock <= 5 ? 'text-amber-400' : 'text-slate-500')}>
                        Stock : {product.stock}
                      </p>
                    </div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {!query && !loadingProducts && products.length === 0 && (
            <div className="glass-card text-center py-10 text-sm text-slate-400">
              Aucun produit. Ajoutez d’abord les articles dans le menu Produits.
            </div>
          )}
          {loadingProducts && <p className="text-sm text-slate-500">Chargement des produits…</p>}
        </div>

        <div className="lg:col-span-2">
          <div className="glass-strong rounded-2xl p-5 sticky top-4">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              Panier
              {cart.length > 0 && (
                <span className="text-xs bg-cyan-400/20 text-cyan-300 px-2 py-0.5 rounded-full">
                  {cart.reduce((sum, item) => sum + item.qty, 0)}
                </span>
              )}
            </h2>
            {cart.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">Aucun article</p>
            ) : (
              <div className="space-y-3 mb-5 max-h-64 overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 p-2 rounded-xl bg-white/5">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.price.toLocaleString()} F CFA</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => updateQty(item.id, -1)} aria-label={`Diminuer ${item.name}`} className="p-1 rounded-lg hover:bg-white/10">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-medium">{item.qty}</span>
                      <button onClick={() => updateQty(item.id, 1)} aria-label={`Augmenter ${item.name}`} className="p-1 rounded-lg hover:bg-white/10">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => updateQty(item.id, -item.qty)} aria-label={`Retirer ${item.name}`} className="p-1 rounded-lg text-rose-400 hover:bg-rose-500/10 ml-1">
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
                    <span>Sous-total</span><span>{subtotal.toLocaleString()} F CFA</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-amber-400">
                      <span>Remise</span><span>-{discount.toLocaleString()} F CFA</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span><span className="text-cyan-400">{total.toLocaleString()} F CFA</span>
                  </div>
                </div>
                <div className="flex gap-2 mt-4">
                  <button onClick={() => setShowDiscount(true)} className="btn-ghost flex-1 flex items-center justify-center gap-1.5 text-sm">
                    <Percent className="w-4 h-4" /> Remise
                  </button>
                  <button
                    onClick={() => void submitSale()}
                    disabled={submitting || !online}
                    className="btn-primary flex-1 flex items-center justify-center gap-1.5 text-sm disabled:opacity-50"
                  >
                    <FileText className="w-4 h-4" /> {submitting ? 'Enregistrement…' : 'Facturer'}
                  </button>
                </div>
                {!online && (
                  <p className="mt-3 text-xs text-amber-300">Rétablissez Internet avant de facturer ; les ventes hors-ligne ne sont pas enregistrées.</p>
                )}
              </>
            )}
          </div>
        </div>
      </div>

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
              onClick={(event) => event.stopPropagation()}
              className="glass-strong rounded-2xl p-6 w-full max-w-sm"
            >
              <h3 className="font-semibold mb-4">Appliquer une remise</h3>
              <input
                type="number"
                min="0"
                max={subtotal}
                step="1"
                value={discount}
                onChange={(event) => setDiscount(Math.min(subtotal, Math.max(0, Math.floor(Number(event.target.value) || 0))))}
                placeholder="Montant en F CFA"
                className="input-glass mb-4"
              />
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
