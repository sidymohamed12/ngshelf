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
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';

export interface LienCourbe {
  readonly libelle: string;
  readonly href: string;
}

const RAIDEUR = 0.045;
const AMORTI = 0.87;
const ARRET = 0.05;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Pied de page au bord élastique. Mouvement coupé ou réduit : le bord est droit et tout est en place.
 */
@Component({
  selector: 'ngs-pied-courbe',
  templateUrl: './pied-courbe.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiedCourbeComponent {
  readonly marque = input.required<string>();
  readonly phrase = input('');
  readonly liens = input.required<readonly LienCourbe[]>();
  readonly mentions = input('');
  readonly bombe = input(130, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #fenetre = inject(DOCUMENT).defaultView;
  private readonly trace = viewChild.required<ElementRef<SVGPathElement>>('trace');
  #image = 0;
  #hauteur = 0;
  #vitesse = 0;

  constructor() {
    const pret = signal(false);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const suivre = (): void => this.#suivre();
      // En capture : la page peut défiler dans un conteneur.
      this.#fenetre?.addEventListener('scroll', suivre, { capture: true, passive: true });
      this.#fenetre?.addEventListener('resize', suivre, { passive: true });
      destroyRef.onDestroy(() => {
        this.#fenetre?.removeEventListener('scroll', suivre, { capture: true });
        this.#fenetre?.removeEventListener('resize', suivre);
        if (this.#image) this.#fenetre?.cancelAnimationFrame(this.#image);
      });
      pret.set(true);
    });
    effect(() => {
      this.bombe();
      this.animations();
      if (pret()) this.#suivre();
    });
  }

  #suivre(): void {
    this.#image ||= this.#fenetre?.requestAnimationFrame(() => this.#avancer()) ?? 0;
  }

  #avancer(): void {
    this.#image = 0;
    const permis = mouvementPermis(this.#hote, this.animations());
    const { top, height } = this.#hote.getBoundingClientRect();
    const ecran = this.#fenetre?.innerHeight ?? 0;
    const course = Math.min(height, ecran) || 1;
    const vu = permis ? Math.min(Math.max((ecran - top) / course, 0), 1) : 1;
    this.#hote.style.setProperty('--vu', vu.toFixed(3));
    const cible = (1 - vu) * this.bombe();
    this.#vitesse = (this.#vitesse + (cible - this.#hauteur) * RAIDEUR) * AMORTI;
    this.#hauteur += this.#vitesse;
    const arrive = !permis || Math.abs(cible - this.#hauteur) + Math.abs(this.#vitesse) < ARRET;
    if (arrive) {
      this.#hauteur = cible;
      this.#vitesse = 0;
    }
    const h = this.#hauteur.toFixed(1);
    this.trace().nativeElement.setAttribute(
      'd',
      `M0 ${h} Q50 ${(-this.#hauteur).toFixed(1)} 100 ${h} V400 H0 Z`,
    );
    if (!arrive) this.#suivre();
  }
}
