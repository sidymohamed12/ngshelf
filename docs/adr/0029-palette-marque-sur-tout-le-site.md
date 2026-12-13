# 0029 — Palette de la marque étendue à tout le site

## Statut

accepté (2026-12-04, décision de Sidy). Lève la restriction de l'ADR 0006 (« bleu nuit et orange uniquement pour logo, splash, favicon, image sociale »). Le contrat de tokens des ressources (`--ngs-*`, ADR 0007) n'est pas touché : les composants publiés restent neutres.

## Décisions

1. **Bleu nuit `#191f42`** : texte, structure, actions secondaires, focus. `--color-ink-950` prend cette valeur ; toute l'échelle d'encre est teintée bleu nuit (`ink-50` `#f5f6fa` à `ink-900` `#131736`). Fond de page toujours blanc.
2. **Orange `#fd6437`** : accent rare. Rôle fort unique : l'action principale (`.ngs-btn`, étiquette marine dessus : 5,36:1 ; le blanc n'en ferait que 3,0:1) et la sélection de texte. Survol `#ff7f58`. Jamais de texte orange sur blanc (nouveaux tokens `--color-accent`, `--color-accent-hover`, `--color-on-accent`, `--color-accent-soft`).
3. **Familles** (repérage uniquement, jamais seul : icône et libellé les portent aussi) : Composants marine `#191f42`, Blocs indigo `#3d4fb0`, Templates ardoise `#5b6a8a`, Designs orange brûlé `#c2410c`, chacune avec un fond doux. Les noms de primitives (`--color-vert-600`…) sont conservés pour ne pas casser les classes et les tests ; seules les valeurs changent.
4. **Mode sombre** composé à part : fond `#0e1230`, surfaces `#161b3c` puis `#1f2550`, texte `#eceef8`, orange inchangé (6,15:1 sur le fond). Familles éclaircies (`#d4d9f5`, `#8f9dff`, `#9aa8c6`, `#ff9b80`). Le fond sombre du splash suit le même `#0e1230`.
5. **Code** : blocs en bleu nuit profond, mots-clés en orange clair.
6. **Ombres et voile** teintés bleu nuit (`rgb(25 31 66 / …)`).

## Contrastes vérifiés (WCAG 2.x)

Marine sur blanc 15,96:1 · texte atténué `#565c7a` 6,55:1 · indigo 7,13:1 · ardoise 5,42:1 · orange brûlé 5,18:1 · marine sur orange 5,36:1 · sombre : texte 15,81:1, atténué 7,80:1, orange 6,15:1, bordure forte 4,73:1. Information grisée (`--color-text-faint`) 3,19:1 en clair : jamais seule.

## Conséquences

- La page de design system et `DESIGN.md` (hors dépôt front) sont à resynchroniser avec `tokens.css`, seule source des valeurs.
- Le bouton principal est désormais orange : un seul bouton plein par écran, les autres en contour ou fantôme.
