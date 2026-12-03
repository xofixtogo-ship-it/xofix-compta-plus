import os
import uuid
from datetime import date, datetime

import psycopg
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field

DATABASE_URL = os.getenv("DATABASE_URL")
app = FastAPI(title="XOFIX Compta + API", version="1.0.0")


def db():
    if not DATABASE_URL:
        raise HTTPException(500, "DATABASE_URL n'est pas configure")
    return psycopg.connect(DATABASE_URL)


class SaleLine(BaseModel):
    product_id: uuid.UUID
    quantite: float = Field(gt=0)


class SaleCreate(BaseModel):
    client_tx_id: uuid.UUID
    boutique_id: uuid.UUID
    session_caisse_id: uuid.UUID
    client_id: uuid.UUID | None = None
    mode_paiement: str
    montant_paye: float = Field(ge=0)
    lignes: list[SaleLine]
    date_locale: datetime | None = None


@app.get("/api/health")
def health():
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT 1")
    return {"status": "ok", "database": "connected"}


@app.post("/api/sales")
def create_sale(payload: SaleCreate, x_user_id: str = Header(..., alias="X-User-ID")):
    with db() as conn:
        with conn.transaction():
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT id FROM ventes WHERE client_tx_id=%s",
                    (payload.client_tx_id,),
                )
                existing = cur.fetchone()
                if existing:
                    return {"id": str(existing[0]), "deduplicate": True}

                cur.execute(
                    "SELECT id FROM sessions_caisse WHERE id=%s AND boutique_id=%s "
                    "AND fermeture_le IS NULL",
                    (payload.session_caisse_id, payload.boutique_id),
                )
                if not cur.fetchone():
                    raise HTTPException(409, "Session de caisse inexistante ou fermee")

                total_ht = 0
                total_tva = 0
                lines = []
                for line in payload.lignes:
                    cur.execute(
                        "SELECT prix_vente_ht,taux_tva,prix_achat_cmup,nom "
                        "FROM produits WHERE id=%s AND actif=TRUE",
                        (line.product_id,),
                    )
                    product = cur.fetchone()
                    if not product:
                        raise HTTPException(404, "Produit introuvable")
                    prix_ht, taux_tva, cmup, nom = product
                    ht = round(float(prix_ht) * line.quantite, 2)
                    tva = round(ht * float(taux_tva) / 100, 2)
                    total_ht += ht
                    total_tva += tva
                    lines.append((line.product_id, line.quantite, prix_ht, cmup, taux_tva, nom))

                total_ttc = round(total_ht + total_tva, 2)
                paid = round(min(payload.montant_paye, total_ttc), 2)
                statut = "SOLDEE" if paid >= total_ttc else "PARTIEL" if paid > 0 else "CREDIT"

                cur.execute(
                    "INSERT INTO ventes(numero_facture,boutique_id,session_caisse_id,client_id,"
                    "total_ht,total_tva,total_ttc,mode_paiement,statut_paiement,client_tx_id)"
                    "VALUES(NULL,%s,%s,%s,%s,%s,%s,%s,%s,%s)"
                    "RETURNING id",
                    (payload.boutique_id, payload.session_caisse_id, payload.client_id,
                     total_ht, total_tva, total_ttc, payload.mode_paiement, statut, payload.client_tx_id),
                )
                vente_id = cur.fetchone()[0]

                for product_id, quantite, prix_ht, cmup, taux_tva, nom in lines:
                    cur.execute(
                        "INSERT INTO ventes_lignes(vente_id,produit_id,quantite,prix_unitaire,"
                        "cout_revient,taux_tva) VALUES(%s,%s,%s,%s,%s,%s)",
                        (vente_id, product_id, quantite, prix_ht, cmup, taux_tva),
                    )
                    cur.execute(
                        "INSERT INTO stocks_boutiques(boutique_id,produit_id,quantite_disponible)"
                        "VALUES(%s,%s,0) ON CONFLICT(boutique_id,produit_id) DO NOTHING",
                        (payload.boutique_id, product_id),
                    )
                    cur.execute(
                        "UPDATE stocks_boutiques SET quantite_disponible=quantite_disponible-%s,"
                        "maj_le=now() WHERE boutique_id=%s AND produit_id=%s",
                        (quantite, payload.boutique_id, product_id),
                    )
                    cur.execute(
                        "INSERT INTO mouvements_stock(boutique_id,produit_id,type_mouvement,"
                        "quantite,reference_doc,utilisateur_id) "
                        "VALUES(%s,%s,'VENTE',%s,%s,%s)",
                        (payload.boutique_id, product_id, -quantite,
                         str(vente_id), x_user_id),
                    )

                year = payload.date_locale.year if payload.date_locale else date.today().year
                numero = f"FA-{year}-{vente_id.hex[-6:].upper()}"
                cur.execute("UPDATE ventes SET numero_facture=%s WHERE id=%s", (numero, vente_id))

    return {"id": str(vente_id), "numero_facture": numero, "total_ttc": total_ttc,
            "deduplicate": False}


@app.get("/", response_class=HTMLResponse)
def index():
    path = os.path.join(os.path.dirname(__file__), "..", "static", "index.html")
    with open(path, "r", encoding="utf-8") as f:
        return f.read()
