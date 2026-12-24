import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  signal,
} from '@angular/core';

export interface LogoRelais {
  readonly nom: string;
  /** Dessin d'une seule couleur (SVG), teinté par le thème. */
  readonly image: string;
}

let compteur = 0;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Logos qui se relaient dans une grille. Le bouton arrête le relais ; il s'arrête aussi quand l'onglet est
 * caché ou la section hors de l'écran. Mouvement coupé ou réduit : tous les logos sont montrés ensemble.
 */
@Component({
  selector: 'ngs-logos-relais',
  templateUrl: './logos-relais.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogosRelaisComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly logos = input.required<readonly LogoRelais[]>();
  readonly places = input(6, { transform: numberAttribute });
  /** Temps entre deux relais, en millisecondes. */
  readonly intervalle = input(2600, { transform: numberAttribute });
  /** Vrai quand le relais est arrêté, à liaison bidirectionnelle `[(pause)]`. */
  readonly pause = model(false);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-logos-relais-' + compteur++;
  protected readonly fige = signal(false);
  /** Logos répartis en équipes, une équipe à l'écran à la fois. */
  protected readonly equipes = computed(() => {
    const taille = Math.max(1, this.places());
    const total = Math.ceil(this.logos().length / taille);
    return Array.from({ length: total }, (_, i) =>
      this.logos().slice(i * taille, (i + 1) * taille),
    );
  });
  readonly #etat = signal({ ici: 0, sorti: -1 });

  constructor() {
    const hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const document = inject(DOCUMENT);
    const pret = signal(false);
    const visible = signal(true);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      pret.set(true);
      if (typeof IntersectionObserver === 'undefined') return;
      const observateur = new IntersectionObserver((entrees) =>
        visible.set(entrees.some((entree) => entree.isIntersecting)),
      );
      observateur.observe(hote);
      destroyRef.onDestroy(() => observateur.disconnect());
    });
    effect((nettoyer) => {
      const animations = this.animations();
      const total = this.equipes().length;
      this.#etat.set({ ici: 0, sorti: -1 });
      if (!pret()) return;
      const permis = mouvementPermis(hote, animations);
      this.fige.set(!permis);
      if (!permis || this.pause() || !visible() || total < 2) return;
      const minuterie = setInterval(() => {
        if (document.hidden) return;
        this.#etat.update(({ ici }) => ({ ici: (ici + 1) % total, sorti: ici }));
      }, this.intervalle());
      nettoyer(() => clearInterval(minuterie));
    });
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    const { ici, sorti } = this.#etat();
    if (rang === ici) return 'ici';
    return rang === sorti ? 'sorti' : 'attente';
  }
}
