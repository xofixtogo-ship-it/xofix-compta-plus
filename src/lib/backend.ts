import type { User, Product, SaleInput } from './types'
import { requireSupabase } from './supabase'

type ProfileRow = {
  id: string
  email: string
  full_name: string
  role: User['role']
  store_id: string | null
  can_stock_entry: boolean
  active: boolean
  phone: string | null
}

export interface StaffAccount extends User {
  email: string
  phone: string | null
  active: boolean
}

export interface SaleSummary {
  id: string
  receiptNumber: number
  total: number
  createdAt: string
  cashierId: string
}

export interface DashboardData {
  sales: { day: string; total: number }[]
  topProducts: { name: string; qty: number; revenue: number }[]
  recentSales: SaleSummary[]
  products: Product[]
  salesTotal: number
  ticketCount: number
}

export interface StoreOption {
  id: string
  name: string
}

function throwOnError(error: { message: string } | null) {
  if (error) throw new Error(error.message)
}

function mapProduct(row: {
  id: string
  store_id: string
  name: string
  secondary_name: string | null
  price: number
  stock: number
  description: string | null
  barcode: string | null
  active: boolean
}): Product {
  return {
    id: row.id,
    storeId: row.store_id,
    name: row.name,
    secondaryName: row.secondary_name ?? undefined,
    price: Number(row.price),
    stock: row.stock,
    description: row.description ?? undefined,
    barcode: row.barcode ?? undefined,
    active: row.active,
  }
}

export async function getProfile(userId: string): Promise<User> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, role, store_id, can_stock_entry, active')
    .eq('id', userId)
    .maybeSingle()
  throwOnError(error)
  if (!data || !data.active) {
    throw new Error('Ce compte est inactif ou n’a pas encore de profil autorisé.')
  }

  let boutiqueName: string | undefined
  if (data.store_id) {
    const storeResult = await client.from('stores').select('name').eq('id', data.store_id).single()
    throwOnError(storeResult.error)
    if (!storeResult.data) throw new Error('La boutique associée à ce compte est introuvable.')
    boutiqueName = storeResult.data.name
  }

  return {
    id: data.id,
    name: data.full_name,
    role: data.role,
    boutiqueId: data.store_id ?? undefined,
    boutiqueName,
    canStockEntry: data.can_stock_entry,
  }
}

