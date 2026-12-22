import {
  ApplicationRef,
  DOCUMENT,
  InjectionToken,
  Service,
  afterNextRender,
  inject,
  isDevMode,
} from '@angular/core';

/** Identifiant de l'élément du splash, posé dans `src/index.html`. */
export const ID_SPLASH = 'splash';

/**
 * Durée minimale d'affichage, mesurée depuis le début du chargement du document : le temps de jouer
 * la scène (étagère, composants qui tombent, mot « shelf ») avant de découvrir le site.
 * Le filet CSS de `index.html` (3,6 s) le retire seul si ce service ne le fait pas.
 */
export const DUREE_MINIMALE_SPLASH_MS = 2300;

/** Durée de la sortie (clip-path), la même que dans `index.html`. */
export const DUREE_SORTIE_SPLASH_MS = 520;

const CLASSE_SORTIE = 'is-sortie';

/** Posé sur <html> par `public/theme-init.js` quand le splash a déjà été joué dans cet onglet. */
export const ATTRIBUT_SPLASH_VU = 'data-splash';

/** Faux en développement (`ng serve`) : le splash y est retiré dès que l'application démarre. */
export const SPLASH_JOUE = new InjectionToken<boolean>('SPLASH_JOUE', {
  factory: () => !isDevMode(),
});

/**
 * Retire le splash du premier chargement d'un document (ADR 0005, 0006, 0028 et 0030).
 * Pas de script d'amorçage : le markup et les animations vivent dans `index.html`, ce service attend
 * seulement la stabilité de l'application (donc l'hydratation) et la durée minimale, puis lance la sortie
 * et supprime l'élément. Déjà joué dans l'onglet, ou en développement : supprimé tout de suite. Les navigations suivantes sont des navigations du router : le splash n'existe plus.
 */
@Service()
export class SplashService {
  readonly #document = inject(DOCUMENT);
  readonly #application = inject(ApplicationRef);
  readonly #joue = inject(SPLASH_JOUE);

  constructor() {
    // Navigateur seulement : le prérendu garde le splash dans le HTML, il n'a rien à retirer.
    afterNextRender(() => void this.retirer());
  }

  async retirer(): Promise<void> {
    const splash = this.#document.getElementById(ID_SPLASH);
    if (!splash) return;
    if (!this.#joue || this.#document.documentElement.hasAttribute(ATTRIBUT_SPLASH_VU)) {
      splash.remove();
      return;
    }
    await this.#application.whenStable();
    const vue = this.#document.defaultView;
    const ecoule = vue?.performance.now() ?? DUREE_MINIMALE_SPLASH_MS;
    const reste = Math.max(0, DUREE_MINIMALE_SPLASH_MS - ecoule);
    await new Promise<void>((fin) => setTimeout(fin, reste));
    const mouvementReduit = vue?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false;
    if (mouvementReduit) {
      splash.remove();
      return;
    }
    splash.classList.add(CLASSE_SORTIE);
    setTimeout(() => splash.remove(), DUREE_SORTIE_SPLASH_MS);
  }
}
