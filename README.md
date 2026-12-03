# XOFIX Compta +

Base cloud prête pour Neon/Vercel, avec PWA existante adaptée au déploiement.

## Installation locale

```powershell
cd xofix-compta-plus
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Configurez `DATABASE_URL`, puis appliquez le schéma avec `psql`.

```powershell
psql "$env:DATABASE_URL" -f schema.sql
psql "$env:DATABASE_URL" -f seed.sql
uvicorn api.index:app --reload --port 8000
```

## Déploiement Vercel

1. Connectez-vous avec `vercel login`.
2. Créez/importez une base Neon et copiez sa chaîne `DATABASE_URL`.
3. Ajoutez les variables dans Vercel.
4. Déployez avec `vercel --prod`.

## Variables

- `DATABASE_URL` : chaîne PostgreSQL Neon avec `sslmode=require`
- `SESSION_SECRET` : secret pour les sessions
- `APP_ORIGIN` : URL publique
- `CLOUDINARY_*` : identifiants médias optionnels
