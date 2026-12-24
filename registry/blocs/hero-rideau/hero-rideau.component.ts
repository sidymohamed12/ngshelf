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
  viewChildren,
} from '@angular/core';

export interface ActionRideau {
  readonly libelle: string;
  readonly href: string;
}

let compteur = 0;

/** En haut de page, la photo est entière. */
const REPOS = 0;
const DUREE_MS = 1100;
const RETARD_MS = 55;
const COURBE = 'cubic-bezier(.16, 1, .3, 1)';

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
 * Hero dont la photo est découpée en lames verticales. Elles se posent au chargement et repartent au
 * défilement, dans les deux sens. Sans script, la photo est entière. Mouvement coupé ou réduit : la photo et la
 * phrase suivante se succèdent simplement dans la page.
 */
@Component({
  selector: 'ngs-hero-rideau',
  templateUrl: './hero-rideau.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroRideauComponent {
  readonly lignes = input.required<readonly string[]>();
  readonly image = input.required<string>();
  /** Ce que montre la photo ; vide si elle est décorative. */
  readonly description = input('');
  readonly action = input<ActionRideau | null>(null);
  /** Phrase découverte derrière la photo. */
  readonly suite = input('');
  readonly lames = input(9, { transform: numberAttribute });
  /** Longueur de la section, en hauteurs d'écran : plus elle est grande, plus la scène est lente. */
  readonly longueur = input(2, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-hero-rideau-' + compteur++;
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

  protected readonly rangs = computed(() => Array.from({ length: this.lames() }, (_, i) => i));
  protected readonly entree = afterNextRender(() => this.#entrer());
  private readonly voiles = viewChildren<ElementRef<HTMLElement>>('lame');
  private readonly textes = viewChildren<ElementRef<HTMLElement>>('texte');

  /** `transform` pour l'entrée, `translate` pour la sortie : les deux se cumulent sans se gêner. */
  #entrer(): void {
    if (!mouvementPermis(this.#hote, this.animations())) return;
    const poser = (cible: HTMLElement, depart: string, delay: number): void => {
      cible.animate?.(
        { transform: [`translateY(${depart})`, 'none'] },
        { duration: DUREE_MS, delay, easing: COURBE, fill: 'backwards' },
      );
    };
    this.voiles().forEach(({ nativeElement }, i) =>
      poser(nativeElement, i % 2 ? '101%' : '-101%', i * RETARD_MS),
    );
    const apres = this.lames() * RETARD_MS + DUREE_MS * 0.35;
    this.textes().forEach(({ nativeElement }, i) =>
      poser(nativeElement, '115%', apres + i * RETARD_MS * 2),
    );
  }
}
