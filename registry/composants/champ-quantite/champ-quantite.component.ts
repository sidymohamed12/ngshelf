import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  viewChild,
} from '@angular/core';

let compteur = 0;

const CHIFFRES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
/** Page précédente et suivante avancent de dix pas. */
const GRAND_PAS = 10;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Réglage de quantité, au clic ou au clavier (flèches, Début, Fin, Page). Mouvement coupé ou réduit : les
 * chiffres changent d'un coup.
 */
@Component({
  selector: 'ngs-champ-quantite',
  templateUrl: './champ-quantite.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChampQuantiteComponent {
  readonly libelle = input.required<string>();
  /** Quantité, à liaison bidirectionnelle `[(valeur)]`. */
  readonly valeur = model(1);
  readonly minimum = input(0, { transform: numberAttribute });
  readonly maximum = input(99, { transform: numberAttribute });
  readonly pas = input(1, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-champ-quantite-' + compteur++;
  protected readonly chiffres = CHIFFRES;
  /** Un rouleau par rang décimal du maximum ; ceux de gauche se referment quand ils ne servent pas. */
  protected readonly rouleaux = computed(() => {
    const rangs = String(Math.max(this.maximum(), 1)).length;
    const texte = String(this.valeur());
    return Array.from({ length: rangs }, (_, i) => {
      const chiffre = texte[texte.length - rangs + i];
      return { cle: rangs - i, chiffre: Number(chiffre ?? 0), utile: chiffre !== undefined };
    });
  });
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly cadran = viewChild.required<ElementRef<HTMLElement>>('cadran');

  protected changer(ecart: number): void {
    this.#poser(this.valeur() + ecart * this.pas(), ecart);
  }

  protected frapper(evenement: KeyboardEvent): void {
    const actions: Readonly<Record<string, () => void>> = {
      ArrowUp: () => this.changer(1),
      ArrowRight: () => this.changer(1),
      ArrowDown: () => this.changer(-1),
      ArrowLeft: () => this.changer(-1),
      PageUp: () => this.changer(GRAND_PAS),
      PageDown: () => this.changer(-GRAND_PAS),
      Home: () => this.#poser(this.minimum(), -1),
      End: () => this.#poser(this.maximum(), 1),
    };
    const action = actions[evenement.key];
    if (!action) return;
    evenement.preventDefault();
    action();
  }

  #poser(voulue: number, sens: number): void {
    const valeur = Math.min(Math.max(voulue, this.minimum()), this.maximum());
    if (valeur !== this.valeur()) this.valeur.set(valeur);
    else this.#buter(sens);
  }

  /** La limite se sent : le compteur part un peu et revient. */
  #buter(sens: number): void {
    if (!mouvementPermis(this.#hote, this.animations())) return;
    const y = `${Math.sign(sens) * -0.22}em`;
    this.cadran().nativeElement.animate?.(
      [{ translate: '0 0' }, { translate: `0 ${y}`, offset: 0.3 }, { translate: '0 0' }],
      { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }
}
