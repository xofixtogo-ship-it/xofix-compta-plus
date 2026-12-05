export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Table<Row, Insert, Update = Partial<Insert>> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export interface Database {
  public: {
    Tables: {
      stores: Table<
        { id: string; name: string; address: string | null; created_at: string },
        { id?: string; name: string; address?: string | null; created_at?: string }
      >
      profiles: Table<
        {
          id: string
          email: string
          full_name: string
          role: 'caissier' | 'responsable' | 'admin'
          store_id: string | null
          can_stock_entry: boolean
          active: boolean
          phone: string | null
          created_at: string
        },
        {
          id: string
          email: string
          full_name: string
          role: 'caissier' | 'responsable' | 'admin'
          store_id?: string | null
          can_stock_entry?: boolean
          active?: boolean
          phone?: string | null
          created_at?: string
        }
      >
      products: Table<
        {
          id: string
          store_id: string
          name: string
          secondary_name: string | null
          price: number
          stock: number
          description: string | null
          barcode: string | null
          active: boolean
          created_at: string
          updated_at: string
        },
        {
          id?: string
          store_id: string
          name: string
          secondary_name?: string | null
          price: number
          description?: string | null
          barcode?: string | null
          active?: boolean
          created_at?: string
          updated_at?: string
        }
      >
      sales: Table<
        {
          id: string
          receipt_number: number
          idempotency_key: string
          store_id: string
          cashier_id: string
          subtotal: number
          discount: number
          total: number
          created_at: string
        },
        never
      >
      sale_items: Table<
        {
          id: string
          sale_id: string
          product_id: string | null
          product_name: string
          quantity: number
          unit_price: number
          line_total: number
        },
        never
      >
      stock_movements: Table<
        {
          id: string
          store_id: string
          product_id: string | null
          actor_id: string
          kind: 'entry' | 'sale'
          quantity: number
          note: string | null
          sale_id: string | null
          created_at: string
        },
        never
      >
      audit_log: Table<
        {
          id: number
          actor_id: string | null
          store_id: string | null
          action: string
          details: Json
          created_at: string
        },
        never
      >
    }
    Views: Record<string, never>
    Functions: {
      create_sale: {
        Args: { p_items: Json; p_discount?: number; p_idempotency_key?: string }
        Returns: { sale_id: string; receipt_number: number; total: number }[]
      }
      add_stock: {
        Args: { p_product_id: string; p_quantity: number; p_note?: string | null }
        Returns: number
      }
      set_stock_permission: {
        Args: { p_profile_id: string; p_allowed: boolean }
        Returns: undefined
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
