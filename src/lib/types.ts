export type Role = 'caissier' | 'responsable' | 'admin'

export interface User {
  id: string
  name: string
  role: Role
  boutiqueId?: string
  boutiqueName?: string
  canStockEntry?: boolean
}

export interface Product {
  id: string
  name: string
  secondaryName?: string
  price: number
  stock: number
  description?: string
  image?: string
  barcode?: string
  boutiqueId?: string
  storeId: string
  active?: boolean
}

export interface SaleInput {
  items: { id: string; qty: number }[]
  discount: number
  idempotencyKey: string
}
