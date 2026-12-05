# XOFIX Compta + — configuration du backend

L’application utilise Supabase pour l’authentification et les données. Les identifiants de démonstration et les données fictives ont été supprimés.

## Fonctions raccordées

- Connexion par adresse e-mail et mot de passe Supabase.
- Réinitialisation du mot de passe par e-mail avec choix d’un nouveau mot de passe d’au moins 12 caractères.
- Catalogue des produits et archivage sans effacer l’historique.
- Entrées de stock contrôlées par le serveur et journalisées.
- Caisse avec contrôle transactionnel du stock, reçu et déduction en une transaction.
- Permissions d’entrée de stock des caissiers, protégées côté base et auditées.
- Tableau de bord calculé à partir des ventes réelles.

Une connexion Internet est requise pour se connecter et enregistrer une vente. Les ventes hors-ligne ne sont pas mises en file d’attente : le navigateur ne prétend donc pas les synchroniser.

## Créer et initialiser Supabase

1. Créez un projet Supabase sur [supabase.com](https://supabase.com/) avec le forfait gratuit. Gardez les paramètres de la base privés.
2. Dans **SQL Editor**, exécutez le fichier `supabase/migrations/202612050001_initial_schema.sql`.
3. Dans **Authentication → Users**, créez votre utilisateur administrateur avec votre adresse e-mail et un mot de passe fort. Confirmez l’adresse si Supabase le demande.
4. Dans **SQL Editor**, créez votre première boutique :

   ```sql
   insert into public.stores (name, address)
   values ('Boutique principale', null)
   returning id, name;
   ```

5. Créez le profil administrateur correspondant à l’utilisateur Auth. Remplacez l’adresse par celle utilisée à l’étape 3 :

   ```sql
   insert into public.profiles (id, email, full_name, role, store_id)
   select id, email, 'Administrateur', 'admin', null
   from auth.users
   where lower(email) = lower('VOTRE_ADRESSE_EMAIL');
   ```

6. Pour chaque employé, créez d’abord son compte dans **Authentication → Users**, puis son profil. Utilisez l’identifiant retourné par `select id, name from public.stores;` :

   ```sql
   insert into public.profiles (id, email, full_name, role, store_id, can_stock_entry)
   select id, email, 'Nom de l’employé', 'caissier', 'UUID_DE_LA_BOUTIQUE', false
   from auth.users
   where lower(email) = lower('EMAIL_DE_L_EMPLOYE');
   ```

   Les rôles acceptés sont `admin`, `responsable` et `caissier`. Seul l’administrateur n’a pas de boutique associée. Un responsable peut administrer les produits de sa boutique. Pour autoriser un caissier à entrer du stock, activez ensuite sa permission dans **Comptes & permissions**.

## Configurer l’application

Dans **Project Settings → API** de Supabase, copiez le Project URL et la clé publique **anon** (ou **publishable**). Ce sont les seuls paramètres Supabase à utiliser dans le navigateur.

Pour le développement local, copiez `.env.example` vers `.env.local` et renseignez :

```env
VITE_SUPABASE_URL=https://VOTRE_PROJET.supabase.co
VITE_SUPABASE_ANON_KEY=VOTRE_CLE_PUBLIQUE
```

Puis lancez :

```bash
npm install
npm run dev
```

Pour Vercel, ajoutez ces deux variables dans **Project → Settings → Environment Variables** pour l’environnement Production, puis redéployez. Ne mettez jamais une clé `service_role`, un mot de passe de base de données ou un secret Supabase dans le code, GitHub ou une variable `VITE_*`.

Dans **Authentication → URL Configuration** de Supabase, définissez la Site URL sur le domaine de production et ajoutez ce domaine aux Redirect URLs autorisées. Le lien « Mot de passe oublié ? » revient sur le domaine depuis lequel la demande a été faite.

## Comptes et sécurité

- La création des comptes se fait dans Supabase Auth ; le profil et le rôle sont ajoutés dans `public.profiles`. La création de comptes employés dans l’interface n’est pas encore disponible.
- Depuis l’écran de connexion, utilisez « Mot de passe oublié ? » puis le lien reçu par e-mail pour choisir votre mot de passe. Ne partagez jamais ce lien de récupération.
- Les données sont protégées par Row Level Security. Les utilisateurs ne voient que leur boutique ; l’administrateur a accès aux boutiques de ce projet.
- Les ventes sont créées par une fonction SQL transactionnelle : prix et stock sont relus côté serveur, le stock ne peut pas devenir négatif et une clé d’idempotence empêche les doubles ventes lors d’une nouvelle tentative.
- L’application est destinée à une entreprise dans un projet Supabase dédié. N’ajoutez pas plusieurs entreprises au même projet.

## Fonctions non activées

Les modules **Comptabilité**, **Gestion des boutiques**, **Audit complet**, **Alertes/notifications**, l’impression de facture, la gestion des retours et la synchronisation hors-ligne ne constituent pas encore des fonctions métier complètes. Ne les utilisez pas pour la comptabilité réglementaire ou pour remplacer les procédures de caisse existantes.
