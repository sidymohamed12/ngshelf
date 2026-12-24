import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';

export type GenreAlerte = 'info' | 'succes' | 'danger';

const TRACES: Readonly<Record<GenreAlerte, string>> = {
  info: 'M12 11v6M12 7v.01',
  succes: 'M6.5 12.5l3.75 3.75L17.5 8.5',
  danger: 'M12 6.5v6.5M12 17v.01',
};

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Alerte qui se déroule depuis sa pastille. Mouvement coupé ou réduit : elle apparaît et disparaît d'un coup.
 */
@Component({
  selector: 'ngs-alerte-depliee',
  templateUrl: './alerte-depliee.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlerteDeplieeComponent {
  readonly titre = input.required<string>();
  readonly texte = input('');
  readonly genre = input<GenreAlerte>('info');
  /** Vrai quand l'alerte est affichée, à liaison bidirectionnelle `[(visible)]`. */
  readonly visible = model(true);
  readonly fermable = input(true, { transform: booleanAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly traces = TRACES;
  protected readonly etat = signal<'attente' | 'ici' | 'sorti'>('ici');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const pret = signal(false);
    let premier = true;
    afterNextRender(() => pret.set(true));
    effect(() => {
      const visible = this.visible();
      if (!pret()) return;
      const joue = untracked(() => mouvementPermis(this.#hote, this.animations()));
      if (!visible) this.etat.set(premier || !joue ? 'attente' : 'sorti');
      else if (joue) this.#jouerEntree();
      else this.etat.set('ici');
      premier = false;
    });
  }

  /** Repart de la pastille fermée, puis se déroule. */
  #jouerEntree(): void {
    const racine = this.#hote.firstElementChild;
    racine?.setAttribute('data-etat', 'attente');
    racine?.getBoundingClientRect();
    racine?.setAttribute('data-etat', 'ici');
    this.etat.set('ici');
  }
}
