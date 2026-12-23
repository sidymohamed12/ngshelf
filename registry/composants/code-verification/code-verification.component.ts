import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  output,
  untracked,
  viewChild,
} from '@angular/core';

export type EtatCode = 'saisie' | 'verification' | 'valide' | 'erreur';

let compteur = 0;

const COURBE = 'cubic-bezier(.22, 1, .36, 1)';
/** Décalage entre deux chiffres, quand plusieurs arrivent d'un coup (collage, SMS). */
const ECART_MS = 55;
/** Touches qui sortiraient le curseur de la fin : la saisie se fait toujours à la suite. */
const DEPLACEMENTS: readonly string[] = ['ArrowLeft', 'ArrowUp', 'Home'];

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Code de vérification à usage unique : chaque chiffre bascule dans sa case, une vague parcourt les cases pendant
 * le contrôle, et un code juste les réunit en une seule pastille cochée. Un code faux les secoue, puis les chiffres
 * tombent. Un seul vrai champ porte la saisie : collage, remplissage depuis un SMS et lecteurs d'écran marchent
 * comme dans un champ ordinaire. Le contrôle du code reste à votre serveur : passez son résultat dans `etat`.
 */
@Component({
  selector: 'ngs-code-verification',
  templateUrl: './code-verification.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CodeVerificationComponent {
  readonly label = input.required<string>();
  /** Consigne sous les cases, remplacée par les messages d'état. */
  readonly aide = input('');
  /** Nombre de chiffres. */
  readonly longueur = input(6, { transform: numberAttribute });
  /** Chiffres saisis, à liaison bidirectionnelle `[(code)]`. */
  readonly code = model('');
  /** État du contrôle ; revient seul à `saisie` quand on retape après une erreur. Liaison `[(etat)]`. */
  readonly etat = model<EtatCode>('saisie');
  readonly messageVerification = input('Vérification…');
  readonly messageValide = input('Code vérifié');
  readonly messageErreur = input('Ce code ne correspond pas. Réessayez.');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Émis avec le code quand la dernière case est remplie. */
  readonly complet = output<string>();

  protected readonly id = 'ngs-code-verification-' + compteur++;
  protected readonly cases = computed(() =>
    Array.from({ length: Math.max(1, this.longueur()) }, (_, i) => this.code()[i] ?? ''),
  );
  protected readonly occupe = computed(
    () => this.etat() === 'verification' || this.etat() === 'valide',
  );
  protected readonly message = computed(() => {
    const messages: Record<EtatCode, string> = {
      saisie: this.aide(),
      verification: this.messageVerification(),
      valide: this.messageValide(),
      erreur: this.messageErreur(),
    };
    return messages[this.etat()];
  });

  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  #affiches = 0;
  #vague: Animation[] = [];

  constructor() {
    afterRenderEffect(() => {
      const nombre = this.code().length;
      untracked(() => this.#basculer(nombre));
    });
    afterRenderEffect(() => {
      const etat = this.etat();
      untracked(() => this.#jouer(etat));
    });
  }

  protected saisir(): void {
    const champ = this.champ().nativeElement;
    const code = champ.value.replace(/\D/g, '').slice(0, this.longueur());
    champ.value = code;
    if (code === this.code()) return;
    this.code.set(code);
    if (this.etat() === 'erreur') this.etat.set('saisie');
    if (code.length === this.longueur()) this.complet.emit(code);
  }

  protected retenir(evenement: KeyboardEvent): void {
    if (DEPLACEMENTS.includes(evenement.key)) evenement.preventDefault();
  }

  protected placer(): void {
    const champ = this.champ().nativeElement;
    champ.setSelectionRange(champ.value.length, champ.value.length);
  }

  #elements(nom: string): Element[] {
    return [...this.#hote.querySelectorAll(`[data-${nom}]`)];
  }

  #permis(): boolean {
    return (
      typeof this.#hote.animate === 'function' && mouvementPermis(this.#hote, this.animations())
    );
  }

  /** Les chiffres ajoutés basculent dans leur case, l'un après l'autre. */
  #basculer(nombre: number): void {
    const depuis = this.#affiches;
    this.#affiches = nombre;
    if (nombre <= depuis || !this.#permis()) return;
    this.#elements('chiffre')
      .slice(depuis, nombre)
      .forEach((chiffre, i) =>
        chiffre.animate(
          [
            { opacity: 0, transform: 'translateY(-70%) rotateX(95deg) scale(1.3)' },
            { opacity: 1, offset: 0.55, transform: 'translateY(8%) rotateX(-22deg) scale(1)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 460, delay: i * ECART_MS, easing: COURBE, fill: 'backwards' },
        ),
      );
  }

  #jouer(etat: EtatCode): void {
    this.#vague.forEach((animation) => animation.cancel());
    this.#vague = [];
    if (etat === 'verification' && this.#permis()) {
      this.#vague = this.#elements('case').map((element, i) =>
        element.animate(
          [
            { transform: 'none' },
            { transform: 'translateY(-14%)', offset: 0.2 },
            { transform: 'none', offset: 0.45 },
            { transform: 'none' },
          ],
          { duration: 1100, delay: i * 80, easing: 'ease-in-out', iterations: Infinity },
        ),
      );
    }
    if (etat === 'erreur') void this.#refuser();
  }

  /** Secousse, chute des chiffres, puis cases vides : on retape sans avoir à effacer. */
  async #refuser(): Promise<void> {
    if (this.#permis()) {
      const secousse = this.#elements('case').map((element, i) =>
        element.animate(
          {
            transform: [0, -9, 8, -6, 4, -2, 0].map((x) => `translateX(${x}px)`),
          },
          { duration: 440, delay: i * 14, easing: 'ease-out' },
        ),
      );
      const chute = this.#elements('chiffre').map((element, i) =>
        element.animate(
          [
            { opacity: 1, transform: 'none' },
            { opacity: 0, transform: `translateY(120%) rotate(${i % 2 ? 24 : -20}deg)` },
          ],
          {
            duration: 340,
            delay: 420 + i * 28,
            easing: 'cubic-bezier(.5, 0, .9, .5)',
            fill: 'forwards',
          },
        ),
      );
      await Promise.allSettled([...secousse, ...chute].map((animation) => animation.finished));
      chute.forEach((animation) => animation.cancel());
    }
    if (this.etat() === 'erreur') this.code.set('');
  }
}
