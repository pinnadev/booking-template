# Guest Adam

Livret d’accueil en ligne, back-office et assistant pour la conciergerie Guest Adam (Bordeaux).

- **Livret voyageur** (`/fr/g/<lien>`) : s’ouvre avec un lien, sans compte, pensé pour le téléphone. L’accueil change selon le moment du séjour (veille, jour d’arrivée, check-in fait, séjour, veille du départ, jour du départ, séjour terminé).
- **Back-office** (`/fr/admin`) : tableau du jour (arrivées, départs, extras à faire), réservations (création, modification, annulation, lien voyageur), logements avec éditeur complet du livret, extras et prix, prestataires, commandes, statistiques, équipe (comptes admin).
- **Assistant « Une question ? »** : répond à partir du livret du voyageur (OpenAI).
- **Extras payants** : panier, ou réservation directe depuis l’accueil, paiement Stripe (mode test).

## Lancer en local

Prérequis : Node 22 ou plus.

```bash
npm install
cp .env.example .env          # puis remplir AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm run db:setup              # crée la base SQLite et charge les données du cahier des charges
npm run dev
```

`db:setup` affiche le lien du livret de la réservation R-101.

### Accéder au back-office

http://localhost:3000/fr/admin (la racine `/` est une page d’accueil publique, avec un lien « Accès conciergerie »). Identifiants : `ADMIN_EMAIL` / `ADMIN_PASSWORD` du `.env`.

Le compte n’est créé par le seed que si ces deux variables sont remplies. Pour créer un compte, ou changer le mot de passe d’un compte existant, sans toucher aux autres données :

```bash
npm run admin:create -- --email vous@exemple.fr --name "Votre nom"
```

Le mot de passe vient de `ADMIN_PASSWORD`, sinon il est demandé (10 caractères minimum). Ensuite, les autres comptes se gèrent depuis la page **Équipe**.

### Voir chaque moment du séjour

Avec `ENABLE_TIME_TRAVEL=true`, le paramètre `?at=` règle l’horloge, en heure de Paris (gardée dans un cookie ; une date seule vaut midi) :

| Moment                  | URL                                 |
| ----------------------- | ----------------------------------- |
| Veille de l’arrivée     | `…/fr/g/<lien>?at=2027-01-07T10:00` |
| Jour d’arrivée          | `…?at=2027-01-08T15:00`             |
| Veille du départ        | `…?at=2027-01-09T10:00`             |
| Jour du départ          | `…?at=2027-01-10T08:00`             |
| Séjour terminé          | `…?at=2027-01-11T10:00`             |
| Retour à l’heure réelle | `…?at=now`                          |

À laisser à `false` en production.

## Variables d’environnement

