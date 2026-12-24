import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';

export interface RegleMotDePasse {
  readonly texte: string;
  readonly motif: RegExp;
}

const REGLES: readonly RegleMotDePasse[] = [
  { texte: 'Douze caractères', motif: /^.{12,}$/ },
  { texte: 'Un chiffre', motif: /\d/ },
  { texte: 'Une majuscule', motif: /\p{Lu}/u },
];

let compteur = 0;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Champ de mot de passe natif. Les règles tenues sont annoncées. Mouvement coupé ou réduit : tout change d'un coup.
 */
@Component({
  selector: 'ngs-champ-mot-de-passe',
  templateUrl: './champ-mot-de-passe.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChampMotDePasseComponent {
  readonly libelle = input.required<string>();
  readonly regles = input(REGLES);
  readonly autocomplete = input('new-password');
  /** Saisie, à liaison bidirectionnelle `[(valeur)]`. */
  readonly valeur = model('');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-champ-mot-de-passe-' + compteur++;
  protected readonly visible = signal(false);
  protected readonly etats = computed(() =>
    this.regles().map(({ texte, motif }) => ({ texte, tenue: motif.test(this.valeur()) })),
  );
  protected readonly tenues = computed(() => this.etats().filter(({ tenue }) => tenue).length);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');

  protected basculer(): void {
    this.visible.update((visible) => !visible);
    if (!mouvementPermis(this.#hote, this.animations())) return;
    // Le texte se dévoile depuis l'œil, à droite.
    this.champ().nativeElement.animate?.(
      [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)' }],
      { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }

  protected saisir(evenement: Event): void {
    this.valeur.set((evenement.target as HTMLInputElement).value);
  }
}
