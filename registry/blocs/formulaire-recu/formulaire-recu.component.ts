import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

export interface ChampRecu {
  readonly nom: string;
  readonly libelle: string;
  readonly type?: 'text' | 'email' | 'tel' | 'date';
  readonly autocomplete?: string;
  /** Réponses possibles : le champ devient une liste déroulante. */
  readonly choix?: readonly string[];
}

let compteur = 0;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Formulaire natif et son récapitulatif en forme de reçu. Mouvement coupé ou réduit : le reçu se remplit et
 * disparaît d'un coup.
 */
@Component({
  selector: 'ngs-formulaire-recu',
  templateUrl: './formulaire-recu.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormulaireRecuComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly enseigne = input.required<string>();
  readonly champs = input.required<readonly ChampRecu[]>();
  readonly action = input('Envoyer');
  readonly merci = input('C’est noté, à très vite.');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  readonly envoyer = output<Record<string, string>>();

  protected readonly id = 'ngs-formulaire-recu-' + compteur++;
  protected readonly reponses = signal<Readonly<Record<string, string>>>({});
  protected readonly envoye = signal(false);
  protected readonly lignes = computed(() =>
    this.champs().map((champ) => ({ ...champ, reponse: this.reponses()[champ.nom] ?? '' })),
  );
  protected readonly complet = computed(() => this.lignes().every(({ reponse }) => reponse));
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly recu = viewChild.required<ElementRef<HTMLElement>>('recu');

  protected saisir(nom: string, evenement: Event): void {
    const { value } = evenement.target as HTMLInputElement | HTMLSelectElement;
    this.envoye.set(false);
    this.reponses.update((reponses) => ({ ...reponses, [nom]: value.trim() }));
  }

  protected soumettre(evenement: Event): void {
    evenement.preventDefault();
    this.envoyer.emit({ ...this.reponses() });
    (evenement.target as HTMLFormElement).reset();
    this.#detacher();
    this.reponses.set({});
    this.envoye.set(true);
  }

  /** Une copie du reçu se déchire et tombe ; le vrai repart à zéro dans la fente. */
  #detacher(): void {
    const recu = this.recu().nativeElement;
    if (!mouvementPermis(this.#hote, this.animations()) || !recu.animate) return;
    const copie = recu.cloneNode(true) as HTMLElement;
    copie.setAttribute('aria-hidden', 'true');
    copie.style.position = 'absolute';
    copie.style.zIndex = '1';
    recu.after(copie);
    copie
      .animate(
        [
          { transform: 'none', transformOrigin: '0 0' },
          {
            transform: 'rotate(7deg)',
            transformOrigin: '0 0',
            offset: 0.24,
            easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)',
          },
          { transform: 'translate(12%, 130%) rotate(24deg)', transformOrigin: '0 0' },
        ],
        { duration: 1100, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      )
      .finished.then(
        () => copie.remove(),
        () => copie.remove(),
      );
  }
}
