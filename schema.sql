CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS boutiques (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), code TEXT UNIQUE NOT NULL, nom TEXT NOT NULL,
  adresse TEXT, telephone TEXT, devise TEXT NOT NULL DEFAULT 'XOF', actif BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS utilisateurs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), nom TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  mot_de_passe_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('CAISSIER','COMPTABLE','RESPONSABLE')),
  boutique_id UUID REFERENCES boutiques(id), actif BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS produits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), sku TEXT UNIQUE NOT NULL, code_barres TEXT,
  nom TEXT NOT NULL, categorie TEXT, prix_achat_cmup NUMERIC(14,2) NOT NULL DEFAULT 0,
  prix_vente_ht NUMERIC(14,2) NOT NULL, taux_tva NUMERIC(5,2) NOT NULL DEFAULT 18,
  seuil_alerte NUMERIC(14,3) NOT NULL DEFAULT 0, image_url TEXT, actif BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS stocks_boutiques (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), boutique_id UUID NOT NULL REFERENCES boutiques(id),
  produit_id UUID NOT NULL REFERENCES produits(id), quantite_disponible NUMERIC(14,3) NOT NULL DEFAULT 0,
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE (boutique_id, produit_id)
);
CREATE TABLE IF NOT EXISTS mouvements_stock (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), boutique_id UUID NOT NULL REFERENCES boutiques(id),
  produit_id UUID NOT NULL REFERENCES produits(id), type_mouvement TEXT NOT NULL,
  quantite NUMERIC(14,3) NOT NULL, reference_doc TEXT, utilisateur_id UUID REFERENCES utilisateurs(id),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), type_tiers TEXT NOT NULL CHECK (type_tiers IN ('CLIENT','FOURNISSEUR')),
  nom TEXT NOT NULL, telephone TEXT, email TEXT, nif TEXT, plafond_credit NUMERIC(14,2) NOT NULL DEFAULT 0,
  solde_compte NUMERIC(14,2) NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions_caisse (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), boutique_id UUID NOT NULL REFERENCES boutiques(id),
  caissier_id UUID NOT NULL REFERENCES utilisateurs(id), ouverture_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  fond_initial NUMERIC(14,2) NOT NULL DEFAULT 0, fermeture_le TIMESTAMPTZ,
  montant_theorique NUMERIC(14,2), montant_reel NUMERIC(14,2), ecart NUMERIC(14,2),
  CHECK (fermeture_le IS NULL OR fermeture_le >= ouverture_le)
);
CREATE TABLE IF NOT EXISTS proformas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), numero_proforma TEXT UNIQUE NOT NULL,
  boutique_id UUID NOT NULL REFERENCES boutiques(id), client_id UUID REFERENCES tiers(id),
  caissier_id UUID NOT NULL REFERENCES utilisateurs(id), statut TEXT NOT NULL DEFAULT 'EN_ATTENTE',
  total_ht NUMERIC(14,2) NOT NULL DEFAULT 0, total_tva NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_ttc NUMERIC(14,2) NOT NULL DEFAULT 0, validite_le TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS ventes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), numero_facture TEXT UNIQUE,
  boutique_id UUID NOT NULL REFERENCES boutiques(id), session_caisse_id UUID REFERENCES sessions_caisse(id),
  client_id UUID REFERENCES tiers(id), proforma_id UUID REFERENCES proformas(id),
  total_ht NUMERIC(14,2) NOT NULL, total_tva NUMERIC(14,2) NOT NULL, total_ttc NUMERIC(14,2) NOT NULL,
  mode_paiement TEXT NOT NULL, statut_paiement TEXT NOT NULL, cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  client_tx_id UUID UNIQUE
);
CREATE TABLE IF NOT EXISTS ventes_lignes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), vente_id UUID NOT NULL REFERENCES ventes(id) ON DELETE CASCADE,
  produit_id UUID NOT NULL REFERENCES produits(id), quantite NUMERIC(14,3) NOT NULL,
  prix_unitaire NUMERIC(14,2) NOT NULL, cout_revient NUMERIC(14,2) NOT NULL,
  taux_tva NUMERIC(5,2) NOT NULL
);
CREATE TABLE IF NOT EXISTS plan_comptable (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), numero_compte TEXT UNIQUE NOT NULL,
  intitule TEXT NOT NULL, classe SMALLINT NOT NULL CHECK (classe BETWEEN 1 AND 8),
  type_compte TEXT, lettrable BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS journaux_comptables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), code_journal TEXT UNIQUE NOT NULL,
  libelle TEXT NOT NULL, type_journal TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS periodes_comptables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), debut DATE NOT NULL, fin DATE NOT NULL,
  statut TEXT NOT NULL DEFAULT 'OUVERT', UNIQUE(debut, fin)
);
CREATE TABLE IF NOT EXISTS ecritures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), journal_id UUID NOT NULL REFERENCES journaux_comptables(id),
  boutique_id UUID NOT NULL REFERENCES boutiques(id), date_ecriture DATE NOT NULL,
  numero_piece TEXT NOT NULL, libelle TEXT NOT NULL, statut TEXT NOT NULL DEFAULT 'BROUILLON',
  periode_id UUID REFERENCES periodes_comptables(id), vente_id UUID REFERENCES ventes(id)
);
CREATE TABLE IF NOT EXISTS ecritures_lignes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), ecriture_id UUID NOT NULL REFERENCES ecritures(id) ON DELETE CASCADE,
  compte_id UUID NOT NULL REFERENCES plan_comptable(id), tiers_id UUID REFERENCES tiers(id),
  debit NUMERIC(14,2) NOT NULL DEFAULT 0, credit NUMERIC(14,2) NOT NULL DEFAULT 0,
  code_lettrage TEXT, CHECK (debit >= 0 AND credit >= 0)
);
CREATE TABLE IF NOT EXISTS journal_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), utilisateur_id UUID REFERENCES utilisateurs(id),
  action TEXT NOT NULL, entite TEXT, entite_id UUID, details JSONB, cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_stock_boutique ON stocks_boutiques(boutique_id, produit_id);
CREATE INDEX IF NOT EXISTS idx_ventes_boutique_date ON ventes(boutique_id, cree_le);
CREATE INDEX IF NOT EXISTS idx_ecritures_piece_date ON ecritures(numero_piece, date_ecriture);
