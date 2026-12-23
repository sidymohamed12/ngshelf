import {
  ChangeDetectionStrategy,
  Component,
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
  untracked,
  viewChild,
} from '@angular/core';

let compteur = 0;

const PAS_S = 1 / 240;
const RETARD_MAX_S = 0.05;
const RAIDEUR = 60;
const AMORTI = 13;
const RAIDEUR_ANGLE = 190;
const AMORTI_ANGLE = 10;
/** Degrés pris par la bulle pour chaque largeur de barre parcourue en une seconde. */
const PENCHE = 34;
const ANGLE_MAX = 32;
const REPOS = 0.0004;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Barre de progression dont la bulle avance sur un ressort et penche avec la vitesse. La valeur est portée
 * par un `progressbar` nommé, à jour sans attendre le mouvement. Mouvement coupé ou réduit : la barre et la
 * bulle sautent à la valeur.
 */
@Component({
  selector: 'ngs-chargement-bulle',
  templateUrl: './chargement-bulle.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChargementBulleComponent {
  /** Ce qui se charge. */
  readonly libelle = input.required<string>();
  /** Progression, de 0 à 100. */
  readonly valeur = input(0, { transform: numberAttribute });
  /** Texte affiché à 100 %. */
  readonly termine = input('Terminé');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-chargement-bulle-' + compteur++;
  protected readonly part = computed(() => Math.min(100, Math.max(0, this.valeur())) / 100);
  protected readonly pourcent = computed(() => Math.round(this.part() * 100));
  protected readonly plein = computed(() => this.part() === 1);
  /** Nombre montré par la bulle, qui suit la barre. */
  protected readonly affiche = signal(0);

  private readonly racine = viewChild.required<ElementRef<HTMLElement>>('racine');
  #x = 0;
  #vitesse = 0;
  #angle = 0;
  #rotation = 0;
  #image = 0;
  #dernier = 0;
  #reste = 0;

  constructor() {
    const demarre = signal(false);
    afterNextRender(() => {
      this.#x = this.part();
      demarre.set(true);
    });
    inject(DestroyRef).onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) cancelAnimationFrame(this.#image);
    });
    effect(() => {
      this.part();
      this.animations();
      if (demarre()) untracked(() => this.#suivre());
    });
  }

  #suivre(): void {
    if (!mouvementPermis(this.racine().nativeElement, this.animations())) {
      this.#reposer();
      return;
    }
    if (this.#image) return;
    this.#dernier = 0;
    this.#image = requestAnimationFrame((t) => this.#pas(t));
  }

  #reposer(): void {
    this.#x = this.part();
    this.#vitesse = this.#angle = this.#rotation = 0;
    this.#poser();
  }

  #pas(t: number): void {
    this.#image = 0;
    this.#reste += this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : 1 / 60;
    this.#dernier = t;
    const cible = this.part();
    while (this.#reste >= PAS_S) {
      this.#reste -= PAS_S;
      this.#vitesse += ((cible - this.#x) * RAIDEUR - this.#vitesse * AMORTI) * PAS_S;
      this.#x += this.#vitesse * PAS_S;
      const penche = Math.max(-ANGLE_MAX, Math.min(ANGLE_MAX, -this.#vitesse * PENCHE));
      this.#rotation +=
        ((penche - this.#angle) * RAIDEUR_ANGLE - this.#rotation * AMORTI_ANGLE) * PAS_S;
      this.#angle += this.#rotation * PAS_S;
    }
    const mesures = [cible - this.#x, this.#vitesse / 10, this.#angle / 100, this.#rotation / 999];
    if (mesures.every((mesure) => Math.abs(mesure) < REPOS)) {
      this.#reposer();
      return;
    }
    this.#poser();
    this.#image = requestAnimationFrame((suivant) => this.#pas(suivant));
  }

  #poser(): void {
    const { style } = this.racine().nativeElement;
    style.setProperty('--x', this.#x.toFixed(4));
    style.setProperty('--angle', `${this.#angle.toFixed(2)}deg`);
    this.affiche.set(Math.min(100, Math.max(0, Math.round(this.#x * 100))));
  }
}
