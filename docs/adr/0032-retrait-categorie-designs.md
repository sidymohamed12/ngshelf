# 0032 — Retrait de la catégorie « Designs » du catalogue

## Statut

accepté (2026-12-22, demande de Sidy). Amende l'ADR 0004 (taxonomie et routes).

## Contexte

Les trois designs (Planche, Fleuve, Latérite) n'avaient ni fiche, ni aperçu, ni type : leurs cases ne montraient qu'une icône et ne menaient nulle part.

## Décisions

1. **Trois catégories** : composant, bloc, template. La page `/designs`, ses liens (header, méga-menu, menu mobile, pied de page), son filtre, ses résultats de recherche, son panneau d'accueil et sa tuile « À propos » sont supprimés.
2. **Les valeurs restent, en interne.** `registry/designs/` est conservé : les aperçus, le `tokens.css` livré et les démonstrations de l'accueil et de « À propos » en dépendent. Il est toujours validé, mais n'entre plus dans les index ni dans les compteurs.
3. Dans l'interface, ces habillages s'appellent des « thèmes ».

## Conséquences

- Toute ressource du catalogue a un type et une fiche : `EntreeIndex.type` n'est plus facultatif.
- `/designs` répond par la page 404 ; `?c=designs` est ignoré par le catalogue.
- La maquette (`design/maquette/`) garde l'ancienne catégorie.
