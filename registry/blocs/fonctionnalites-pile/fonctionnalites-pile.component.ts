import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  viewChildren,
} from '@angular/core';

export interface FichePile {
  readonly titre: string;
  readonly texte: string;
  readonly image: string;
  /** Texte alternatif de l'image ; absent si elle est décorative. */
  readonly alt?: string;
}

let compteur = 0;

/** Recul d'une fiche pour chaque fiche posée sur elle. */
const RECUL = 0.045;
/** Une fiche recouverte garde un peu de travers : ses coins dépassent de la pile. */
const TRAVERS_DEG = 1.3;
const ZOOM_IMAGE = 0.16;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Fonctionnalités en grandes fiches qui s'empilent : chacune arrive de travers, se redresse en se posant et
 * repousse les précédentes au fond. Les fiches collent en CSS (`position: sticky`), la page défile
 * normalement. Une fiche plus haute que l'écran n'est jamais collée : on peut toujours la lire en entier.
 * Mouvement coupé ou réduit : une simple liste.
 */
@Component({
  selector: 'ngs-fonctionnalites-pile',
  templateUrl: './fonctionnalites-pile.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FonctionnalitesPileComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Trois à cinq fiches. */
  readonly fiches = input.required<readonly FichePile[]>();
  /** Inclinaison d'une fiche qui arrive, en degrés. */
  readonly inclinaison = input(7, { transform: numberAttribute });
  /** false : une simple liste (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-fonctionnalites-pile-' + compteur++;
  /** Vrai quand les fiches collent et s'empilent. */
  protected readonly empile = signal(false);

  private readonly places = viewChildren<ElementRef<HTMLElement>>('place');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  #image = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const demarre = signal(false);
    afterNextRender(() => {
      demarre.set(true);
      const document = this.#hote.ownerDocument;
      const suivre = (): void => this.#demander();
      const mesurer = (): void => this.#installer();
      // En capture : le bloc suit aussi un conteneur défilant, pas seulement la page.
      document.addEventListener('scroll', suivre, { capture: true, passive: true });
      document.defaultView?.addEventListener('resize', mesurer, { passive: true });
      destroyRef.onDestroy(() => {
        document.removeEventListener('scroll', suivre, { capture: true });
        document.defaultView?.removeEventListener('resize', mesurer);
      });
    });
    destroyRef.onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) cancelAnimationFrame(this.#image);
    });
    effect(() => {
      this.fiches();
      this.inclinaison();
      this.animations();
      this.places();
      if (demarre()) this.#installer();
    });
  }

  #installer(): void {
    const ecran = this.#hote.ownerDocument.defaultView?.innerHeight ?? 0;
    const tient = this.places().every(({ nativeElement }) => nativeElement.offsetHeight < ecran);
    this.empile.set(tient && mouvementPermis(this.#hote, this.animations()));
    this.#demander();
  }

  #demander(): void {
    if (this.#image || typeof requestAnimationFrame !== 'function') return;
    this.#image = requestAnimationFrame(() => {
      this.#image = 0;
      this.#poser();
    });
  }

  #poser(): void {
    const places = this.places().map((place) => place.nativeElement);
    const empile = this.empile();
    const ecran = this.#hote.ownerDocument.defaultView?.innerHeight || 1;
    // Les lectures d'abord, les écritures ensuite.
    const arrivees = places.map((place) => {
      const collage = Number.parseFloat(getComputedStyle(place).top) || 0;
      const reste = (place.getBoundingClientRect().top - collage) / ecran;
      return empile ? Math.min(1, Math.max(0, reste)) : 0;
    });
    places.forEach((place, i) => {
      const cote = i % 2 ? -1 : 1;
      const arrivee = i ? (arrivees[i] ?? 0) : 0;
      const dessus = empile ? arrivees.slice(i + 1).reduce((somme, a) => somme + 1 - a, 0) : 0;
      const angle = cote * (arrivee * this.inclinaison() - Math.min(1, dessus) * TRAVERS_DEG);
      place.style.setProperty('--angle', `${angle.toFixed(2)}deg`);
      place.style.setProperty('--recul', (1 - dessus * RECUL).toFixed(4));
      place.style.setProperty('--zoom', (1 + arrivee * ZOOM_IMAGE).toFixed(4));
    });
  }
}