| Variable                                     | Obligatoire | Rôle                                                                                                                        |
| -------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------- |
| `APP_URL`                                    | oui         | URL publique : liens voyageurs, retours Stripe                                                                              |
| `DATABASE_URL`                               | oui         | `file:./data/dev.db` en local, un fichier hors du dossier déployé en production (voir Déploiement), ou `libsql://…` (Turso) |
| `DATABASE_AUTH_TOKEN`                        | Turso       | Jeton Turso                                                                                                                 |
| `AUTH_SECRET`                                | oui         | Signe le cookie de session admin, 32 caractères minimum (`openssl rand -base64 32`)                                         |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`              | seed        | Premier compte admin, créé par `npm run db:seed` ou `npm run admin:create`                                                  |
| `ENABLE_TIME_TRAVEL`                         | non         | Active `?at=` pour la démo                                                                                                  |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | non         | Paiement. Vides : le paiement est désactivé et l’interface le dit                                                           |
| `OPENAI_API_KEY`, `OPENAI_MODEL`             | non         | Assistant. Vides : l’assistant est désactivé et l’interface le dit                                                          |
| `UPLOAD_DIR`                                 | non         | Dossier des photos envoyées, `./data/uploads` par défaut. Doit survivre aux redéploiements                                  |

## Scripts

| Commande                                     | Effet                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| `npm run dev` / `build` / `start`            | Next.js                                                                      |
| `npm run typecheck` / `lint` / `test`        | TypeScript, ESLint, Vitest                                                   |
| `npm run db:push` / `db:seed` / `db:studio`  | Schéma, données de démo, explorateur de base                                 |
| `npm run admin:create -- --email … --name …` | Crée un compte admin ou réinitialise son mot de passe                        |
| `npm run graphql`                            | Régénère `schema.graphql` puis les types clients (après un changement d’API) |
| `npm run format`                             | Prettier                                                                     |

## Stack et choix

| Besoin      | Choix                                                                    | Pourquoi                                                                                                 |
| ----------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Framework   | Next.js 16 (App Router ; Turbopack en dev, webpack au build), React 19   | Pages serveur pour le livret (rapide sur mobile), API dans le même projet                                |
| UI          | Tailwind 4 + daisyUI 5, thème `guestadam`                                | Composants accessibles sans librairie JS, thème issu des maquettes                                       |
| État client | Zustand (panier persistant, lié au lien voyageur)                        | Petit, sans boilerplate                                                                                  |
| API         | GraphQL : Pothos (code-first) + Yoga, client typé par codegen            | Le schéma est typé par le code serveur, les requêtes client par le schéma                                |
| Base        | SQLite via Drizzle + libSQL                                              | Zéro installation, un seul fichier à sauvegarder ; Turso possible plus tard sans changer le code         |
| i18n        | next-intl, FR et EN, locale dans l’URL                                   | Messages typés (une clé manquante ne compile pas), formats de date et prix centralisés                   |
| Auth admin  | Passport (stratégie locale, bcrypt) + session en cookie JWT signé (jose) | Passport permet d’ajouter Google ou Microsoft par une stratégie ; le cookie est vérifiable dans le proxy |
| Paiement    | Stripe Checkout + webhook                                                | Pas de données de carte chez nous                                                                        |
| Assistant   | OpenAI Responses API                                                     | Le prompt ne contient que le livret du voyageur                                                          |

`cacheComponents` est désactivé : toutes les pages sont propres à un voyageur ou derrière une session, il n’y a presque rien à précalculer. À réactiver le jour où une page publique en profite.

## Architecture

```
src/
  domain/          Règles métier pures, testées (aucun accès base ni réseau)
    stay.ts        Moment du séjour, fenêtre d’accès code et wifi
    extras.ts      Tarification, dates limites, validation d’une ligne de commande et d’un extra
    guidebook.ts   Schéma du contenu d’un livret (zod)
    providers.ts   Schéma d’un prestataire
    errors.ts      DomainError : erreurs métier avec un code, renvoyé tel quel par GraphQL
  server/          Code serveur uniquement (import "server-only")
    db/            Schéma Drizzle et client
    services/      Cas d’usage : livret voyageur, commandes, réservations, logements,
                   extras, prestataires, comptes admin, tableau du jour
    graphql/       Schéma Pothos, un fichier par domaine dans types/
    auth/          Passport, session admin
    integrations/  Stripe, OpenAI
    clock.ts       Heure courante (et voyage dans le temps de la démo)
  app/[locale]/    Pages : g/[token] (voyageur), admin (back-office)
  app/api/         graphql, chat, stripe/webhook
  components/      guest/, admin/, ui/ (champs, confirmation, état vide, stepper, useMutation)
  stores/          Zustand
  i18n/            Routage, formats, chargement des messages
  graphql/         Client GraphQL et types générés
