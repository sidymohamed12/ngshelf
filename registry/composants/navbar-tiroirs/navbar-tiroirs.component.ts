import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';

export interface LienTiroir {
  readonly libelle: string;
  readonly href: string;
}

export interface RubriqueTiroir {
  readonly titre: string;
  readonly liens: readonly LienTiroir[];
}

let compteur = 0;

/**
 * Barre de navigation qui se déplie en cartes. Échap, un clic au-dehors ou le départ du focus la referment.
 * Mouvement coupé ou réduit : elle s'ouvre et se ferme d'un coup.
 */
@Component({
  selector: 'ngs-navbar-tiroirs',
  templateUrl: './navbar-tiroirs.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarTiroirsComponent {
  readonly marque = input.required<string>();
  readonly accueil = input('/');
  readonly rubriques = input.required<readonly RubriqueTiroir[]>();
  readonly action = input('');
  readonly lienAction = input('/');
  /** Vrai quand les cartes sont dépliées, à liaison bidirectionnelle `[(ouverte)]`. */
  readonly ouverte = model(false);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-navbar-tiroirs-' + compteur++;
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly bouton = viewChild.required<ElementRef<HTMLButtonElement>>('bouton');

  constructor() {
    const document = inject(DOCUMENT);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const dehors = (evenement: Event): void => {
        if (!this.#hote.contains(evenement.target as Node)) this.ouverte.set(false);
      };
      document.addEventListener('pointerdown', dehors);
      destroyRef.onDestroy(() => document.removeEventListener('pointerdown', dehors));
    });
  }

  protected echapper(): void {
    if (!this.ouverte()) return;
    this.ouverte.set(false);
    this.bouton().nativeElement.focus();
  }

  protected quitter({ relatedTarget }: FocusEvent): void {
    if (relatedTarget && !this.#hote.contains(relatedTarget as Node)) this.ouverte.set(false);
  }
}
