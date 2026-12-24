# 0034 — Navigation et pieds de page dans les composants

## Statut

accepté (2026-12-24, demande de Sidy). Amende l'ADR 0004 (taxonomie).

## Contexte

Les barres de navigation étaient réparties entre deux types : « Navbar » dans les blocs et « Barre de navigation » dans les composants. Les pieds de page étaient des blocs.

## Décisions

1. **Tout ce qui sert à naviguer est un composant** : barres de navigation, barres latérales, navigation mobile, fil d'Ariane, liens, pieds de page. Les blocs sont les autres sections d'une page.
2. Le type `navbar` disparaît ; ses ressources rejoignent `barre-navigation`. Le type `footer` passe dans les composants. Le type `liens` est ajouté (listes de liens, sommaires).
3. Les anciennes adresses (`/blocs/navbar/*`, `/blocs/footer/*`) sont redirigées en 301 par `public/_redirects`, lu par Cloudflare et par Netlify.

## Conséquences

- Les dossiers des six ressources concernées passent de `registry/blocs/` à `registry/composants/`.
- Un filtre enregistré avec `?type=navbar` est ignoré.
