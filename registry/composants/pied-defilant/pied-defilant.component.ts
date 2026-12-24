import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  numberAttribute,
  viewChild,
} from '@angular/core';

export interface LienDefilant {
  readonly libelle: string;
  readonly href: string;
}

export interface ColonneDefilante {
  readonly titre: string;
  readonly liens: readonly LienDefilant[];
}

const COPIES = [0, 1, 2, 3];
const FROTTEMENT = 0.94;
const ARRET_PX = 0.05;
const VITESSE_MAX = 60;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Pied de page dont le nom défile avec l'élan de la page. Les copies du nom sont décoratives. Rien ne bouge
 * tant que la page est immobile. Mouvement coupé ou réduit : le nom est fixe.
 */
@Component({
  selector: 'ngs-pied-defilant',
  templateUrl: './pied-defilant.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiedDefilantComponent {
  readonly marque = input.required<string>();
  readonly colonnes = input.required<readonly ColonneDefilante[]>();
  readonly mentions = input('');
  readonly elan = input(1, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly copies = COPIES;
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #fenetre = inject(DOCUMENT).defaultView;
  private readonly piste = viewChild.required<ElementRef<HTMLElement>>('piste');
  #image = 0;
  #place = 0;
  #vitesse = 0;
  #haut: number | undefined;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const pousser = (): void => this.#pousser();
      // En capture : la page peut défiler dans un conteneur.
      this.#fenetre?.addEventListener('scroll', pousser, { capture: true, passive: true });
      destroyRef.onDestroy(() => {
        this.#fenetre?.removeEventListener('scroll', pousser, { capture: true });
        if (this.#image) this.#fenetre?.cancelAnimationFrame(this.#image);
      });
    });
  }

  #pousser(): void {
    const { top } = this.#hote.getBoundingClientRect();
    const pas = top - (this.#haut ?? top);
    this.#haut = top;
    const visible = top < (this.#fenetre?.innerHeight ?? 0);
    if (!pas || !visible || !mouvementPermis(this.#hote, this.animations())) return;
    const vitesse = this.#vitesse + pas * this.elan() * (1 - FROTTEMENT) * 4;
    this.#vitesse = Math.min(Math.max(vitesse, -VITESSE_MAX), VITESSE_MAX);
    this.#image ||= this.#fenetre?.requestAnimationFrame(() => this.#avancer()) ?? 0;
  }

  #avancer(): void {
    this.#image = 0;
    const piste = this.piste().nativeElement;
    // Une copie sur la moitié de la piste : le raccord est invisible.
    const boucle = piste.scrollWidth / 2 || 1;
    this.#place = (((this.#place + this.#vitesse) % boucle) - boucle) % boucle;
    this.#vitesse *= FROTTEMENT;
    const penche = Math.min(Math.max(this.#vitesse * -0.4, -14), 14);
    piste.style.transform = `translateX(${this.#place.toFixed(1)}px) skewX(${penche.toFixed(2)}deg)`;
    if (Math.abs(this.#vitesse) < ARRET_PX) this.#vitesse = 0;
    else this.#image = this.#fenetre?.requestAnimationFrame(() => this.#avancer()) ?? 0;
  }
}
