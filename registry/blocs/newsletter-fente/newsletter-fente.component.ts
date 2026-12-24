import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';

let compteur = 0;

const ADRESSE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Bandeau d'inscription qui se fend sur son formulaire. Échap le referme et rend le focus au bouton. Les deux
 * moitiés du titre sont décoratives. Mouvement coupé ou réduit : le formulaire apparaît d'un coup.
 */
@Component({
  selector: 'ngs-newsletter-fente',
  templateUrl: './newsletter-fente.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewsletterFenteComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly merci = input('C’est noté');
  readonly libelleOuvrir = input('S’inscrire');
  readonly libelleEnvoyer = input('Envoyer');
  /** Vrai quand la fente est ouverte, à liaison bidirectionnelle `[(ouverte)]`. */
  readonly ouverte = model(false);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Adresse valable, à l'envoi. */
  readonly inscrire = output<string>();

  protected readonly id = 'ngs-newsletter-fente-' + compteur++;
  protected readonly inscrit = signal(false);
  protected readonly erreur = signal('');
  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');
  private readonly bouton = viewChild.required<ElementRef<HTMLButtonElement>>('bouton');
  private readonly annonce = viewChild.required<ElementRef<HTMLElement>>('annonce');
  readonly #injecteur = inject(Injector);

  protected ouvrir(): void {
    this.ouverte.set(true);
    this.#viser(() => this.champ());
  }

  protected fermer(): void {
    if (!this.ouverte()) return;
    this.ouverte.set(false);
    this.erreur.set('');
    this.#viser(() => this.bouton());
  }

  protected envoyer(evenement: Event): void {
    evenement.preventDefault();
    const adresse = this.champ().nativeElement.value.trim();
    if (!ADRESSE.test(adresse)) {
      this.erreur.set('Écrivez une adresse complète, comme nom@exemple.fr.');
      this.champ().nativeElement.focus();
      return;
    }
    this.erreur.set('');
    this.inscrit.set(true);
    this.ouverte.set(false);
    this.inscrire.emit(adresse);
    this.#viser(() => this.annonce());
  }

  /** Le focus attend le rendu : la cible n'est plus inerte. */
  #viser(cible: () => ElementRef<HTMLElement>): void {
    afterNextRender(() => cible().nativeElement.focus({ preventScroll: true }), {
      injector: this.#injecteur,
    });
  }
}
