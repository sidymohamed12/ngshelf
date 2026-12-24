import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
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

const TINTEMENT = [0, 14, -11, 8, -5, 2, 0].map((angle) => ({ transform: `rotate(${angle}deg)` }));

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Pastille posée sur l'élément projeté. Mouvement coupé ou réduit : le chiffre change d'un coup.
 */
@Component({
  selector: 'ngs-badge-compteur',
  templateUrl: './badge-compteur.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeCompteurComponent {
  readonly nombre = input.required<number, unknown>({ transform: numberAttribute });
  readonly annonce = input.required<string>();
  readonly maximum = input(99, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly present = computed(() => this.nombre() > 0);
  /** Deux faces qui se relaient : celle qui part garde son ancien texte. */
  protected readonly faces = signal<readonly { texte: string; ici: boolean }[]>([
    { texte: '', ici: true },
    { texte: '', ici: false },
  ]);
  protected readonly sens = signal(1);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly porteur = viewChild.required<ElementRef<HTMLElement>>('porteur');
  private readonly eclat = viewChild.required<ElementRef<HTMLElement>>('eclat');

  constructor() {
    let avant: number | undefined;
    effect(() => {
      const nombre = this.nombre();
      const maximum = this.maximum();
      if (nombre === avant) return;
      const texte = nombre > maximum ? `${maximum}+` : String(nombre);
      untracked(() => this.#changer(texte, nombre, avant));
      avant = nombre;
    });
  }

  #changer(texte: string, nombre: number, avant: number | undefined): void {
    if (nombre > 0) {
      this.sens.set(nombre >= (avant ?? 0) ? 1 : -1);
      this.faces.update((faces) =>
        faces.map((face) => (face.ici ? { ...face, ici: false } : { texte, ici: true })),
      );
    }
    if (avant === undefined || !mouvementPermis(this.#hote, this.animations())) return;
    if (nombre > avant)
      this.porteur().nativeElement.animate?.(TINTEMENT, { duration: 720, easing: 'ease-out' });
    if (nombre > 0) return;
    this.eclat().nativeElement.animate?.(
      [
        { scale: '1', opacity: 1, borderWidth: '0.5rem' },
        { scale: '2.4', opacity: 1, offset: 0.6 },
        { scale: '2.6', opacity: 0, borderWidth: '0' },
      ],
      { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
  }
}
