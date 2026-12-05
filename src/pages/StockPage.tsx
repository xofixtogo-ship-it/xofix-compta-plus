import { FormEvent, useEffect, useState } from 'react'
import { PackagePlus, RefreshCw } from 'lucide-react'
import { addStock, getProducts } from '../lib/backend'
import type { Product, User } from '../lib/types'

interface Props {
  user: User
}

export default function StockPage({ user }: Props) {
  const [products, setProducts] = useState<Product[]>([])
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const rows = await getProducts(user.boutiqueId)
      setProducts(rows)
      if (!rows.some((product) => product.id === productId)) setProductId(rows[0]?.id ?? '')
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger le stock.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [user.boutiqueId])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const parsedQuantity = Number(quantity)
    if (!productId || !Number.isSafeInteger(parsedQuantity) || parsedQuantity <= 0) {
      setError('Choisissez un produit et une quantité entière supérieure à zéro.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await addStock(productId, parsedQuantity, note)
      setQuantity('')
      setNote('')
      setNotice('Entrée de stock enregistrée.')
      await load()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'L’entrée de stock a échoué.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <header>
        <h1 className="text-xl font-bold flex items-center gap-2"><PackagePlus className="w-5 h-5 text-cyan-400" /> Entrée de stock</h1>
        <p className="text-sm text-slate-400 mt-1">Chaque ajout est contrôlé par le serveur et inscrit dans l’historique des mouvements.</p>
      </header>
      {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">{notice}</p>}

      <form onSubmit={submit} className="glass-card space-y-4">
        <label className="block text-xs text-slate-400">Produit *
          <select className="input-glass mt-1" value={productId} onChange={(event) => setProductId(event.target.value)} required disabled={loading || products.length === 0}>
            <option value="">Choisir un produit</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>{product.name} — stock : {product.stock}</option>
            ))}
          </select>
        </label>
        <label className="block text-xs text-slate-400">Quantité à ajouter *
          <input className="input-glass mt-1" type="number" min="1" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
        </label>
        <label className="block text-xs text-slate-400">Note / provenance
          <textarea className="input-glass mt-1 min-h-20" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Fournisseur ou référence du reçu (facultatif)" />
        </label>
        <button type="submit" className="btn-primary flex items-center gap-2" disabled={saving || loading || products.length === 0}>
          <PackagePlus className="w-4 h-4" /> {saving ? 'Enregistrement…' : 'Enregistrer l’entrée'}
        </button>
      </form>

      <section className="glass-card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">État du stock</h2>
          <button onClick={() => void load()} className="btn-ghost p-2" aria-label="Actualiser le stock"><RefreshCw className="w-4 h-4" /></button>
        </div>
        {loading && <p className="text-sm text-slate-400">Chargement…</p>}
        {!loading && products.length === 0 && <p className="text-sm text-slate-400">Aucun produit actif dans cette boutique.</p>}
        <div className="space-y-2">
          {products.map((product) => (
            <div key={product.id} className="flex items-center justify-between gap-3 border-t border-white/5 py-2">
              <span className="truncate text-sm">{product.name}</span>
              <span className={product.stock <= 5 ? 'text-sm text-amber-400' : 'text-sm text-slate-400'}>{product.stock}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
