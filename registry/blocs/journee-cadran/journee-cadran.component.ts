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

export interface MomentCadran {
  /** Heure en `HH:MM`. */
  readonly heure: string;
  readonly titre: string;
  readonly texte: string;
}

let compteur = 0;

const REPOS = 0;
const TRAITS = Array.from({ length: 60 }, (_, rang) => rang);
/** Part d'une étape passée à l'arrêt, avant et après le mouvement des aiguilles. */
const PAUSE = 0.22;

function enMinutes(heure: string): number {
  const [heures = 0, minutes = 0] = heure.split(':').map(Number);
  return heures * 60 + minutes;
}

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
 * Déroulé d'une journée sur une horloge. Mouvement coupé ou réduit : les moments se suivent à plat, sans horloge.
 */
@Component({
  selector: 'ngs-journee-cadran',
  templateUrl: './journee-cadran.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JourneeCadranComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly moments = input.required<readonly MomentCadran[]>();
  protected readonly traits = TRAITS;
  /** Part de 0 à 1 de chaque passage, écrite en CSS. */
  readonly #passages = computed(() => {
    const total = Math.max(this.moments().length - 1, 1);
    return this.moments()
      .slice(1)
      .map(
        (_, rang) => `clamp(0, (var(--p, 0) * ${total} - ${rang + PAUSE}) / ${1 - 2 * PAUSE}, 1)`,
      );
  });
  protected readonly minutes = computed(() => {
    const heures = this.moments().map(({ heure }) => enMinutes(heure));
    const termes = this.#passages().map(
      (part, rang) => `${part} * ${(heures[rang + 1] ?? 0) - (heures[rang] ?? 0)}`,
    );
    return `calc(${[String(heures[0] ?? 0), ...termes].join(' + ')})`;
  });
  protected readonly etapes = computed(() =>
    this.moments().map((moment, rang) => ({
      ...moment,
      entree: this.#passages()[rang - 1] ?? '1',
      sortie: this.#passages()[rang] ?? '0',
    })),
  );
  /** Longueur de la section, en hauteurs d'écran : plus elle est grande, plus la scène est lente. */
  readonly longueur = input(5, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-journee-cadran-' + compteur++;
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
}
