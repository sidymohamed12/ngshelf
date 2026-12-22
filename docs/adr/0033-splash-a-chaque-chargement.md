# 0033 — Splash joué à chaque chargement du document

## Statut

accepté (2026-12-22, demande de Sidy). Annule les décisions 1 et 2 de l'ADR 0030 ; le reste de cet ADR et l'ADR 0028 restent valables.

## Contexte

L'ADR 0030 ne jouait le splash qu'une fois par onglet (marque dans `sessionStorage`) et jamais en développement. Il était donc invisible avec `npm start` et après une actualisation. Sidy veut le voir toujours au premier chargement.

## Décisions

1. Le splash est joué à chaque chargement du document : arrivée sur le site, actualisation, nouvel onglet, en développement comme en production.
2. Les navigations internes (router) ne le rejouent pas.
3. La marque `ngs_splash` et l'attribut `data-splash` sont supprimés : plus rien n'est écrit dans `sessionStorage`.
4. Il reste masqué avec `prefers-reduced-motion: reduce` et sans JavaScript (ADR 0011 et 0028).

## Conséquences

- Chaque actualisation cache de nouveau la page pendant environ 2,8 s (2,3 s de scène et 0,5 s de sortie), y compris au rechargement automatique de `npm start`.