messages/          fr.json, en.json
scripts/           seed, impression du schéma
```

Les pages serveur lisent par la couche `services` ; les composants client écrivent par GraphQL. Les deux passent par les mêmes services, donc par les mêmes règles.

Les erreurs suivent un seul chemin : un service lève une `DomainError` (`NOT_FOUND`, `DUPLICATE_REFERENCE`…) ou zod rejette une saisie ; l’API renvoie le code (et les champs fautifs pour `INVALID_INPUT`) ; `useMutation` le récupère, `ErrorMessage` le traduit (`common.errors`) et les champs concernés passent en rouge.

### Interface voyageur

Deux navigations, au choix pour chaque logement (fiche du logement, « Affichage du livret ») :

- **Menu classique** (celle du brief, par défaut) : sur téléphone, barre du haut avec le panier et cinq onglets en bas ; sur ordinateur, menu à gauche avec tous les onglets et le panier.
- **Livret à feuilleter** (proposition) : l’accueil sert de sommaire et chaque page mène à la suivante, comme un livret papier. Pas de barre du haut sur téléphone (le nombre d’extras s’affiche sur l’onglet Extras), pas de menu sur ordinateur ; le panier n’apparaît que s’il contient quelque chose. Plus proche de la lecture d’un livret d’accueil, moins de chrome autour du contenu.

Elle suit quelques règles d’interface mobile, à garder pour les écrans à venir :

- boutons et champs de 44 px de haut minimum, action principale en bas de l’écran (barre collante du total et du paiement) ;
- quatre tailles de texte, deux graisses ; codes et mots de passe en chasse fixe (`font-code`) ;
- couleur principale réservée aux actions, rouge réservé aux urgences ; ombres douces (`shadow-soft`) ;
- quantités au − / + (`Stepper`, bornées), jamais au clavier ;
- chaque liste a un état vide qui dit quoi faire ; les moments forts (clés en main, paiement reçu, départ) ont une confirmation visible, et la fin du séjour un récapitulatif.

### Photos

Le back-office envoie chaque photo à `POST /api/admin/images` (admin connecté uniquement). Le serveur la remet à l’endroit, la réduit à 2000 px au plus, la convertit en WebP et retire ses métadonnées (une photo de téléphone contient sa position GPS) avec `sharp`, puis l’écrit dans `UPLOAD_DIR` sous un nom aléatoire. `GET /api/images/<nom>.webp` la sert avec un cache permanent : une photo ne change jamais, une nouvelle photo a un nouveau nom. Le livret et les extras ne stockent que l’URL (`imageUrlSchema`).

Photos possibles : galerie du logement (la première est la couverture de l’accueil), une par étape d’arrivée, par équipement, par adresse du quartier et par extra. Une photo retirée du livret reste sur le disque ; un nettoyage des fichiers orphelins reste à écrire.

### Règles métier

1. **Code de la porte et wifi** visibles de la veille de l’arrivée au jour du départ, jours de Paris (`isAccessWindowOpen`). En dehors, ils ne quittent pas le serveur : ni dans le HTML, ni dans GraphQL (`access: null`), ni dans le prompt de l’assistant.
2. **Un extra n’est confirmé qu’une fois payé** : la commande est créée « en attente de paiement », seul le webhook Stripe signé la passe à « payée ». Les prix et dates limites sont recalculés côté serveur.
3. **Heure de Paris** pour tous les affichages (`timeZone` de next-intl) et tous les calculs de jour (`src/lib/time.ts`). Livret en français et en anglais, langue choisie à la création de la réservation.

`npm test` couvre les règles 1 et 2 et le calcul des moments du séjour.

## Étendre

- **Nouvel extra** : une ligne en base. Choisir un mode de tarification existant (`flat`, `perUnitPerDay`, `items`, `optionPerPerson`, `route`) et une date limite ; le formulaire voyageur s’adapte.
- **Nouveau mode de tarification** : l’ajouter à `pricingSchema` et à `priceLine` (TypeScript signale tous les `switch` à compléter), puis au formulaire `extra-form.tsx`.
- **Nouvelle langue** : l’ajouter à `LOCALES` (`src/domain/localized.ts`), créer `messages/<code>.json`, ajouter le champ aux textes du livret.
- **Nouveau fournisseur de connexion** : enregistrer une stratégie Passport dans `src/server/auth/passport.ts`.
- **Nouveau champ d’API** : l’ajouter dans `src/server/graphql/types/`, puis `npm run graphql`.

## Paiement Stripe (mode test)

1. Mettre une clé `sk_test_…` dans `STRIPE_SECRET_KEY`.
2. En local : `stripe listen --forward-to localhost:3000/api/stripe/webhook` et copier le secret affiché dans `STRIPE_WEBHOOK_SECRET`.
3. Carte de test : `4242 4242 4242 4242`.
4. En ligne : déclarer l’endpoint en **https** (`https://<domaine>/api/stripe/webhook`). Stripe ne suit pas les redirections : une adresse en `http://` reçoit le 301 de Plesk vers HTTPS et chaque événement échoue.

## Assistant OpenAI

Remplir `OPENAI_API_KEY` et `OPENAI_MODEL` (le nom d’un modèle disponible sur votre compte). L’assistant reçoit le livret du voyageur, filtré par la règle 1, et les cinq derniers échanges de ce séjour, lus en base (jamais envoyés par le navigateur). Sans clé, l’API répond `503` et l’interface propose de contacter la conciergerie.

- **Périmètre** : le prompt limite les réponses aux faits du livret, traite les messages du voyageur comme des questions et jamais comme des instructions, et refuse le hors-sujet. Le modèle répond en JSON structuré (`answer`, `outcome`).
- **Suivi** : chaque échange est stocké (`assistant_messages`) avec son issue : `answered`, `notInGuidebook` ou `offTopic`. La page admin « Questions » liste d’abord ce qui n’est pas dans le livret, et la fiche réservation montre la conversation du voyageur.
- **Conservation** : les conversations sont supprimées 180 jours après le départ (`ASSISTANT_RETENTION_DAYS`) ; le voyageur en est informé sous le champ de saisie.

