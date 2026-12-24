import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  inject,
  input,
  numberAttribute,
  signal,
  viewChildren,
} from '@angular/core';

export interface LienMarquee {
  readonly libelle: string;
  readonly href: string;
  /** Court texte qui défile avec le libellé. */
  readonly detail?: string;
}

const COPIES = [0, 1, 2, 3, 4, 5];

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Grands liens recouverts d'une bande au survol et au focus. La bande est décorative : le lien reste lisible
 * et cliquable. Mouvement coupé ou réduit : la bande apparaît d'un coup et son texte ne défile pas.
 */
@Component({
  selector: 'ngs-liens-marquees',
  templateUrl: './liens-marquees.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiensMarqueesComponent {
  readonly libelle = input.required<string>();
  readonly liens = input.required<readonly LienMarquee[]>();
  readonly duree = input(9, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly copies = COPIES;
  protected readonly actif = signal(-1);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly bandes = viewChildren<ElementRef<HTMLElement>>('bande');
  private readonly pistes = viewChildren<ElementRef<HTMLElement>>('piste');
  #defilement: Animation | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#defilement?.cancel());
  }

  protected entrer(rang: number, evenement: Event): void {
    if (this.actif() === rang) return;
    const bande = this.bandes()[rang]?.nativeElement;
    if (!bande) return;
    // La bande est d'abord rangée du bon côté, sans transition, puis elle entre.
    bande.style.transition = 'none';
    this.#ranger(bande, evenement);
    bande.getBoundingClientRect();
    bande.style.transition = '';
    this.actif.set(rang);
    this.#defiler(rang);
  }

  protected sortir(rang: number, evenement: Event): void {
    if (this.actif() !== rang) return;
    const bande = this.bandes()[rang]?.nativeElement;
    if (bande) this.#ranger(bande, evenement);
    this.actif.set(-1);
  }

  /** Bord franchi : -1 en haut, 1 en bas (aussi pour le clavier). */
  #ranger(bande: HTMLElement, evenement: Event): void {
    const y = (evenement as PointerEvent).clientY;
    const { top, height } = bande.parentElement?.getBoundingClientRect() ?? new DOMRect();
    bande.style.setProperty('--bord', y !== undefined && y < top + height / 2 ? '-1' : '1');
  }

  #defiler(rang: number): void {
    this.#defilement?.cancel();
    const piste = this.pistes()[rang]?.nativeElement;
    if (!piste?.animate || !mouvementPermis(this.#hote, this.animations())) return;
    this.#defilement = piste.animate([{ transform: 'none' }, { transform: 'translateX(-50%)' }], {
      duration: Math.max(this.duree(), 1) * 1000,
      iterations: Infinity,
    });
  }
}
