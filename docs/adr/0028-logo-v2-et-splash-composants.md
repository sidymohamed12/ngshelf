# 0028 — Logo v2 (mot « shelf » dans le dessin) et splash « les composants se rangent »

## Statut

accepté (2026-12-04, décisions de Sidy). Remplace le logo avec pieds de l'ADR 0006 (décision 4), la marque « logo + texte Shelf » (décision 6) et la forme du splash (décision 7). L'ADR 0030 l'avait limité à une fois par onglet ; l'**ADR 0033** le rejoue à chaque chargement du document. Le reste de l'ADR 0006 (préfixe `ngs`, couleurs option B, mode sombre du logo) et les ADR 0005, 0009 et 0011 restent valables.

## Contexte

Dans le logo précédent, la planche orange et ses équerres se lisaient comme un banc, et « shelf » n'apparaissait que dans un texte à côté. Sidy veut un logo simple, mémorable, où « shelf » se voit, et un splash qui illustre vraiment le site : des composants Angular rangés, à prendre.

## Décisions

1. **Logo horizontal** (`ngshelf-logo` dans le sprite) : la tuile « ng » penchée contre le mot « shelf » (le « l » en orange), posés sur une fine planche orange. Plus d'équerres. Rapport 3,76 : 1 (`viewBox="-30 -271.1 1140.5 303.1"`). Utilisé dans l'en-tête et le menu mobile.
2. **Logo empilé** (`ngshelf-logo-empile`) : la tuile « ng » penchée sur une première étagère, le mot « shelf » sur la seconde. Rapport 1,27 : 1. Utilisé dans le pied de page.
3. **Marque sans texte** : `MarqueComponent` n'affiche plus « Shelf » à côté du logo (il est dans le dessin) ; entrée `variante` (`horizontale` ou `empilee`). Le nom accessible reste porté par l'élément `.ngs-brand`.
4. **Couleurs** : tokens `--logo-tuile` (tuile et mot), `--logo-etagere` (planche et « l ») et nouveau `--logo-lettre` (lettres « ng » dans la tuile : blanc en clair, `#111113` en sombre). Les lettres sont des tracés (Inter Black converti), aucune police à charger.
5. **Favicon** : la tuile « ng » penchée sur sa planche (carré). `favicon.svg` (clair et sombre par `prefers-color-scheme`), `favicon.ico` (16, 32 et 48), `apple-touch-icon.png` (180), `icon-192.png` et `icon-512.png` sur fond blanc. Les logos autonomes sont dans `public/logo/` (clair et sombre, horizontal et empilé).
6. **Splash** : scène en SVG en ligne et `@keyframes` CSS, sans GSAP ni script d'amorçage (ADR 0009). La planche se trace du centre, puis une carte, un toggle, un bouton, la tuile « n » et la tuile « g » tombent dessus avec écrasement à l'impact ; le toggle bascule (la piste devient orange), un curseur presse le bouton, le mot « shelf » monte lettre par lettre, puis la tuile « g » est sortie de son emplacement (contour en pointillés laissé en place : on prend un composant). Fond blanc en clair, bleu nuit `#191f42` en sombre.
7. **Durées** : scène jouée en 2,1 s, **minimum affiché 2,3 s** depuis le début du chargement (`DUREE_MINIMALE_SPLASH_MS`), sortie par `clip-path` en 500 ms, **filet CSS à 3,6 s**. Ces valeurs remplacent 600 ms / 1,2 s de l'ADR 0006 : la scène a besoin de temps pour se lire.
8. **Retrait** : `SplashService` (`src/app/core/splash/`) attend `ApplicationRef.whenStable()` (hydratation) et la durée minimale, puis ajoute `is-sortie` et retire l'élément. Mouvement réduit : splash masqué en CSS et retiré sans sortie. `<noscript>` le masque aussi. Toujours premier chargement d'un document seulement.

## Conséquences

- **À mesurer** : le splash plus long recule la découverte du site de 1,1 s environ par rapport à l'ADR 0006. Contrôler le LCP mobile et Lighthouse (≥ 90) sur l'accueil ; si le budget ne tient pas, ramener `DUREE_MINIMALE_SPLASH_MS` à 1,6 s ou passer à l'option 2 de l'ADR 0005 (splash non masquant).
- Le contenu prérendu reste dans le HTML sous le splash : aucun contenu n'est caché aux robots ni sans JavaScript.
- Les images `ngshelf-og.png` et les noms `ngshelf-clair.svg` / `ngshelf-sombre.svg` de l'ADR 0006 ne sont pas régénérés ici : l'image sociale reste à refaire avec `public/logo/ngshelf-empile-clair.svg`.
