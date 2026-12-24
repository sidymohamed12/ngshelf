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

let compteur = 0;

const SORTIE_MS = 520;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Fenêtre dans un `<dialog>` natif : le focus y reste, Échap et un clic autour la ferment. Mouvement coupé ou
 * réduit : elle s'ouvre et se ferme d'un coup.
 */
@Component({
  selector: 'ngs-modale-fente',
  templateUrl: './modale-fente.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModaleFenteComponent {
  readonly titre = input.required<string>();
  /** Vrai quand la fenêtre est ouverte, à liaison bidirectionnelle `[(ouverte)]`. */
  readonly ouverte = model(false);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-modale-fente-' + compteur++;
  protected readonly etat = signal<'attente' | 'ici' | 'sorti'>('attente');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly dialogue = viewChild.required<ElementRef<HTMLDialogElement>>('dialogue');
  #minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect(() => {
      const ouverte = this.ouverte();
      if (pret()) untracked(() => (ouverte ? this.#ouvrir() : this.#fermer()));
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#minuterie));
  }

  /** Échap : la fermeture joue sa sortie. */
  protected annuler(evenement: Event): void {
    evenement.preventDefault();
    this.ouverte.set(false);
  }

  protected toucherFond(evenement: Event): void {
    if (evenement.target === this.dialogue().nativeElement) this.ouverte.set(false);
  }

  #ouvrir(): void {
    clearTimeout(this.#minuterie);
    const dialogue = this.dialogue().nativeElement;
    if (!dialogue.open) {
      dialogue.showModal();
      // Lecture forcée : la fenêtre part bien d'un trait.
      dialogue.getBoundingClientRect();
    }
    this.etat.set('ici');
  }

  #fermer(): void {
    const dialogue = this.dialogue().nativeElement;
    if (!dialogue.open) return;
    const finir = (): void => {
      dialogue.close();
      this.etat.set('attente');
    };
    if (!mouvementPermis(this.#hote, this.animations())) return finir();
    this.etat.set('sorti');
    this.#minuterie = setTimeout(finir, SORTIE_MS);
  }
}
