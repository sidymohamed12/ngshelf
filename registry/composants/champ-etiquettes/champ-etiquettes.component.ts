import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

interface Etiquette {
  readonly cle: number;
  readonly texte: string;
  readonly part: boolean;
}

let compteur = 0;
const SORTIE_MS = 280;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Champ à étiquettes : Entrée ou virgule ajoute, Retour arrière dans un champ vide retire la dernière. Mouvement
 * coupé ou réduit : les étiquettes apparaissent et disparaissent d'un coup.
 */
@Component({
  selector: 'ngs-champ-etiquettes',
  templateUrl: './champ-etiquettes.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChampEtiquettesComponent {
  readonly libelle = input.required<string>();
  readonly aide = input('');
  /** Étiquettes posées, à liaison bidirectionnelle `[(valeurs)]`. */
  readonly valeurs = model<readonly string[]>([]);
  readonly maximum = input(8, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-champ-etiquettes-' + compteur++;
  protected readonly etiquettes = signal<readonly Etiquette[]>([]);
  protected readonly message = signal('');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #injecteur = inject(Injector);
  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');
  readonly #minuteries = new Set<ReturnType<typeof setTimeout>>();
  #cle = 0;

  constructor() {
    // La liste affichée suit la valeur ; les étiquettes qui partent y restent le temps de leur sortie.
    effect(() => {
      const valeurs = this.valeurs();
      untracked(() => this.#accorder(valeurs));
    });
    inject(DestroyRef).onDestroy(() => this.#minuteries.forEach((une) => clearTimeout(une)));
  }

  protected frapper(evenement: KeyboardEvent): void {
    const champ = this.champ().nativeElement;
    if (evenement.isComposing) return;
    if (evenement.key === 'Enter' || evenement.key === ',') {
      if (evenement.key === ',' || champ.value.trim()) evenement.preventDefault();
      this.ajouter();
    } else if (evenement.key === 'Backspace' && !champ.value) {
      const dernier = this.valeurs().at(-1);
      if (dernier !== undefined) this.retirer(dernier);
    }
  }

  protected ajouter(): void {
    const champ = this.champ().nativeElement;
    const texte = champ.value.trim();
    if (!texte) return;
    if (this.valeurs().some((valeur) => valeur.toLowerCase() === texte.toLowerCase())) {
      this.message.set(`« ${texte} » est déjà dans la liste.`);
      return;
    }
    if (this.valeurs().length >= this.maximum()) {
      this.message.set(`${this.maximum()} étiquettes au plus. Retirez-en une pour continuer.`);
      return;
    }
    champ.value = '';
    this.valeurs.set([...this.valeurs(), texte]);
    this.message.set(`${texte} ajouté.`);
  }

  protected retirer(texte: string): void {
    this.valeurs.set(this.valeurs().filter((valeur) => valeur !== texte));
    this.message.set(`${texte} retiré.`);
    this.champ().nativeElement.focus({ preventScroll: true });
  }

  #accorder(valeurs: readonly string[]): void {
    const avant = this.etiquettes();
    const premier = !this.#cle;
    const joue = !premier && mouvementPermis(this.#hote, this.animations());
    const gardees = avant
      .map((une) => (valeurs.includes(une.texte) ? une : { ...une, part: true }))
      .filter((une) => !une.part || joue);
    const presentes = new Set(gardees.filter(({ part }) => !part).map(({ texte }) => texte));
    const nouvelles = valeurs
      .filter((texte) => !presentes.has(texte))
      .map((texte) => ({ cle: ++this.#cle, texte, part: false }));
    this.etiquettes.set([...gardees, ...nouvelles]);
    this.#cle ||= 1;
    if (!joue) return;
    if (nouvelles.length) this.#faireEntrer(nouvelles.map(({ cle }) => cle));
    if (gardees.some(({ part }) => part)) this.#nettoyer();
  }

  #faireEntrer(cles: readonly number[]): void {
    const jouer = (): void => {
      for (const cle of cles) {
        const pastille = this.#hote.querySelector(`[data-cle="${cle}"]`);
        pastille?.animate?.(
          [
            { transform: 'translateX(1.5rem) scale(0.4)', opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 460, easing: 'cubic-bezier(0.2, 1.6, 0.4, 1)', fill: 'backwards' },
        );
      }
    };
    afterNextRender(jouer, { injector: this.#injecteur });
  }

  #nettoyer(): void {
    const minuterie = setTimeout(() => {
      this.#minuteries.delete(minuterie);
      const valeurs = this.valeurs();
      this.etiquettes.update((toutes) =>
        toutes
          .filter(({ part, texte }) => !part || valeurs.includes(texte))
          .filter(({ part }) => !part),
      );
    }, SORTIE_MS);
    this.#minuteries.add(minuterie);
  }
}
