# 0030 — Chargement et navigation perçus : splash, vignettes, transitions

## Statut

accepté (2026-12-22, demande de Sidy). Amende l'ADR 0028 (décisions 7 et 8).

## Contexte

Mesuré le 2026-12-22 (Chrome headless, 1440 × 900, `npm start` et build de production) : la page est peinte entre 0,05 et 0,23 s, mais le splash la cache jusqu'à 2,85 s, à chaque rechargement du document.

## Décisions

1. **Splash une fois par onglet.** `public/theme-init.js` laisse la marque `ngs_splash` dans `sessionStorage` ; aux chargements suivants il pose `data-splash="vu"` sur `<html>` et le splash est masqué avant le premier rendu. La marque ne contient aucune donnée du visiteur et disparaît avec l'onglet.
2. **Pas de splash en développement** : `SplashService` le retire dès le démarrage de l'application (`SPLASH_JOUE`, faux avec `isDevMode()`). Pour le voir, servir le build de production dans un nouvel onglet.

## Conséquences

- Le premier chargement d'un onglet garde la scène complète (2,3 s et la sortie) : l'ADR 0028 reste valable pour lui.
