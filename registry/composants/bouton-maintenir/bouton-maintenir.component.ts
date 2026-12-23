import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  untracked,
  viewChild,
} from '@angular/core';

let compteur = 0;

const RETARD_MAX_S = 0.05;
/** Points du bord liquide : assez pour une vague lisse, peu pour le navigateur. */
const POINTS_BORD = 14;
const AMPLITUDE = 11;
/** Relâché trop tôt, le liquide redescend plus vite qu'il n'est monté. */
const RETOUR = 2.2;
const DEUX_PI = Math.PI * 2;
const GOUTTES = 12;
const RESSORT = 'cubic-bezier(.22, 1, .36, 1)';

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Bouton à maintenir pour confirmer une action qui ne s'annule pas : tant qu'on appuie, un liquide le remplit ;
 * relâché trop tôt, il se vide ; plein, il éclabousse et l'action part. À la souris, au doigt, ou en gardant
 * Entrée ou Espace enfoncée. Une aide technique qui « clique » sans pouvoir maintenir lance le remplissage,
 * qu'un second clic arrête. Mouvement coupé ou réduit : un bord droit, sans vague ni gouttes.
 */
@Component({
  selector: 'ngs-bouton-maintenir',
  templateUrl: './bouton-maintenir.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoutonMaintenirComponent {
  readonly libelle = input.required<string>();
  /** Texte une fois l'action confirmée. */
  readonly libelleFait = input('C’est fait');
  /** Consigne lue par les lecteurs d'écran. */
  readonly aide = input('Maintenez le bouton pour confirmer.');
  /** Durée d'appui, en millisecondes. */
  readonly duree = input(1400, { transform: numberAttribute });
  readonly ton = input<'action' | 'danger'>('action');
  /** Vrai une fois l'action confirmée ; remettez-le à faux pour réarmer. Liaison `[(fait)]`. */
  readonly fait = model(false);
  readonly inactif = input(false, { transform: booleanAttribute });
  /** false : bord droit, sans vague ni gouttes (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  readonly confirme = output<void>();

  protected readonly id = 'ngs-bouton-maintenir-' + compteur++;
  protected readonly gouttes = Array.from({ length: GOUTTES }, (_, i) => i);

  private readonly bouton = viewChild.required<ElementRef<HTMLButtonElement>>('bouton');
  private readonly plein = viewChild.required<ElementRef<HTMLElement>>('plein');

  #appuye = false;
  /** Remplissage lancé par un clic sans appui (aide technique). */
  #auto = false;
  #niveau = 0;
  #temps = 0;
  #image = 0;
  #dernier = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) this.#fenetre()?.cancelAnimationFrame(this.#image);
    });
    effect(() => {
      const fait = this.fait();
      untracked(() => {
        if (fait && this.#niveau < 1) this.#poser(1);
        else if (!fait && this.#niveau >= 1) this.#reveiller();
      });
    });
  }

  protected appuyer(evenement: PointerEvent): void {
    if (evenement.button === 0) this.#presser();
  }

  protected relacher(): void {
    this.#appuye = this.#auto = false;
    this.#reveiller();
  }

  protected touche(evenement: KeyboardEvent): void {
    if (evenement.key !== 'Enter' && evenement.key !== ' ') return;
    evenement.preventDefault();
    if (!evenement.repeat) this.#presser();
  }

  protected relacherTouche(evenement: KeyboardEvent): void {
    if (evenement.key !== 'Enter' && evenement.key !== ' ') return;
    evenement.preventDefault();
    this.relacher();
  }

  /** Un vrai clic a un `detail` d'au moins 1 : à 0, il vient d'une aide technique ou d'un script. */
  protected activer(evenement: MouseEvent): void {
    if (evenement.detail > 0) return;
    if (this.#auto) {
      this.relacher();
      return;
    }
    this.#auto = true;
    this.#presser();
  }

  #presser(): void {
    if (this.fait() || this.inactif()) return;
    if (this.#niveau >= 1) this.#poser(0);
    this.#appuye = true;
    this.#reveiller();
  }

  #fenetre(): Window | null {
    return this.bouton().nativeElement.ownerDocument.defaultView;
  }

  #reveiller(): void {
    const fenetre = this.#fenetre();
    if (this.#image || !fenetre) return;
    this.#dernier = 0;
    this.#image = fenetre.requestAnimationFrame((t) => this.#pas(t));
  }

  #pas(t: number): void {
    this.#image = 0;
    const ecoule = this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : 0;
    this.#dernier = t;
    this.#temps += ecoule;
    if (this.fait()) return;
    const sens = this.#appuye ? 1 : -RETOUR;
    const pas = (ecoule * 1000 * sens) / Math.max(1, this.duree());
    this.#poser(Math.min(1, Math.max(0, this.#niveau + pas)));
    // Sans appui, le bouton se vide après un réarmement : il ne doit pas confirmer une seconde fois.
    if (this.#niveau >= 1 && this.#appuye) {
      this.#confirmer();
      return;
    }
    if (this.#niveau > 0 || this.#appuye) {
      this.#image = this.#fenetre()?.requestAnimationFrame((suivant) => this.#pas(suivant)) ?? 0;
    }
  }

  #confirmer(): void {
    this.#appuye = this.#auto = false;
    this.fait.set(true);
    this.confirme.emit();
    const bouton = this.bouton().nativeElement;
    if (typeof bouton.animate !== 'function' || !mouvementPermis(bouton, this.animations())) return;
    bouton.animate(
      { transform: ['scale(.955)', 'scale(1.05)', 'scale(.99)', 'none'] },
      { duration: 520, easing: 'ease-out' },
    );
    const { clientWidth: largeur, clientHeight: hauteur } = bouton;
    bouton.parentElement?.querySelectorAll('[data-goutte]').forEach((goutte, i) => {
      const angle = (i / GOUTTES) * DEUX_PI + 0.2;
      const x = (Math.cos(angle) * largeur) / 2;
      const y = (Math.sin(angle) * hauteur) / 2;
      const elan = 1.3 + ((i * 0.618) % 1) * 0.5;
      goutte.animate(
        [
          { opacity: 1, transform: `translate(${x}px, ${y}px) scale(1.2)` },
          {
            opacity: 1,
            offset: 0.6,
            transform: `translate(${x * elan}px, ${y * elan * 1.7}px) scale(.8)`,
          },
          {
            opacity: 1,
            transform: `translate(${x * elan * 1.06}px, ${y * elan * 1.7 + 14}px) scale(0)`,
          },
        ],
        { duration: 640 + (i % 4) * 70, easing: RESSORT },
      );
    });
  }

  /** Découpe la couche pleine selon le niveau ; le bouton s'enfonce un peu à mesure. */
  #poser(niveau: number): void {
    this.#niveau = niveau;
    const bouton = this.bouton().nativeElement;
    const plein = this.plein().nativeElement;
    const permis = mouvementPermis(bouton, this.animations());
    bouton.style.transform =
      permis && niveau < 1 ? `scale(${(1 - niveau * 0.045).toFixed(4)})` : '';
    if (niveau <= 0 || niveau >= 1 || !permis) {
      plein.style.clipPath = `inset(0 ${((1 - niveau) * 100).toFixed(2)}% 0 0)`;
      return;
    }
    const { clientWidth: largeur, clientHeight: hauteur } = bouton;
    const houle = AMPLITUDE * Math.sin(Math.PI * Math.min(1, niveau * 1.15)) + 2;
    const bord = niveau * (largeur + 2 * AMPLITUDE) - AMPLITUDE;
    const points = Array.from({ length: POINTS_BORD + 1 }, (_, i) => {
      const y = i / POINTS_BORD;
      const vague =
        Math.sin(y * DEUX_PI * 0.9 + this.#temps * 9) * 0.7 +
        Math.sin(y * DEUX_PI * 1.7 - this.#temps * 13) * 0.3;
      return `${(bord + vague * houle).toFixed(1)}px ${(y * hauteur).toFixed(1)}px`;
    });
    plein.style.clipPath = `polygon(0 0, ${points.join(', ')}, 0 100%)`;
  }
}
