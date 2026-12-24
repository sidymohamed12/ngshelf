import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

/** Du haut, dans le sens des aiguilles d'une montre : décalages du rideau, en pour cent. */
const BORDS = [
  [0, -101],
  [101, 0],
  [0, 101],
  [-101, 0],
] as const;

/**
 * Bouton ou lien rempli depuis le bord franchi ; au clavier, depuis la gauche. Mouvement coupé ou réduit : la
 * couleur change d'un coup.
 */
@Component({
  selector: 'ngs-bouton-rideau',
  imports: [NgTemplateOutlet],
  templateUrl: './bouton-rideau.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoutonRideauComponent {
  readonly texte = input.required<string>();
  /** Adresse : le bouton devient un lien. Vide, c'est un bouton. */
  readonly lien = input('');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  readonly activer = output<void>();

  protected readonly rempli = signal(false);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');

  protected entrer(evenement: PointerEvent): void {
    if (evenement.pointerType === 'touch') return;
    this.#placer(this.#bord(evenement));
    // Lecture forcée : le rideau part bien du bord franchi.
    void this.#hote.offsetWidth;
    this.rempli.set(true);
  }

  protected sortir(evenement: PointerEvent): void {
    this.#placer(this.#bord(evenement));
    this.rempli.set(false);
  }

  protected viser(evenement: FocusEvent): void {
    if (!(evenement.target as HTMLElement).matches(':focus-visible')) return;
    this.#placer(BORDS[3]);
    this.rempli.set(true);
  }

  #placer([x, y]: readonly [number, number]): void {
    const { style } = this.surface().nativeElement;
    style.setProperty('--x', `${x}%`);
    style.setProperty('--y', `${y}%`);
  }

  /** Bord le plus proche du pointeur, à proportions égales. */
  #bord({ clientX, clientY }: PointerEvent): readonly [number, number] {
    const { left, top, width, height } = this.surface().nativeElement.getBoundingClientRect();
    const x = (clientX - left) / (width || 1) - 0.5;
    const y = (clientY - top) / (height || 1) - 0.5;
    if (Math.abs(x) > Math.abs(y)) return x > 0 ? BORDS[1] : BORDS[3];
    return y > 0 ? BORDS[2] : BORDS[0];
  }
}
