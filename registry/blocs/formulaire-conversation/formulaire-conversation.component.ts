import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

export interface QuestionConversation {
  readonly cle: string;
  readonly question: string;
  readonly genre?: 'texte' | 'email' | 'long' | 'choix';
  /** Réponses proposées, pour le genre `choix`. */
  readonly choix?: readonly string[];
  readonly exemple?: string;
  readonly facultative?: boolean;
}

let compteur = 0;

const COURRIEL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Formulaire qui pose une question à la fois, puis montre un récapitulatif avant l'envoi. Entrée passe à la
 * suite, on peut revenir en arrière, et le focus suit la question affichée. L'erreur est écrite sous le champ
 * et annoncée. Mouvement coupé ou réduit : les questions se remplacent sans glisser.
 */
@Component({
  selector: 'ngs-formulaire-conversation',
  templateUrl: './formulaire-conversation.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormulaireConversationComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly questions = input.required<readonly QuestionConversation[]>();
  /** Texte du bouton d'envoi. */
  readonly action = input('Envoyer');
  readonly merci = input('C’est envoyé, merci.');
  /** Émis avec une réponse par clé de question. */
  readonly envoye = output<Readonly<Record<string, string>>>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-formulaire-conversation-' + compteur++;
  /** Question affichée ; au bout, le récapitulatif. */
  protected readonly rang = signal(0);
  protected readonly erreur = signal('');
  protected readonly fini = signal(false);
  protected readonly reponses = signal<Readonly<Record<string, string>>>({});
  protected readonly bilan = computed(() => this.rang() === this.questions().length);
  protected readonly part = computed(() =>
    this.questions().length ? this.rang() / this.questions().length : 0,
  );

  private readonly formulaire = viewChild.required<ElementRef<HTMLElement>>('formulaire');
  readonly #injector = inject(Injector);

  protected repondre(cle: string, evenement: Event): void {
    const { value } = evenement.target as HTMLInputElement;
    this.reponses.update((reponses) => ({ ...reponses, [cle]: value }));
    this.erreur.set('');
  }

  protected avancer(evenement: Event): void {
    evenement.preventDefault();
    if (this.fini()) return;
    if (this.bilan()) {
      this.fini.set(true);
      this.envoye.emit(this.reponses());
      this.#viser();
      return;
    }
    const erreur = this.#verifier();
    this.erreur.set(erreur);
    if (erreur) this.#secouer();
    else this.aller(this.rang() + 1);
  }

  protected aller(rang: number): void {
    this.erreur.set('');
    this.rang.set(Math.max(0, rang));
    this.#viser();
  }

  #verifier(): string {
    const question = this.questions()[this.rang()];
    if (!question) return '';
    const reponse = (this.reponses()[question.cle] ?? '').trim();
    if (!reponse) {
      if (question.facultative) return '';
      return question.genre === 'choix'
        ? 'Choisissez une réponse pour continuer.'
        : 'Écrivez une réponse pour continuer.';
    }
    if (question.genre === 'email' && !COURRIEL.test(reponse)) {
      return 'Cette adresse est incomplète : il manque « @ » ou la fin, comme « .fr ».';
    }
    return '';
  }

  /** Une fois la nouvelle étape rendue : une étape inerte refuse le focus. */
  #viser(): void {
    afterNextRender(
      () => {
        this.formulaire()
          .nativeElement.querySelector<HTMLElement>('[data-ici] [data-cible]')
          ?.focus({ preventScroll: true });
      },
      { injector: this.#injector },
    );
  }

  #secouer(): void {
    const reponse = this.formulaire().nativeElement.querySelector('[data-ici] [data-reponse]');
    if (!reponse || !mouvementPermis(this.formulaire().nativeElement, this.animations())) return;
    reponse.animate?.(
      { transform: [0, -12, 10, -7, 4, 0].map((x) => `translateX(${x}px)`) },
      { duration: 380, easing: 'ease-out' },
    );
  }
}
