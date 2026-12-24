import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  signal,
} from '@angular/core';

export interface QuestionFiltre {
  readonly question: string;
  readonly reponse: string;
}

let compteur = 0;

/** Minuscules, sans accents : « Été » et « ete » se trouvent. */
function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/**
 * Questions fréquentes filtrées pendant la saisie ; le nombre trouvé est annoncé. Mouvement coupé ou réduit : la
 * liste change d'un coup.
 */
@Component({
  selector: 'ngs-faq-filtre',
  templateUrl: './faq-filtre.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FaqFiltreComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly questions = input.required<readonly QuestionFiltre[]>();
  readonly invite = input('Chercher un mot');
  /** Texte cherché, à liaison bidirectionnelle `[(recherche)]`. */
  readonly recherche = model('');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-faq-filtre-' + compteur++;
  readonly #ouverte = signal(-1);
  protected readonly lignes = computed(() => {
    const cherche = normaliser(this.recherche());
    let place = 0;
    return this.questions().map((une) => {
      const gardee = normaliser(`${une.question} ${une.reponse}`).includes(cherche);
      return { ...une, gardee, place: gardee ? place++ : place };
    });
  });
  protected readonly total = computed(() => this.lignes().filter(({ gardee }) => gardee).length);
  /** La seule question trouvée s'ouvre d'elle-même. */
  protected readonly ouverte = computed(() =>
    this.total() === 1 && this.recherche()
      ? this.lignes().findIndex(({ gardee }) => gardee)
      : this.#ouverte(),
  );

  protected saisir(evenement: Event): void {
    this.recherche.set((evenement.target as HTMLInputElement).value);
  }

  protected basculer(rang: number): void {
    this.#ouverte.set(this.ouverte() === rang ? -1 : rang);
  }
}
