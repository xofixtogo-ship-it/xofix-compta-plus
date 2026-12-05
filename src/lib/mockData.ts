export type Role = 'caissier' | 'responsable' | 'admin'

export interface User {
  id: string
  name: string
  role: Role
  boutiqueId?: string
  boutiqueName?: string
  avatar?: string
  /** Permission to perform stock entries — only relevant for caissiers, controlled by Admin */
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
  boutiqueId: string
}

export const MOCK_USERS: Record<string, { password: string; user: User }> = {
  admin: {
    password: '000000',
    user: {
      id: 'u1',
      name: 'Administrateur',
      role: 'admin',
    }
  },
  caissier1: {
    password: '123456',
    user: {
      id: 'u2',
      name: 'Afi Koffi',
      role: 'caissier',
      boutiqueId: 'b1',
      boutiqueName: 'Boutique Plateau',
      canStockEntry: false   // par défaut désactivé
    }
  },
  caissier2: {
    password: '123456',
    user: {
      id: 'u4',
      name: 'Kodjo Amegavi',
      role: 'caissier',
      boutiqueId: 'b1',
      boutiqueName: 'Boutique Plateau',
      canStockEntry: true    // exemple autorisé
    }
  },
  responsable1: {
    password: '123456',
    user: {
      id: 'u3',
      name: 'Komi Mensah',
      role: 'responsable',
      boutiqueId: 'b1',
      boutiqueName: 'Boutique Plateau'
    }
  }
}

export const MOCK_PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: 'Huile végétale 1L',
    secondaryName: 'Huile de palme raffinée',
    price: 2500,
    stock: 48,
    description: 'Huile végétale de qualité pour la cuisine quotidienne. Idéale pour la friture et les sauces.',
    barcode: '6123456789012',
    boutiqueId: 'b1'
  },
  {
    id: 'p2',
    name: 'Riz parfumé 5kg',
    secondaryName: 'Riz basmati premium',
    price: 8500,
    stock: 22,
    description: 'Riz long grain parfumé, parfait pour les plats traditionnels et le riz sauté.',
    barcode: '6123456789013',
    boutiqueId: 'b1'
  },
  {
    id: 'p3',
    name: 'Savon de Marseille 200g',
    secondaryName: 'Savon naturel',
    price: 1200,
    stock: 5,
    description: 'Savon traditionnel à l’huile d’olive. Nettoie en douceur sans agresser la peau.',
    barcode: '6123456789014',
    boutiqueId: 'b1'
  },
  {
    id: 'p4',
    name: 'Sucre en morceaux 1kg',
    secondaryName: 'Sucre blanc cristallisé',
    price: 1800,
    stock: 0,
    description: 'Sucre blanc de qualité pour le thé, le café et la pâtisserie.',
    barcode: '6123456789015',
    boutiqueId: 'b1'
  },
  {
    id: 'p5',
    name: 'Lait en poudre 400g',
    secondaryName: 'Lait entier enrichi',
    price: 3200,
    stock: 15,
    description: 'Lait en poudre enrichi en vitamines. Idéal pour les enfants et le petit-déjeuner.',
    barcode: '6123456789016',
    boutiqueId: 'b1'
  },
  {
    id: 'p6',
    name: 'Tomate concentrée 70g',
    secondaryName: 'Double concentré',
    price: 450,
    stock: 120,
    description: 'Double concentré de tomate pour sauces et ragoûts. Goût intense et authentique.',
    barcode: '6123456789017',
    boutiqueId: 'b1'
  }
]

export const MOCK_SALES_DATA = [
  { day: 'Lun', ventes: 125000 },
  { day: 'Mar', ventes: 98000 },
  { day: 'Mer', ventes: 142000 },
  { day: 'Jeu', ventes: 110000 },
  { day: 'Ven', ventes: 168000 },
  { day: 'Sam', ventes: 195000 },
  { day: 'Dim', ventes: 87000 },
]

export const TOP_PRODUCTS = [
  { name: 'Huile végétale 1L', qty: 86, ca: 215000 },
  { name: 'Riz parfumé 5kg', qty: 34, ca: 289000 },
  { name: 'Lait en poudre 400g', qty: 52, ca: 166400 },
  { name: 'Tomate concentrée', qty: 210, ca: 94500 },
  { name: 'Savon de Marseille', qty: 41, ca: 49200 },
]

/** Liste des caissiers pour l’écran Admin (gestion des permissions) */
export const MOCK_CAISSIERS = [
  { id: 'u2', name: 'Afi Koffi', boutique: 'Boutique Plateau', canStockEntry: false, phone: '90 11 22 33' },
  { id: 'u4', name: 'Kodjo Amegavi', boutique: 'Boutique Plateau', canStockEntry: true, phone: '90 44 55 66' },
  { id: 'u5', name: 'Akouvi Mensah', boutique: 'Boutique Adidogomé', canStockEntry: false, phone: '91 22 33 44' },
]
