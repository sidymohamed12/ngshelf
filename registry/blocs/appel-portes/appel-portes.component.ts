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
  numberAttribute,
  signal,
} from '@angular/core';

let compteur = 0;

const REPOS = 0.6;

/** Part du chemin restant parcourue à chaque image : la molette devient fluide. */
const LISSAGE = 0.16;
/** Écart sous lequel la scène est arrivée : le calcul s'arrête. */
const ARRET = 0.0004;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

function borner(valeur: number): number {
  return Math.min(Math.max(valeur, 0), 1);
}

/**
 * Appel à l'action derrière deux portes. Quand le lien reçoit le focus, la page défile jusqu'à l'ouverture.
 * Mouvement coupé ou réduit : les portes n'existent pas.
 */
@Component({
  selector: 'ngs-appel-portes',
  templateUrl: './appel-portes.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppelPortesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly gauche = input.required<string>();
  readonly droite = input.required<string>();
  readonly texte = input('');
  readonly image = input.required<string>();
  readonly action = input.required<string>();
  readonly lien = input('/');
  /** Longueur de la section, en hauteurs d'écran : plus elle est grande, plus la scène est lente. */
  readonly longueur = input(3, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-appel-portes-' + compteur++;
  /** Mouvement coupé ou réduit : la section est posée à plat, sans scène épinglée. */
  protected readonly fige = signal(false);

  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #image = 0;
  #avancement = -1;

  constructor() {
    const pret = signal(false);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const suivre = (): void => this.#suivre();
      const ajuster = (): void => {
        this.#suivre();
      };
      // En capture : la scène suit aussi un conteneur défilant, pas seulement la page.
      this.#fenetre?.addEventListener('scroll', suivre, { capture: true, passive: true });
      this.#fenetre?.addEventListener('resize', ajuster, { passive: true });
      destroyRef.onDestroy(() => {
        this.#fenetre?.removeEventListener('scroll', suivre, { capture: true });
        this.#fenetre?.removeEventListener('resize', ajuster);
        if (this.#image) this.#fenetre?.cancelAnimationFrame(this.#image);
      });
      ajuster();
      pret.set(true);
    });
    effect(() => {
      const animations = this.animations();
      if (!pret()) return;
      this.fige.set(!mouvementPermis(this.#hote, animations));
      this.#suivre();
    });
  }

  #suivre(): void {
    this.#image ||= this.#fenetre?.requestAnimationFrame(() => this.#avancer()) ?? 0;
  }

  /** Pose `--p`, l'avancement de 0 à 1 dans la section ; tout le reste est du CSS. */
  #avancer(): void {
    this.#image = 0;
    const { top, height } = this.#hote.getBoundingClientRect();
    const course = height - (this.#fenetre?.innerHeight ?? 0);
    const cible = this.fige() || course <= 0 ? REPOS : borner(-top / course);
    const reste = cible - this.#avancement;
    const arrive = this.#avancement < 0 || this.fige() || Math.abs(reste) < ARRET;
    this.#avancement = arrive ? cible : this.#avancement + reste * LISSAGE;
    this.#hote.style.setProperty('--p', this.#avancement.toFixed(4));
    if (!arrive) this.#suivre();
  }

  /** Les deux mots ont la même taille : celle que permet le plus long. */
  protected readonly lettres = computed(() => Math.max(this.gauche().length, this.droite().length));

  /** Le lien visé au clavier doit être visible : portes ouvertes. */
  protected ouvrir(): void {
    if (this.fige() || Math.abs(this.#avancement - REPOS) < 0.18) return;
    const { top, height } = this.#hote.getBoundingClientRect();
    const course = height - (this.#fenetre?.innerHeight ?? 0);
    this.#fenetre?.scrollBy?.({ top: top + course * REPOS, behavior: 'instant' });
  }
}
