import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

export interface QuestionMessage {
  readonly question: string;
  readonly reponse: string;
}

let compteur = 0;

const SAISIE_MS = 820;
const RETARD_MS = 260;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Questions fréquentes jouées comme une conversation. Toutes les réponses sont dans la page ; seule celle de la
 * question posée est visible, et elle est annoncée. Mouvement coupé ou réduit : la réponse est là aussitôt.
 */
@Component({
  selector: 'ngs-faq-messages',
  templateUrl: './faq-messages.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FaqMessagesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly questions = input.required<readonly QuestionMessage[]>();
  /** Rang de la question posée, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-faq-messages-' + compteur++;
  readonly #etat = signal({ ici: 0, sorti: -1 });
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly saisie = viewChild.required<ElementRef<HTMLElement>>('saisie');

  constructor() {
    let premier = true;
    effect(() => {
      const ici = this.actif();
      const { ici: avant } = untracked(this.#etat);
      if (ici !== avant) {
        this.#etat.set({ ici, sorti: premier ? -1 : avant });
        if (!premier) this.#reflechir();
      }
      premier = false;
    });
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    const { ici, sorti } = this.#etat();
    if (rang === ici) return 'ici';
    return rang === sorti ? 'sorti' : 'attente';
  }

  /** Trois points le temps que la réponse arrive. */
  #reflechir(): void {
    const bulle = this.saisie().nativeElement;
    if (!bulle.animate || !mouvementPermis(this.#hote, untracked(this.animations))) return;
    for (const animation of bulle.getAnimations({ subtree: true })) animation.cancel();
    bulle.animate(
      { opacity: [0, 1, 1, 0], scale: ['.5', '1', '1', '.8'], offset: [0, 0.18, 0.85, 1] },
      { duration: SAISIE_MS, delay: RETARD_MS, easing: 'ease-out' },
    );
    [...bulle.children].forEach((point, i) =>
      point.animate(
        { translate: ['0 0', '0 -6px', '0 0'] },
        {
          duration: SAISIE_MS / 2,
          delay: RETARD_MS + i * 90,
          iterations: 2,
          easing: 'ease-in-out',
        },
      ),
    );
  }
}
