# XOFIX Compta + — Version 1.4 (Finale)

Application web multi-boutiques **Offline-first** + **PWA** + **contrôle d’autorisation des entrées de stock**.

## Nouveautés v1.4

- **Permission « Entrée de stock »** contrôlée exclusivement par l’Administrateur
- Sur chaque fiche caissier : bouton Activer / Désactiver (peut être temporaire)
- Les Responsables et l’Admin ont toujours le droit d’entrée de stock
- Si un caissier n’est pas autorisé → écran bloqué clair
- Tout le reste de la v1.3 (offline, PWA, agent, analytics) est conservé

## Comptes de démonstration

| Identifiant     | Mot de passe | Rôle          | Entrée stock |
|-----------------|--------------|---------------|--------------|
| `admin`         | `000000`     | Administrateur | Toujours    |
| `responsable1`  | `123456`     | Responsable   | Toujours    |
| `caissier1`     | `123456`     | Caissier      | **Bloqué** (par défaut) |
| `caissier2`     | `123456`     | Caissier      | **Autorisé** (exemple) |

Connectez-vous en **admin** → section **Comptes** pour activer/désactiver la permission des caissiers.

## Installation & lancement

```bash
npm install
npm run dev
```

## PWA (installation sur téléphone)

- **iPhone** : Safari → Partager → Sur l’écran d’accueil
- **Android** : Chrome → Installer l’application

## Mode hors-ligne

Les ventes et actions autorisées fonctionnent sans Internet.  
File d’attente locale + synchronisation automatique au retour de la connexion.

## Déploiement gratuit

Pousser sur GitHub → importer sur **Vercel** (ou Cloudflare Pages).

---

**XOFIX Compta + v1.4** — Prêt pour le déploiement  
Offline-first • PWA • Contrôle d’autorisation stock • Design haut de gamme