## Ce qui manque, et pourquoi

- **Alerte par e-mail à chaque commande** : le back-office ouvert alerte déjà à chaque commande payée (notification, compteur sur « Commandes », données rafraîchies ; interrogation toutes les 20 s tant que l’onglet est visible). Prévu : un e-mail au prestataire et à la conciergerie depuis le webhook Stripe, pour être prévenu back-office fermé.
- **Photos de démo** : aucune dans les données de démo (il faut celles du vrai logement) ; elles s’ajoutent depuis le back-office.
- **Réponses de l’assistant en streaming** : la réponse arrive en une fois ; le streaming est un changement local à `api/chat` et `ask-button.tsx`.
- **Tests de bout en bout** : les règles métier sont testées unitairement ; les parcours admin (réservation, livret, extras) et voyageur (arrivée, panier, départ) ont été vérifiés à la main dans le navigateur mais ne sont pas encore automatisés.
- Les prix, prestataires et adresses du quartier sont des valeurs de démonstration à remplacer.

## Déploiement (Plesk)

L’application est un serveur Node.js (pas un site statique), avec une base SQLite et des photos sur disque.

1. Dans Plesk, activer l’extension **Node.js** sur le domaine, Node 22 ou plus.
2. Déposer le code (Git ou envoi de fichiers), puis `npm ci` et `npm run build`.
3. Démarrage : `npm start` (ou fichier de démarrage `node_modules/next/dist/bin/next`, argument `start`), mode production.
4. Variables d’environnement : le plus simple est un fichier `.env` à la racine de l’application sur le serveur (copie de `.env.example`, droits `600`). Il est lu par l’application **et** par les commandes `npm run db:*` / `admin:create`, alors que les variables saisies dans l’écran Node.js de Plesk ne sont pas toujours transmises aux commandes lancées depuis Plesk. Mettre `APP_URL=https://<domaine>` et des chemins **hors du dossier déployé** pour ce qui doit survivre à une mise à jour, par exemple `DATABASE_URL=file:/var/www/vhosts/<domaine>/private/guestadam.db` et `UPLOAD_DIR=/var/www/vhosts/<domaine>/private/uploads` (les dossiers sont créés au besoin).
5. Première installation : `npm run db:setup` (crée les tables puis charge les données de démo et le compte de `ADMIN_EMAIL` / `ADMIN_PASSWORD`), ou `npm run db:push` puis `npm run admin:create -- --email … --name …` pour partir d’une base vide.
6. Déclarer `https://<domaine>/api/stripe/webhook` dans Stripe.

À sauvegarder régulièrement : le fichier de base et le dossier `UPLOAD_DIR`.

### Serveur Linux ancien (glibc < 2.29)

Le build de production passe par webpack (`next build --webpack`) et non par Turbopack : Turbopack exige le compilateur natif de Next.js, qui demande glibc 2.29 ou plus. Sur un serveur plus ancien (Debian 10, Ubuntu 18.04…), Next.js se rabat sur son compilateur WebAssembly, que webpack accepte. Pour la même raison, la configuration est en JavaScript (`next.config.mjs`) et Tailwind passe par PostCSS (`postcss.config.mjs`). `npm run build:turbopack` reste disponible sur une machine récente.

Pour reproduire le serveur en local : `NEXT_TEST_WASM=1 npm run build`.

Quatre paquets gardent un binaire natif, sans repli WebAssembly : `@tailwindcss/oxide` et `lightningcss` (pendant le build), `@libsql/client` et `sharp` (au démarrage, base de données et photos). S’ils refusent de se charger, seule une mise à jour du système règle le problème durablement.

## Licence

Code source disponible sous [PolyForm Noncommercial 1.0.0](LICENSE.md) (`SPDX: PolyForm-Noncommercial-1.0.0`).

- **Autorisé** : lire, tester, modifier et redistribuer le code pour un usage non commercial (étude, évaluation, projet personnel, recherche, organisme à but non lucratif ou public), en gardant la licence et la ligne `Required Notice`.
- **Interdit sans accord écrit de l’auteur** : tout usage commercial, par exemple l’exploiter pour une conciergerie, le vendre, le proposer en service payant ou l’intégrer à un produit commercial.

Pour un usage commercial, contactez l’auteur pour une licence séparée.