export async function signIn(email: string, password: string): Promise<User> {
  const client = requireSupabase()
  const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password })
  throwOnError(error)
  if (!data.user) throw new Error('Connexion impossible : utilisateur introuvable.')
  try {
    return await getProfile(data.user.id)
  } catch (profileError) {
    await client.auth.signOut()
    throw profileError
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/?flow=recovery`,
  })
  throwOnError(error)
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await requireSupabase().auth.updateUser({ password })
  throwOnError(error)
}

export async function signOut() {
  const { error } = await requireSupabase().auth.signOut()
  throwOnError(error)
}

export async function getProducts(storeId?: string): Promise<Product[]> {
  const client = requireSupabase()
  let query = client.from('products').select('*').eq('active', true).order('name')
  if (storeId) query = query.eq('store_id', storeId)
  const { data, error } = await query
  throwOnError(error)
  return (data ?? []).map(mapProduct)
}

export async function getStores(): Promise<StoreOption[]> {
  const { data, error } = await requireSupabase().from('stores').select('id, name').order('name')
  throwOnError(error)
  return data ?? []
}

export async function saveProduct(
  product: Omit<Product, 'id' | 'stock' | 'active'> & { id?: string },
): Promise<void> {
  const client = requireSupabase()
  const values = {
    store_id: product.storeId,
    name: product.name.trim(),
    secondary_name: product.secondaryName?.trim() || null,
    price: product.price,
    description: product.description?.trim() || null,
    barcode: product.barcode?.trim() || null,
  }
  const result = product.id
    ? await client.from('products').update(values).eq('id', product.id).select('id').maybeSingle()
    : await client.from('products').insert(values).select('id').single()
  throwOnError(result.error)
  if (!result.data) throw new Error('Le produit n’a pas été enregistré. Vérifiez vos droits et la boutique.')
}

export async function setProductActive(productId: string, active: boolean) {
  const { data, error } = await requireSupabase()
    .from('products')
    .update({ active })
    .eq('id', productId)
    .select('id')
    .maybeSingle()
  throwOnError(error)
  if (!data) throw new Error('Le produit n’a pas été modifié. Vérifiez vos droits et la boutique.')
}

export async function addStock(productId: string, quantity: number, note: string) {
  const { data, error } = await requireSupabase().rpc('add_stock', {
    p_product_id: productId,
    p_quantity: quantity,
    p_note: note.trim() || null,
  })
  throwOnError(error)
  if (data === null) throw new Error('Le serveur n’a pas confirmé la mise à jour du stock.')
}

export async function createSale(input: SaleInput) {
  const { data, error } = await requireSupabase().rpc('create_sale', {
    p_items: input.items.map(({ id, qty }) => ({ productId: id, qty })),
    p_discount: input.discount,
    p_idempotency_key: input.idempotencyKey,
  })
  throwOnError(error)
  const sale = data?.[0]
  if (!sale) throw new Error('La vente n’a pas été confirmée par le serveur.')
  return sale
}

export async function getStaff(): Promise<StaffAccount[]> {
  const { data, error } = await requireSupabase()
    .from('profiles')
    .select('id, email, full_name, role, store_id, can_stock_entry, active, phone')
    .order('full_name')
  throwOnError(error)
  const rows = data ?? []
  const storeIds = [...new Set(rows.map((row) => row.store_id).filter((id): id is string => Boolean(id)))]
  const storeNames = new Map<string, string>()
  if (storeIds.length) {
    const stores = await requireSupabase().from('stores').select('id, name').in('id', storeIds)
    throwOnError(stores.error)
    for (const store of stores.data ?? []) storeNames.set(store.id, store.name)
  }
  return rows.map((row) => ({
    id: row.id,
    name: row.full_name,
    email: row.email,
    role: row.role,
    boutiqueId: row.store_id ?? undefined,
    boutiqueName: row.store_id ? storeNames.get(row.store_id) : undefined,
    canStockEntry: row.can_stock_entry,
    active: row.active,
    phone: row.phone,
  }))
}

export async function setStockPermission(profileId: string, allowed: boolean) {
  const { error } = await requireSupabase().rpc('set_stock_permission', {
    p_profile_id: profileId,
    p_allowed: allowed,
  })
  throwOnError(error)
}

export async function getDashboardData(storeId?: string): Promise<DashboardData> {
  const client = requireSupabase()
  const since = new Date()
  since.setDate(since.getDate() - 6)
  since.setHours(0, 0, 0, 0)

  let salesQuery = client
    .from('sales')
    .select('id, receipt_number, total, created_at, cashier_id')
    .gte('created_at', since.toISOString())
    .order('created_at', { ascending: false })
  if (storeId) salesQuery = salesQuery.eq('store_id', storeId)

  const [productsResult, salesResult] = await Promise.all([
    getProducts(storeId),
    salesQuery,
  ])
  throwOnError(salesResult.error)
  const sales = salesResult.data ?? []
  const saleIds = sales.map((sale) => sale.id)
  const itemsResult = saleIds.length
    ? await client.from('sale_items').select('sale_id, product_name, quantity, line_total').in('sale_id', saleIds)
    : { data: [], error: null }
  throwOnError(itemsResult.error)

  const totalsByDay = new Map<string, number>()
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(since)
    date.setDate(since.getDate() + offset)
    totalsByDay.set(date.toISOString().slice(0, 10), 0)
  }
  for (const sale of sales) {
    const day = sale.created_at.slice(0, 10)
    totalsByDay.set(day, (totalsByDay.get(day) ?? 0) + Number(sale.total))
  }

  const topProducts = new Map<string, { qty: number; revenue: number }>()
  for (const item of itemsResult.data ?? []) {
    const current = topProducts.get(item.product_name) ?? { qty: 0, revenue: 0 }
    current.qty += item.quantity
    current.revenue += Number(item.line_total)
    topProducts.set(item.product_name, current)
  }

  return {
    products: productsResult,
    sales: [...totalsByDay.entries()].map(([day, total]) => ({
      day: new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(new Date(`${day}T12:00:00`)),
      total,
    })),
    topProducts: [...topProducts.entries()]
      .map(([name, values]) => ({ name, ...values }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5),
    recentSales: sales.slice(0, 8).map((sale) => ({
      id: sale.id,
      receiptNumber: sale.receipt_number,
      total: Number(sale.total),
      createdAt: sale.created_at,
      cashierId: sale.cashier_id,
    })),
    salesTotal: sales
      .filter((sale) => sale.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10))
      .reduce((sum, sale) => sum + Number(sale.total), 0),
    ticketCount: sales.filter(
      (sale) => sale.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10),
    ).length,
  }
}
