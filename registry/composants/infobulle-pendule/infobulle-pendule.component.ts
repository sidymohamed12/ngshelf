import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';

let compteur = 0;

const PAS_S = 1 / 240;
const RETARD_MAX_S = 0.05;
/** Ressort de position, puis d'angle (raideur et amorti par seconde). */
const SUIVI = { raideur: 220, amorti: 22 };
const PENDULE = { raideur: 170, amorti: 9 };
const ANGLE_MAX = 15;
const DEGRES_PAR_VITESSE = 0.045;
/** Part de l'écart au centre que suit la bulle. */
const PART_SUIVIE = 0.6;
const REPOS = 0.05;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Infobulle qui suit le pointeur et se balance selon sa vitesse. Elle s'ouvre aussi au focus, se ferme avec
 * Échap, reste ouverte quand le pointeur passe dessus, et décrit l'élément projeté aux lecteurs d'écran.
 * Mouvement coupé ou réduit : elle apparaît au centre, immobile.
 */
@Component({
  selector: 'ngs-infobulle-pendule',
  templateUrl: './infobulle-pendule.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InfobullePenduleComponent {
  readonly texte = input.required<string>();
  /** Force du balancement, en pourcentage. */
  readonly balancement = input(100, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-infobulle-pendule-' + compteur++;
  protected readonly ouverte = signal(false);

  private readonly ancre = viewChild.required<ElementRef<HTMLElement>>('ancre');
  private readonly bulle = viewChild.required<ElementRef<HTMLElement>>('bulle');
  #x = 0;
  #vitesse = 0;
  #cible = 0;
  #angle = 0;
  #rotation = 0;
  #image = 0;
  #dernier = 0;
  #reste = 0;

  constructor() {
    const hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.ancre()
        .nativeElement.querySelector('a, button, input, select, textarea, [tabindex]')
        ?.setAttribute('aria-describedby', this.id);
      const echap = (evenement: KeyboardEvent): void => {
        if (evenement.key === 'Escape') this.ouverte.set(false);
      };
      hote.ownerDocument.addEventListener('keydown', echap);
      destroyRef.onDestroy(() => hote.ownerDocument.removeEventListener('keydown', echap));
    });
    destroyRef.onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) cancelAnimationFrame(this.#image);
    });
  }

  protected entrer(evenement: PointerEvent): void {
    if (evenement.pointerType === 'touch') return;
    this.#x = this.#cible = this.#ecart(evenement);
    this.#vitesse = this.#angle = this.#rotation = 0;
    this.#poser();
    this.ouverte.set(true);
  }

  protected suivre(evenement: PointerEvent): void {
    if (!this.ouverte() || evenement.pointerType === 'touch') return;
    this.#cible = this.#ecart(evenement);
    if (this.#image) return;
    this.#dernier = 0;
    this.#image = requestAnimationFrame((t) => this.#pas(t));
  }

  protected cibler(): void {
    if (this.ouverte()) return;
    this.#x = this.#cible = this.#angle = 0;
    this.#poser();
    this.ouverte.set(true);
  }

  #ecart(evenement: PointerEvent): number {
    const ancre = this.ancre().nativeElement;
    if (!mouvementPermis(ancre, this.animations())) return 0;
    const { left, width } = ancre.getBoundingClientRect();
    const ecart = Math.max(-width / 2, Math.min(width / 2, evenement.clientX - left - width / 2));
    return ecart * PART_SUIVIE;
  }

  #pas(t: number): void {
    this.#image = 0;
    this.#reste += this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : 1 / 60;
    this.#dernier = t;
    const force = Math.max(0, this.balancement()) / 100;
    while (this.#reste >= PAS_S) {
      this.#reste -= PAS_S;
      this.#vitesse +=
        ((this.#cible - this.#x) * SUIVI.raideur - this.#vitesse * SUIVI.amorti) * PAS_S;
      this.#x += this.#vitesse * PAS_S;
      // Le bas de la bulle est tenu par le pointeur : le haut prend du retard.
      const penche = Math.max(
        -ANGLE_MAX,
        Math.min(ANGLE_MAX, -this.#vitesse * DEGRES_PAR_VITESSE * force),
      );
      this.#rotation +=
        ((penche - this.#angle) * PENDULE.raideur - this.#rotation * PENDULE.amorti) * PAS_S;
      this.#angle += this.#rotation * PAS_S;
    }
    const mesures = [this.#cible - this.#x, this.#vitesse / 20, this.#angle, this.#rotation / 20];
    const calme = mesures.every((mesure) => Math.abs(mesure) < REPOS);
    if (calme) {
      this.#x = this.#cible;
      this.#vitesse = this.#angle = this.#rotation = 0;
    }
    this.#poser();
    if (!calme) this.#image = requestAnimationFrame((suivant) => this.#pas(suivant));
  }

  #poser(): void {
    this.bulle().nativeElement.style.transform = `translateX(${this.#x.toFixed(1)}px) rotate(${this.#angle.toFixed(2)}deg)`;
  }
}
