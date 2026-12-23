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
  model,
  numberAttribute,
  output,
  viewChild,
} from '@angular/core';

export interface MentionBillet {
  readonly libelle: string;
  readonly valeur: string;
}

let compteur = 0;

const SEUIL_GLISSE = 5;
/** Angle du talon par pixel tiré, puis angle où les dernières fibres cèdent, en degrés. */
const DEGRES_PAR_PIXEL = 0.13;
const ANGLE_MAX = 15;
const CONFETTIS = 14;
const RESSORT = 'cubic-bezier(.22, 1.4, .36, 1)';

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Appel à l'action en forme de billet : on tire le talon, qui pivote sur ses dernières fibres puis se déchire
 * et tombe, et découvre la confirmation. Un clic, Entrée ou Espace le détachent aussi : le talon est un vrai
 * bouton. Sous 48 rem, il passe sous le billet et se tire vers le bas. Mouvement coupé ou réduit : le talon
 * laisse sa place à la confirmation, sans chute.
 */
@Component({
  selector: 'ngs-billet-detachable',
  templateUrl: './billet-detachable.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BilletDetachableComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Photo du billet, décorative ; vide pour s'en passer. */
  readonly image = input('');
  /** Deux à quatre mentions : date, heure, lieu… */
  readonly mentions = input<readonly MentionBillet[]>([]);
  /** Texte du talon. */
  readonly action = input('Réserver');
  /** Aide sous l'action. */
  readonly aide = input('Tirez pour détacher');
  readonly confirmation = input('Place réservée');
  readonly confirmationTexte = input('');
  /** Effort pour déchirer le talon, en pourcentage. */
  readonly resistance = input(100, { transform: numberAttribute });
  /** Vrai une fois le talon détaché ; remettez-le à faux pour un billet neuf. Liaison `[(detache)]`. */
  readonly detache = model(false);
  /** Émis quand le visiteur détache le talon : c'est là que la réservation part. */
  readonly reserve = output<void>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-billet-detachable-' + compteur++;
  protected readonly confettis = Array.from({ length: CONFETTIS }, (_, i) => i);

  private readonly talon = viewChild.required<ElementRef<HTMLButtonElement>>('talon');
  private readonly recu = viewChild.required<ElementRef<HTMLElement>>('recu');
  readonly #injector = inject(Injector);

  #glisse: { x: number; y: number; angle: number; bouge: boolean } | null = null;
  /** Un glissé se termine par un clic du navigateur : il ne compte pas. */
  #ignorerClic = false;
  #chute: Animation | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#chute?.cancel());
  }

  protected saisir(evenement: PointerEvent): void {
    this.#ignorerClic = false;
    if (evenement.button !== 0 || this.detache() || this.#chute || !this.#permis()) return;
    this.#glisse = { x: evenement.clientX, y: evenement.clientY, angle: 0, bouge: false };
  }

  protected tirer(evenement: PointerEvent): void {
    const glisse = this.#glisse;
    if (!glisse) return;
    const talon = this.talon().nativeElement;
    const dx = evenement.clientX - glisse.x;
    const dy = evenement.clientY - glisse.y;
    if (!glisse.bouge) {
      if (Math.hypot(dx, dy) < SEUIL_GLISSE) return;
      glisse.bouge = this.#ignorerClic = true;
      talon.setPointerCapture?.(evenement.pointerId);
    }
    const tirage = Math.max(0, this.#dessous() ? dy : dx + dy * 0.3);
    glisse.angle = (tirage * DEGRES_PAR_PIXEL * 100) / Math.max(10, this.resistance());
    if (glisse.angle >= ANGLE_MAX) {
      this.#glisse = null;
      this.#dechirer(ANGLE_MAX);
      return;
    }
    talon.style.transform = this.#pivoter(glisse.angle);
  }

  protected lacher(): void {
    const glisse = this.#glisse;
    this.#glisse = null;
    if (!glisse?.bouge) return;
    const talon = this.talon().nativeElement;
    talon.style.transform = '';
    talon.animate?.(
      { transform: [this.#pivoter(glisse.angle), 'none'] },
      { duration: 480, easing: RESSORT },
    );
  }

  protected activer(evenement: MouseEvent): void {
    if (this.#ignorerClic && evenement.detail > 0) {
      this.#ignorerClic = false;
      return;
    }
    if (!this.detache() && !this.#chute) this.#dechirer(0);
  }

  #permis(): boolean {
    return mouvementPermis(this.talon().nativeElement, this.animations());
  }

  /** Le talon est-il passé sous le billet ? */
  #dessous(): boolean {
    const souche = this.talon().nativeElement.parentElement;
    const corps = souche?.previousElementSibling as HTMLElement | null | undefined;
    return souche?.offsetLeft === corps?.offsetLeft;
  }

  /** Le talon tient encore par le bas ; passé sous le billet, il tient par la droite. */
  #pivoter(angle: number): string {
    return `rotate(${(this.#dessous() ? -angle : angle).toFixed(2)}deg)`;
  }

  #dechirer(depart: number): void {
    const talon = this.talon().nativeElement;
    talon.style.transform = '';
    if (typeof talon.animate !== 'function' || !this.#permis()) {
      this.#finir();
      return;
    }
    const cote = this.#dessous() ? -1 : 1;
    const ouvert = this.#pivoter(ANGLE_MAX);
    const pivot = depart ? 0 : 0.24;
    this.#chute = talon.animate(
      [
        { transform: this.#pivoter(depart), offset: 0, easing: 'cubic-bezier(.5, 0, .7, .4)' },
        ...(pivot ? [{ transform: ouvert, offset: pivot }] : []),
        {
          transform: `translate(${cote * 34}px, -14px) rotate(${cote * 21}deg)`,
          offset: pivot + 0.16,
          easing: 'cubic-bezier(.5, 0, .9, .6)',
        },
        {
          transform: `translate(${cote * 90}px, 34rem) rotate(${cote * 58}deg)`,
          opacity: 1,
          offset: 0.94,
        },
        { transform: `translate(${cote * 96}px, 38rem) rotate(${cote * 62}deg)`, opacity: 0 },
      ],
      { duration: depart ? 820 : 1080 },
    );
    this.#eparpiller(depart ? 0 : 230);
    this.#chute.onfinish = () => this.#finir();
  }

  /** Les ronds de la perforation sautent quand elle cède. */
  #eparpiller(delay: number): void {
    const dessous = this.#dessous();
    this.recu()
      .nativeElement.querySelectorAll<HTMLElement>('[data-confetti]')
      .forEach((confetti, i) => {
        const place = (i + 0.5) / CONFETTIS;
        const hasard = (i * 0.618) % 1;
        const elan = (hasard - 0.35) * 120;
        confetti.style[dessous ? 'left' : 'top'] = `${place * 100}%`;
        confetti.style[dessous ? 'top' : 'left'] = '0';
        confetti.animate?.(
          [
            { opacity: 1, transform: 'none', easing: 'cubic-bezier(.2, .8, .5, 1)' },
            {
              opacity: 1,
              offset: 0.3,
              transform: `translate(${elan * 0.6}px, ${-20 - hasard * 46}px)`,
              easing: 'cubic-bezier(.5, 0, .9, .6)',
            },
            { opacity: 0, transform: `translate(${elan}px, ${190 + hasard * 120}px)` },
          ],
          { duration: 900 + hasard * 420, delay: delay + place * 90 },
        );
      });
  }

  #finir(): void {
    this.#chute = null;
    const avaitFocus = this.talon().nativeElement === document.activeElement;
    this.detache.set(true);
    this.reserve.emit();
    if (!avaitFocus) return;
    // Le bouton n'est plus là : le focus passe à la confirmation.
    afterNextRender(() => this.recu().nativeElement.focus({ preventScroll: true }), {
      injector: this.#injector,
    });
  }
}
