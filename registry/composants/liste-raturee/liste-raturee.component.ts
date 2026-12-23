import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  input,
  model,
  viewChild,
} from '@angular/core';

const CONFETTIS = 22;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Liste de tâches à cocher : le texte est rayé d'un trait qui suit ses lignes, et la dernière case cochée
 * lance des confettis. Ce sont de vraies cases à cocher, dans un groupe nommé. Mouvement coupé ou réduit :
 * coche et trait apparaissent d'un coup, sans confettis.
 */
@Component({
  selector: 'ngs-liste-raturee',
  templateUrl: './liste-raturee.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListeRatureeComponent {
  readonly legende = input.required<string>();
  readonly taches = input.required<readonly string[]>();
  /** Message affiché quand tout est coché. */
  readonly fini = input('Tout est fait');
  /** Rangs des tâches cochées, à liaison bidirectionnelle `[(cochees)]`. */
  readonly cochees = model<readonly number[]>([]);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly complet = computed(
    () => this.taches().length > 0 && this.cochees().length === this.taches().length,
  );
  protected readonly confettis = Array.from({ length: CONFETTIS }, (_, i) => i);
  private readonly fete = viewChild.required<ElementRef<HTMLElement>>('fete');

  protected basculer(rang: number): void {
    this.cochees.update((cochees) =>
      cochees.includes(rang) ? cochees.filter((autre) => autre !== rang) : [...cochees, rang],
    );
    if (this.complet()) this.#feter();
  }

  #feter(): void {
    const fete = this.fete().nativeElement;
    if (!mouvementPermis(fete, this.animations())) return;
    [...fete.children].forEach((confetti, i) => {
      const hasard = (i * 0.618) % 1;
      const angle = -Math.PI * (0.12 + 0.76 * ((i + 0.5) / CONFETTIS));
      const force = 70 + hasard * 90;
      const x = Math.cos(angle) * force;
      const y = Math.sin(angle) * force;
      const tours = (hasard - 0.5) * 900;
      confetti.animate?.(
        [
          { opacity: 1, transform: 'none', easing: 'cubic-bezier(.1, .7, .4, 1)' },
          {
            opacity: 1,
            offset: 0.35,
            transform: `translate(${x}px, ${y}px) rotate(${tours * 0.4}deg)`,
            easing: 'cubic-bezier(.4, 0, .9, .6)',
          },
          {
            opacity: 0,
            transform: `translate(${x * 1.35}px, ${y + 170 + hasard * 60}px) rotate(${tours}deg)`,
          },
        ],
        { duration: 1100 + hasard * 500, delay: hasard * 60 },
      );
    });
  }
}
