import { FormEvent, useEffect, useState } from 'react'
import { Archive, Package, Pencil, Plus, Save, X } from 'lucide-react'
import { getProducts, getStores, saveProduct, setProductActive } from '../lib/backend'
import type { StoreOption } from '../lib/backend'
import type { Product, User } from '../lib/types'

interface Props {
  user: User
}

const emptyForm = {
  name: '',
  secondaryName: '',
  price: '',
  barcode: '',
  description: '',
  storeId: '',
}

export default function ProductsPage({ user }: Props) {
  const [products, setProducts] = useState<Product[]>([])
  const [stores, setStores] = useState<StoreOption[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const [productRows, storeRows] = await Promise.all([
        getProducts(user.boutiqueId),
        user.role === 'admin' ? getStores() : Promise.resolve([]),
      ])
      setProducts(productRows)
      setStores(storeRows)
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger le catalogue.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [user.boutiqueId, user.role])

  const resetForm = () => {
    setForm({ ...emptyForm, storeId: user.boutiqueId ?? stores[0]?.id ?? '' })
    setEditingId(null)
  }

  const editProduct = (product: Product) => {
    setForm({
      name: product.name,
      secondaryName: product.secondaryName ?? '',
      price: String(product.price),
      barcode: product.barcode ?? '',
      description: product.description ?? '',
      storeId: product.storeId,
    })
    setEditingId(product.id)
    setNotice('')
    setError('')
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const price = Number(form.price)
    if (!form.name.trim() || !Number.isSafeInteger(price) || price < 0 || !form.storeId) {
      setError('Saisissez un nom, une boutique et un prix entier valide en F CFA.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await saveProduct({
        id: editingId ?? undefined,
        storeId: form.storeId,
        name: form.name,
        secondaryName: form.secondaryName,
        price,
        barcode: form.barcode,
        description: form.description,
      })
      await load()
      resetForm()
      setNotice(editingId ? 'Produit mis à jour.' : 'Produit ajouté.')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Enregistrement du produit impossible.')
    } finally {
      setSaving(false)
    }
  }

  const archive = async (product: Product) => {
    if (!window.confirm(`Archiver « ${product.name} » ? Il ne sera plus vendu, mais l’historique est conservé.`)) return
    setError('')
    setNotice('')
    try {
      await setProductActive(product.id, false)
      await load()
      setNotice('Produit archivé.')
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : 'Archivage impossible.')
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header>
        <h1 className="text-xl font-bold flex items-center gap-2"><Package className="w-5 h-5 text-cyan-400" /> Produits</h1>
        <p className="text-sm text-slate-400 mt-1">Catalogue réel de la boutique, prix en F CFA. Le stock se modifie via les entrées et les ventes.</p>
      </header>

      {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">{notice}</p>}

      <form onSubmit={submit} className="glass-card space-y-4">
        <h2 className="font-semibold flex items-center gap-2">
          {editingId ? <Pencil className="w-4 h-4 text-cyan-400" /> : <Plus className="w-4 h-4 text-cyan-400" />}
          {editingId ? 'Modifier le produit' : 'Ajouter un produit'}
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-xs text-slate-400">Nom *
            <input className="input-glass mt-1" required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </label>
          <label className="text-xs text-slate-400">Nom secondaire
            <input className="input-glass mt-1" maxLength={120} value={form.secondaryName} onChange={(event) => setForm({ ...form, secondaryName: event.target.value })} />
          </label>
          <label className="text-xs text-slate-400">Prix (F CFA) *
            <input className="input-glass mt-1" type="number" min="0" step="1" required value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} />
          </label>
          <label className="text-xs text-slate-400">Code-barres
            <input className="input-glass mt-1" maxLength={80} value={form.barcode} onChange={(event) => setForm({ ...form, barcode: event.target.value })} />
          </label>
          {user.role === 'admin' && (
            <label className="text-xs text-slate-400">Boutique *
              <select className="input-glass mt-1" required value={form.storeId || stores[0]?.id || ''} onChange={(event) => setForm({ ...form, storeId: event.target.value })}>
                <option value="">Choisir une boutique</option>
                {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
              </select>
            </label>
          )}
          <label className="text-xs text-slate-400 sm:col-span-2">Description
            <textarea className="input-glass mt-1 min-h-20" maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </label>
        </div>
        {user.role === 'admin' && stores.length === 0 && !loading && (
          <p className="text-xs text-amber-300">Créez d’abord au moins une boutique dans Supabase pour ajouter des produits.</p>
        )}
        <div className="flex gap-2">
          <button type="submit" disabled={saving || loading || (user.role === 'admin' && stores.length === 0)} className="btn-primary flex items-center gap-2 disabled:opacity-50">
            <Save className="w-4 h-4" /> {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
          {editingId && <button type="button" onClick={resetForm} className="btn-ghost flex items-center gap-2"><X className="w-4 h-4" /> Annuler</button>}
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="font-semibold">Catalogue ({products.length})</h2>
        {loading && <p className="text-sm text-slate-400">Chargement…</p>}
        {!loading && products.length === 0 && <p className="glass-card text-sm text-slate-400">Aucun produit enregistré.</p>}
        {products.map((product) => (
          <article key={product.id} className="glass-card flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{product.name}</p>
              <p className="text-xs text-slate-500">{product.secondaryName || product.barcode || '—'}</p>
            </div>
            <div className="text-sm sm:text-right">
              <p className="font-semibold text-cyan-400">{product.price.toLocaleString()} F CFA</p>
              <p className={product.stock <= 5 ? 'text-xs text-amber-400' : 'text-xs text-slate-500'}>Stock : {product.stock}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => editProduct(product)} className="btn-ghost p-2" aria-label={`Modifier ${product.name}`}><Pencil className="w-4 h-4" /></button>
              <button onClick={() => void archive(product)} className="btn-ghost p-2 text-rose-300" aria-label={`Archiver ${product.name}`}><Archive className="w-4 h-4" /></button>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
