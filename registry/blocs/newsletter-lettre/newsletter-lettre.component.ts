import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

let compteur = 0;

const COURRIEL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Inscription à une lettre d'information, écrite sur la lettre elle-même. Une fois l'adresse valable, la
 * lettre part dans son enveloppe et le message de confirmation reçoit le focus. L'erreur est écrite sous le
 * champ et annoncée. Mouvement coupé ou réduit : l'enveloppe timbrée remplace la lettre d'un coup.
 */
@Component({
  selector: 'ngs-newsletter-lettre',
  templateUrl: './newsletter-lettre.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewsletterLettreComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Extrait écrit en haut de la lettre, 160 signes au plus. */
  readonly apercu = input('');
  readonly libelle = input('Votre adresse e-mail');
  readonly exemple = input('awa@exemple.sn');
  readonly action = input('Recevoir la lettre');
  /** Message affiché sur l'enveloppe. */
  readonly merci = input('C’est posté. À bientôt.');
  /** Émis avec l'adresse saisie, une fois valable. */
  readonly inscrire = output<string>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-newsletter-lettre-' + compteur++;
  protected readonly erreur = signal('');
  /** Adresse inscrite ; vide tant que la lettre n'est pas partie. */
  protected readonly adresse = signal('');

  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');
  private readonly message = viewChild.required<ElementRef<HTMLElement>>('message');

  protected poster(evenement: Event): void {
    evenement.preventDefault();
    if (this.adresse()) return;
    const champ = this.champ().nativeElement;
    const adresse = champ.value.trim();
    if (!COURRIEL.test(adresse)) {
      this.erreur.set(
        adresse
          ? 'Cette adresse est incomplète : il manque « @ » ou la fin, comme « .fr ».'
          : 'Écrivez votre adresse pour recevoir la lettre.',
      );
      champ.focus();
      return;
    }
    this.erreur.set('');
    this.adresse.set(adresse);
    this.inscrire.emit(adresse);
    this.message().nativeElement.focus({ preventScroll: true });
  }
}
