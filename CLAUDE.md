# Dreep

Un seul code, deux usages : **site internet** et **application Windows** (le site est installable comme application depuis Chrome/Edge, c'est une PWA). Destiné à de nombreux utilisateurs, pas seulement à son créateur.

## Règles du projet

- **Copilote, pas robot** : l'application ne se connecte jamais à Vinted et n'automatise rien sur leur site. Elle prépare le travail, l'utilisateur copie-colle lui-même (Vinted n'a pas d'API publique pour les vendeurs et interdit l'automatisation).
- Le créateur est débutant : expliquer simplement, demander avant tout choix technique important, ne pas imposer d'installation compliquée.
- Interface et textes en français.
- Pas de dépendances npm tant que ce n'est pas indispensable (le lancement doit rester `node server.js`).
- La clé d'API reste côté serveur, jamais dans le navigateur.

## Structure

- `server.js` : serveur (site + routes `/api/...`), aucune dépendance
- `ai.js` : appels à l'IA et consignes. Deux fournisseurs reconnus d'après la clé : Gemini (`AIza...`, offre gratuite, modèle `gemini-3.5-flash-lite`) ou Claude (`sk-ant-...`)
- `public/vinted-data.js` : toutes les listes (catégories, marques, couleurs, tailles...), partagées par le site et le serveur. Pour ajouter une marque ou une catégorie, c'est le seul fichier à modifier. Les listes sont reconstituées de mémoire, Vinted n'en publie pas de version officielle.
- `public/` : le site (`index.html`, `styles.css`, `app.js`), `manifest.webmanifest` + `sw.js` + icônes pour l'installation comme appli
- `data/` : réglages locaux (clé d'API en test), ne jamais partager

Pour changer le **style** : `public/styles.css`. Pour changer les **fonctionnalités** : `public/index.html` + `public/app.js` (interface) et `ai.js` (IA).

## Fonctionnalités

1. Annonces : formulaire à listes de choix (catégories Vinted en cascade, marques, tailles selon la catégorie, couleurs, état, matière) ; dès qu'il y a des photos, l'IA propose des valeurs dans des cases « Suggéré » (jamais sans photo, et seulement des valeurs des listes) ; puis génération du titre, de la description, etc. (fait)
2. Messages : trois réponses proposées à un message d'acheteur (fait)
3. Stock et marge, enregistrés dans le navigateur (fait)
4. Retouche photo IA (à faire)
5. Comptes, abonnements et hébergement en ligne (à faire)

## Identité visuelle

- Nom : **Dreep**. Couleur principale : vert clair (#8fe0b0) avec un fond en dégradé vers le blanc. Couleur d'accent : jaune doux (#ffe27a), utilisé pour les deux « e » du logo.
- Logo : badge rond, lettres arrondies style bulle (police Fredoka), blanches sauf les deux « e ». Fichier `public/logo.svg` (les icônes PNG en sont tirées).
- Toutes les couleurs sont des variables en haut de `public/styles.css`.
