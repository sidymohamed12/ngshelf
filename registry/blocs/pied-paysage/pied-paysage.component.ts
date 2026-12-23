import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';

export interface ColonnePied {
  readonly titre: string;
  readonly liens: readonly { readonly libelle: string; readonly href: string }[];
}

const LISSAGE_S = 0.14;
const RETARD_MAX_S = 0.05;
const REPOS = 0.001;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Pied de page en paysage : trois collines et un soleil, à des profondeurs différentes. Le paysage se met en
 * place quand le pied entre dans l'écran et suit le pointeur. Le décor est masqué aux lecteurs d'écran. Sans
 * script, ou mouvement coupé ou réduit : le paysage est en place, immobile.
 */
@Component({
  selector: 'ngs-pied-paysage',
  templateUrl: './pied-paysage.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiedPaysageComponent {
  /** Nom du site, en très grand. */
  readonly marque = input.required<string>();
  readonly phrase = input('');
  readonly colonnes = input<readonly ColonnePied[]>([]);
  readonly mentions = input('');
  /** Écart entre les plans, en pourcentage. */
  readonly relief = input(100, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  private readonly racine = viewChild.required<ElementRef<HTMLElement>>('racine');
  /** Entrée du pied dans l'écran, puis place du pointeur de -1 à 1. */
  #entree = 1;
  #pointeur = 0;
  #cible = 0;
  #image = 0;
  #dernier = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const demarre = signal(false);
    afterNextRender(() => {
      const document = this.racine().nativeElement.ownerDocument;
      const suivre = (): void => this.#demander();
      document.addEventListener('scroll', suivre, { capture: true, passive: true });
      document.defaultView?.addEventListener('resize', suivre, { passive: true });
      destroyRef.onDestroy(() => {
        document.removeEventListener('scroll', suivre, { capture: true });
        document.defaultView?.removeEventListener('resize', suivre);
      });
      demarre.set(true);
    });
    destroyRef.onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) cancelAnimationFrame(this.#image);
    });
    effect(() => {
      this.animations();
      this.relief();
      if (demarre()) this.#demander();
    });
  }

  protected viser(evenement: PointerEvent): void {
    if (evenement.pointerType === 'touch') return;
    const { left, width } = this.racine().nativeElement.getBoundingClientRect();
    this.#cible = width ? ((evenement.clientX - left) / width) * 2 - 1 : 0;
    this.#demander();
  }

  protected quitter(): void {
    this.#cible = 0;
    this.#demander();
  }

  #demander(): void {
    if (this.#image) return;
    this.#dernier = 0;
    this.#image = requestAnimationFrame((t) => this.#pas(t));
  }

  /** Part du pied déjà entrée dans l'écran, de 0 à 1. */
  #lireEntree(): number {
    const racine = this.racine().nativeElement;
    const ecran = racine.ownerDocument.defaultView?.innerHeight ?? 0;
    const { top, height } = racine.getBoundingClientRect();
    const course = Math.min(height, ecran);
    return course ? Math.min(1, Math.max(0, (ecran - top) / course)) : 1;
  }

  #pas(t: number): void {
    this.#image = 0;
    const permis = mouvementPermis(this.racine().nativeElement, this.animations());
    const entree = permis ? this.#lireEntree() : 1;
    const cible = permis ? this.#cible : 0;
    const ecoule = this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : 1 / 60;
    const part = permis ? 1 - Math.exp(-ecoule / LISSAGE_S) : 1;
    this.#dernier = t;
    this.#entree += (entree - this.#entree) * part;
    this.#pointeur += (cible - this.#pointeur) * part;
    const calme =
      Math.abs(entree - this.#entree) < REPOS && Math.abs(cible - this.#pointeur) < REPOS;
    if (calme) {
      this.#entree = entree;
      this.#pointeur = cible;
    }
    const { style } = this.racine().nativeElement;
    const force = Math.max(0, this.relief()) / 100;
    style.setProperty('--recul', ((1 - this.#entree) * force).toFixed(4));
    style.setProperty('--vue', (this.#pointeur * force).toFixed(4));
    if (!calme) this.#image = requestAnimationFrame((suivant) => this.#pas(suivant));
  }
}
