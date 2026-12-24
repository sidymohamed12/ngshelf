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
  viewChildren,
} from '@angular/core';

export interface QuestionPaquet {
  readonly cle: string;
  readonly question: string;
  readonly aide?: string;
  /** Réponses proposées ; sans elles, la question a un champ de saisie. */
  readonly choix?: readonly string[];
  readonly type?: 'text' | 'email' | 'tel';
}

let compteur = 0;

/**
 * Formulaire à une question par carte. Entrée valide la carte en cours. Mouvement coupé ou réduit : les cartes
 * se remplacent d'un coup.
 */
@Component({
  selector: 'ngs-formulaire-paquet',
  templateUrl: './formulaire-paquet.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormulairePaquetComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly questions = input.required<readonly QuestionPaquet[]>();
  readonly merci = input('C’est noté');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Réponses par `cle`, une fois la dernière donnée. */
  readonly envoyer = output<Readonly<Record<string, string>>>();

  protected readonly id = 'ngs-formulaire-paquet-' + compteur++;
  protected readonly rang = signal(0);
  protected readonly reponses = signal<Readonly<Record<string, string>>>({});
  protected readonly erreur = signal('');
  protected readonly finie = computed(() => this.rang() >= this.questions().length);
  readonly #injecteur = inject(Injector);
  private readonly cartes = viewChildren<ElementRef<HTMLElement>>('carte');

  protected valider(evenement: Event, question: QuestionPaquet, champ: HTMLInputElement): void {
    evenement.preventDefault();
    const reponse = champ.value.trim();
    if (!reponse || !champ.checkValidity()) {
      this.erreur.set(
        reponse
          ? 'Cette réponse semble incomplète. Vérifiez-la.'
          : 'Écrivez une réponse pour continuer.',
      );
      champ.focus();
      return;
    }
    this.repondre(question, reponse);
  }

  protected repondre({ cle }: QuestionPaquet, reponse: string): void {
    this.reponses.update((reponses) => ({ ...reponses, [cle]: reponse }));
    this.#aller(this.rang() + 1);
    if (this.finie()) this.envoyer.emit(this.reponses());
  }

  protected revenir(rang: number): void {
    this.#aller(rang);
  }

  /** Le focus attend le rendu : la carte visée n'est plus inerte. */
  #aller(rang: number): void {
    this.erreur.set('');
    this.rang.set(rang);
    afterNextRender(
      () => {
        const carte = this.cartes()[rang]?.nativeElement;
        (carte?.querySelector<HTMLElement>('input, [aria-pressed="true"]') ?? carte)?.focus({
          preventScroll: true,
        });
      },
      { injector: this.#injecteur },
    );
  }
}
