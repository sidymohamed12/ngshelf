import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

const SORTIE_MS = 420;
const RECUL =
  'scale 560ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 560ms ease-out, translate 560ms cubic-bezier(0.22, 1, 0.36, 1)';

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Tiroir dans un `<dialog>` natif : le focus y reste, Échap et un clic sur le fond le ferment. Mouvement coupé
 * ou réduit : il s'ouvre et se ferme d'un coup, et la page ne recule pas.
 */
@Component({
  selector: 'ngs-tiroir-recul',
  templateUrl: './tiroir-recul.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TiroirReculComponent {
  readonly titre = input.required<string>();
  /** Vrai quand le tiroir est ouvert, à liaison bidirectionnelle `[(ouvert)]`. */
  readonly ouvert = model(false);
  /** Élément qui recule derrière le tiroir. */
  readonly page = input<HTMLElement | null>(null);
  readonly cote = input<'droite' | 'gauche'>('droite');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly etat = signal<'attente' | 'ici' | 'sorti'>('attente');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly dialogue = viewChild.required<ElementRef<HTMLDialogElement>>('dialogue');
  private readonly corps = viewChild.required<ElementRef<HTMLElement>>('corps');
  #minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect(() => {
      const ouvert = this.ouvert();
      if (pret()) untracked(() => (ouvert ? this.#ouvrir() : this.#fermer()));
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.#minuterie);
      this.#reculer(false);
    });
  }

  /** Échap : la fermeture joue sa sortie avant de rendre la page. */
  protected annuler(evenement: Event): void {
    evenement.preventDefault();
    this.ouvert.set(false);
  }

  protected toucherFond(evenement: Event): void {
    if (evenement.target === this.dialogue().nativeElement) this.ouvert.set(false);
  }

  #ouvrir(): void {
    clearTimeout(this.#minuterie);
    const dialogue = this.dialogue().nativeElement;
    if (!dialogue.open) {
      dialogue.showModal();
      // Lecture forcée : le tiroir part bien du bord.
      dialogue.getBoundingClientRect();
    }
    this.etat.set('ici');
    const joue = mouvementPermis(this.#hote, this.animations());
    this.#reculer(joue);
    if (joue) this.#cascader();
  }

  /** Chaque enfant du contenu arrive à son tour, derrière le panneau. */
  #cascader(): void {
    const x = this.cote() === 'droite' ? '5rem' : '-5rem';
    [...this.corps().nativeElement.children].forEach((enfant, rang) =>
      enfant.animate?.(
        [
          { transform: `translateX(${x})`, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 640,
          delay: 160 + rang * 70,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        },
      ),
    );
  }

  #fermer(): void {
    const dialogue = this.dialogue().nativeElement;
    if (!dialogue.open) return;
    const finir = (): void => {
      dialogue.close();
      this.etat.set('attente');
    };
    this.#reculer(false);
    if (!mouvementPermis(this.#hote, this.animations())) return finir();
    this.etat.set('sorti');
    this.#minuterie = setTimeout(finir, SORTIE_MS);
  }

  #reculer(recule: boolean): void {
    const style = this.page()?.style;
    if (!style) return;
    if (recule) style.transition = RECUL;
    style.scale = recule ? '0.93' : '';
    style.translate = recule ? (this.cote() === 'droite' ? '-2.5%' : '2.5%') : '';
    style.borderRadius = recule ? '1.25rem' : '';
  }
}
