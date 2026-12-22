# 0030 — Chargement et navigation perçus : splash, vignettes, transitions

## Statut

accepté (2026-12-22, demande de Sidy). Amende l'ADR 0028 (décisions 7 et 8), l'ADR 0015 (décision 3) et l'ADR 0011 (durée du morph).

**Amendé par l'ADR 0033** : les décisions 1 et 2 (splash une fois par onglet, absent en développement) sont annulées.

## Contexte

Mesuré le 2026-12-22 (Chrome headless, 1440 × 900, `npm start` et build de production) : la page est peinte entre 0,05 et 0,23 s, mais le splash la cache jusqu'à 2,85 s, à chaque rechargement du document. En local, chaque case télécharge 5,7 Mo (application Angular non optimisée) : trois secondes de défilement du catalogue font 392 requêtes et 120 Mo.

## Décisions

1. **Splash une fois par onglet.** `public/theme-init.js` laisse la marque `ngs_splash` dans `sessionStorage` ; aux chargements suivants il pose `data-splash="vu"` sur `<html>` et le splash est masqué avant le premier rendu. La marque ne contient aucune donnée du visiteur et disparaît avec l'onglet.
2. **Pas de splash en développement** : `SplashService` le retire dès le démarrage de l'application (`SPLASH_JOUE`, faux avec `isDevMode()`). Pour le voir, servir le build de production dans un nouvel onglet.
3. **Aperçus optimisés en local.** `npm start` sert l'application d'aperçus avec la configuration `local` (scripts et styles minifiés) : 5,7 Mo par case deviennent 2,3 Mo, dont 1,5 Mo de sourcemap que Vite ajoute toujours. `APERCUS_DEV=1` rend la version de développement.
4. **Vignettes en réserve.** Une case prête qui sort de l'écran garde son iframe ; la plus ancienne cède sa place quand une case visible en a besoin. Le plafond de 12 vignettes (ADR 0017) ne change pas. Un aperçu que le visiteur manipule, en chargement ou en échec est arrêté comme avant. Un aperçu en échec ne réessaie qu'en revenant à l'écran.
5. **Transitions de page courtes.** Sortie 100 ms, entrée 200 ms sans décalage, morph case ↔ fiche 250 ms (au lieu de 180, 300 + 60 et 480 ms). La nouvelle page est dans le DOM en 20 à 70 ms : presque toute l'attente d'un clic venait de l'animation, pendant laquelle la page ne répond pas. La maquette (`design/maquette/`) garde les anciennes durées.

## Conséquences

- Jusqu'à 12 iframes restent en mémoire (environ 150 Mo selon l'ADR 0017) même quand moins de cases sont visibles. Leurs minuteries tournent encore hors écran.
- Quitter la page du catalogue détruit toujours ses cases : le retour les recharge.
- Le premier chargement d'un onglet garde la scène complète (2,3 s et la sortie) : l'ADR 0028 reste valable pour lui.
