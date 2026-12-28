# Lampas .ai

Site de [lampasai.com](https://lampasai.com) : présentation, formations data (Power BI, Git, Linux) et entraînement aux certifications Power BI et Snowflake.

React, TypeScript, Vite et Tailwind, avec Supabase pour les comptes, la base de données et les fonctions serveur. Le site est hébergé sur GitHub Pages.

## Démarrer

```bash
npm install
cp .env.example .env   # puis remplir les valeurs
npm run dev
```

| Commande | Rôle |
|---|---|
| `npm run dev` | Site en local |
| `npm run build` | Vérification TypeScript, build et pages lues par Google |
| `npm run lint` | Contrôle du code |
| `npm test` | Tests automatiques du quiz |
| `npm run preview` | Affiche le dernier build |

Chaque push sur `main` met le site en ligne (`.github/workflows/deploy.yml`).

## Dossiers

```
src/
  pages/        une page par adresse, admin/ pour l'administration
  components/   éléments d'interface, dont quiz/, course/, assessment/ et admin/
  hooks/        hooks React
  context/      session de l'utilisateur
  i18n/         textes français et anglais
  lib/          accès à la base et fonctions communes
  data/         formations, guides, textes de référencement
  assets/       images et polices importées par le code
public/         fichiers servis tels quels
scripts/        génération des pages, publication des formations, tests de sécurité
supabase/
  functions/    fonctions serveur
  migrations/   évolutions de la base, numérotées dans l'ordre
  seed-data/    banques de questions, jamais envoyées au navigateur
  tests/        tests de sécurité SQL
docs/           notes techniques
```

## À savoir

- Après une modification de `src/data/courses`, `labs` ou `en` : `node scripts/publish-courses.mjs`, puis la même commande avec `--check`.
- Activer les contrôles avant commit : `git config core.hooksPath .githooks`.
- Paiement : [docs/paiement-gumroad-stripe.md](docs/paiement-gumroad-stripe.md).
