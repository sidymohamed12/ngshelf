import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

let compteur = 0;

const CACHET_MS = 420;
const LECTURE_MS = 1250;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Inscription par e-mail sur une carte postale. Mouvement coupé ou réduit : la carte se retourne d'un coup.
 */
@Component({
  selector: 'ngs-newsletter-tampon',
  templateUrl: './newsletter-tampon.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewsletterTamponComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly image = input.required<string>();
  readonly action = input('Poster ma carte');
  readonly merci = input('La première part dimanche.');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  readonly inscrire = output<string>();

  protected readonly id = 'ngs-newsletter-tampon-' + compteur++;
  protected readonly etat = signal<'ecrire' | 'cachet' | 'dos'>('ecrire');
  protected readonly erreur = signal('');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #injecteur = inject(Injector);
  private readonly carte = viewChild.required<ElementRef<HTMLElement>>('carte');
  private readonly cachet = viewChild.required<ElementRef<HTMLElement>>('cachet');
  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');
  private readonly retour = viewChild.required<ElementRef<HTMLElement>>('retour');
  #minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#minuterie));
  }

  protected soumettre(evenement: Event): void {
    evenement.preventDefault();
    if (this.etat() !== 'ecrire') return;
    const { value, validity } = this.champ().nativeElement;
    if (!value.trim() || !validity.valid) {
      this.erreur.set('Il manque une adresse, comme awa@exemple.sn.');
      this.champ().nativeElement.focus();
      return;
    }
    this.inscrire.emit(value.trim());
    if (!mouvementPermis(this.#hote, this.animations())) return this.#montrer('dos', this.retour());
    this.etat.set('cachet');
    this.#frapper();
    this.#minuterie = setTimeout(() => this.#montrer('dos', this.retour()), LECTURE_MS);
  }

  protected recommencer(): void {
    this.champ().nativeElement.value = '';
    this.#montrer('ecrire', this.champ());
  }

  /** Change de face, puis donne le focus à ce qu'elle montre. */
  #montrer(etat: 'ecrire' | 'dos', cible: ElementRef<HTMLElement>): void {
    this.etat.set(etat);
    afterNextRender(() => cible.nativeElement.focus({ preventScroll: true }), {
      injector: this.#injecteur,
    });
  }

  #frapper(): void {
    this.cachet().nativeElement.animate?.(
      [
        { transform: 'translateY(-14rem) scale(3.4) rotate(16deg)', opacity: 0 },
        { transform: 'translateY(-10rem) scale(2.8) rotate(12deg)', opacity: 1, offset: 0.3 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: CACHET_MS, easing: 'cubic-bezier(0.6, 0, 0.9, 0.4)' },
    );
    this.carte().nativeElement.animate?.(
      [
        { transform: 'none' },
        { transform: 'rotate(2.6deg) translateY(0.75rem) scale(0.975)' },
        { transform: 'rotate(-1.2deg) translateY(-0.25rem)' },
        { transform: 'none' },
      ],
      { duration: 480, delay: CACHET_MS, easing: 'ease-out' },
    );
  }
}
