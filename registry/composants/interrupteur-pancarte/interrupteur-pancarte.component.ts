import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

const PAS_S = 1 / 240;
const RETARD_MAX_S = 0.05;
/** Ressorts : le retournement, puis le balancement au bout du fil (raideur et amorti par seconde). */
const TOUR = { raideur: 90, amorti: 9 };
const FIL = { raideur: 62, amorti: 2.6 };
/** Élan donné au fil par un retournement, en degrés par seconde. */
const ELAN = 95;
const REPOS = 0.08;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Interrupteur natif (`role="switch"`) en forme de pancarte. Mouvement coupé ou réduit : elle change de face d'un
 * coup.
 */
@Component({
  selector: 'ngs-interrupteur-pancarte',
  templateUrl: './interrupteur-pancarte.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InterrupteurPancarteComponent {
  readonly libelle = input.required<string>();
  readonly texteActif = input('Ouvert');
  readonly texteInactif = input('Fermé');
  readonly elan = input(100, { transform: numberAttribute });
  /** Vrai quand il est allumé, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(false);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #fenetre = inject(DOCUMENT).defaultView;
  private readonly racine = viewChild.required<ElementRef<HTMLElement>>('racine');
  #tour = 0;
  #vitesseTour = 0;
  #fil = 0;
  #vitesseFil = 0;
  #cible = 0;
  #image = 0;
  #dernier = 0;

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    let premier = true;
    effect(() => {
      const cible = this.actif() ? 0 : 180;
      if (!pret()) return;
      untracked(() => this.#viser(cible, premier));
      premier = false;
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.#image) this.#fenetre?.cancelAnimationFrame(this.#image);
    });
  }

  #viser(cible: number, direct: boolean): void {
    this.#cible = cible;
    if (direct || !mouvementPermis(this.#hote, this.animations())) {
      this.#fenetre?.cancelAnimationFrame(this.#image);
      this.#image = 0;
      [this.#tour, this.#vitesseTour, this.#fil, this.#vitesseFil] = [cible, 0, 0, 0];
      return this.#peindre();
    }
    this.#vitesseFil += ((ELAN * this.elan()) / 100) * (cible ? -1 : 1);
    if (this.#image) return;
    this.#dernier = 0;
    this.#suivre();
  }

  #suivre(): void {
    this.#image = this.#fenetre?.requestAnimationFrame((instant) => this.#avancer(instant)) ?? 0;
  }

  #avancer(instant: number): void {
    let reste = Math.min(
      this.#dernier ? (instant - this.#dernier) / 1000 : PAS_S * 4,
      RETARD_MAX_S,
    );
    this.#dernier = instant;
    for (; reste > 0; reste -= PAS_S) {
      this.#vitesseTour +=
        (TOUR.raideur * (this.#cible - this.#tour) - TOUR.amorti * this.#vitesseTour) * PAS_S;
      this.#tour += this.#vitesseTour * PAS_S;
      this.#vitesseFil += (-FIL.raideur * this.#fil - FIL.amorti * this.#vitesseFil) * PAS_S;
      this.#fil += this.#vitesseFil * PAS_S;
    }
    const ecarts = [
      this.#cible - this.#tour,
      this.#vitesseTour / 10,
      this.#fil,
      this.#vitesseFil / 10,
    ];
    const arrive = ecarts.every((ecart) => Math.abs(ecart) < REPOS);
    if (arrive)
      [this.#tour, this.#fil, this.#vitesseTour, this.#vitesseFil] = [this.#cible, 0, 0, 0];
    this.#peindre();
    this.#image = 0;
    if (!arrive) this.#suivre();
  }

  #peindre(): void {
    const { style } = this.racine().nativeElement;
    style.setProperty('--tour', `${this.#tour.toFixed(2)}deg`);
    style.setProperty('--fil', `${this.#fil.toFixed(2)}deg`);
  }
}
