import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

let compteur = 0;

const PAS_S = 1 / 240;
const RETARD_MAX_S = 0.05;
/** Demi-largeur de la poignée : la corde s'arrête à cette distance des bords. */
const RAYON = 22;
const TIRAGE_MAX = 34;
/** Tenue, la corde suit le pointeur ; lâchée, elle vibre (raideur et amorti par seconde). */
const RAIDEUR_TENUE = 900;
const AMORTI_TENUE = 42;
const RAIDEUR_LIBRE = 2600;
const AMORTI_LIBRE = 6.5;
/** Vitesse donnée à la corde par un pixel de déplacement de la poignée. */
const FROTTEMENT = 9;
const REPOS_PX = 0.15;
const REPOS_VITESSE = 4;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Curseur dont la piste est une corde : on la tire en réglant la valeur, et lâchée elle vibre jusqu'au repos.
 * Un vrai `<input type="range">` porte la valeur, le clavier et les lecteurs d'écran ; la corde n'est qu'un
 * dessin, calculé en requestAnimationFrame et arrêté au repos. Mouvement coupé ou réduit : une piste droite.
 */
@Component({
  selector: 'ngs-curseur-corde',
  templateUrl: './curseur-corde.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CurseurCordeComponent {
  readonly label = input.required<string>();
  readonly unite = input('');
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly pas = input(1, { transform: numberAttribute });
  /** Valeur, à liaison bidirectionnelle `[(valeur)]`. */
  readonly valeur = model(50);
  /** Durée de la vibration, en pourcentage. */
  readonly resonance = input(100, { transform: numberAttribute });
  /** false : piste droite (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-curseur-corde-' + compteur++;
  protected readonly texte = computed(() => `${this.valeur()} ${this.unite()}`.trim());
  protected readonly part = computed(() => {
    const etendue = this.max() - this.min();
    return etendue > 0 ? Math.min(1, Math.max(0, (this.valeur() - this.min()) / etendue)) : 0;
  });
  /** Vrai quand le script dessine la corde ; faux : une piste droite en CSS. */
  protected readonly tendue = signal(false);

  private readonly zone = viewChild.required<ElementRef<HTMLElement>>('zone');
  private readonly gauche = viewChild.required<ElementRef<SVGPathElement>>('gauche');
  private readonly droite = viewChild.required<ElementRef<SVGPathElement>>('droite');
  private readonly poignee = viewChild.required<ElementRef<HTMLElement>>('poignee');

  #largeur = 0;
  #milieu = 0;
  #y = 0;
  #vitesse = 0;
  #cible = 0;
  #tenue = false;
  #x: number | null = null;
  #sens = 1;
  #image = 0;
  #dernier = 0;
  #reste = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const demarre = signal(false);
    afterNextRender(() => {
      demarre.set(true);
      if (typeof ResizeObserver === 'undefined') return;
      const taille = new ResizeObserver(() => {
        this.#x = null;
        this.#dessiner();
      });
      taille.observe(this.zone().nativeElement);
      destroyRef.onDestroy(() => taille.disconnect());
    });
    destroyRef.onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) this.#fenetre()?.cancelAnimationFrame(this.#image);
    });
    effect(() => {
      this.animations();
      this.part();
      if (!demarre()) return;
      untracked(() => {
        this.tendue.set(mouvementPermis(this.zone().nativeElement, this.animations()));
        this.#dessiner();
      });
    });
  }

  protected changer(evenement: Event): void {
    this.valeur.set((evenement.target as HTMLInputElement).valueAsNumber);
  }

  protected tenir(evenement: PointerEvent): void {
    if (evenement.button !== 0) return;
    this.#tenue = true;
    this.tirer(evenement);
  }

  protected tirer(evenement: PointerEvent): void {
    if (!this.#tenue) return;
    const cadre = this.zone().nativeElement.getBoundingClientRect();
    const ecart = evenement.clientY - (cadre.top + cadre.height / 2);
    // Plus on tire, plus la corde résiste.
    this.#cible = TIRAGE_MAX * Math.tanh(ecart / (TIRAGE_MAX * 1.6));
    this.#reveiller();
  }

  protected lacher(): void {
    this.#tenue = false;
    this.#cible = 0;
    this.#reveiller();
  }

  #fenetre(): Window | null {
    return this.zone().nativeElement.ownerDocument.defaultView;
  }

  #reveiller(): void {
    const fenetre = this.#fenetre();
    if (this.#image || !fenetre || !this.tendue()) return;
    this.#dernier = 0;
    this.#image = fenetre.requestAnimationFrame((t) => this.#pas(t));
  }

  #pas(t: number): void {
    this.#image = 0;
    this.#reste += this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : PAS_S;
    this.#dernier = t;
    const raideur = this.#tenue ? RAIDEUR_TENUE : RAIDEUR_LIBRE;
    const libre = AMORTI_LIBRE / Math.max(0.1, this.resonance() / 100);
    const amorti = this.#tenue ? AMORTI_TENUE : libre;
    while (this.#reste >= PAS_S) {
      this.#reste -= PAS_S;
      this.#vitesse += ((this.#cible - this.#y) * raideur - this.#vitesse * amorti) * PAS_S;
      this.#y += this.#vitesse * PAS_S;
    }
    const calme =
      Math.abs(this.#y - this.#cible) < REPOS_PX && Math.abs(this.#vitesse) < REPOS_VITESSE;
    if (calme) {
      this.#y = this.#cible;
      this.#vitesse = 0;
    }
    this.#tracer();
    if (!calme) {
      this.#image = this.#fenetre()?.requestAnimationFrame((suivant) => this.#pas(suivant)) ?? 0;
    }
  }

  /** Replace la corde sous la poignée ; le déplacement la fait vibrer, un coup dans chaque sens. */
  #dessiner(): void {
    const { clientWidth, clientHeight } = this.zone().nativeElement;
    if (!this.tendue()) {
      this.poignee().nativeElement.style.transform = '';
      return;
    }
    this.#largeur = clientWidth;
    this.#milieu = clientHeight / 2;
    const x = RAYON + this.part() * Math.max(0, clientWidth - 2 * RAYON);
    if (this.#x !== null && x !== this.#x) {
      this.#sens = -this.#sens;
      this.#vitesse += this.#sens * Math.min(40, Math.abs(x - this.#x)) * FROTTEMENT;
      this.#reveiller();
    }
    this.#x = x;
    this.#tracer();
  }

  #tracer(): void {
    const x = this.#x ?? RAYON;
    const m = this.#milieu;
    const y = m + this.#y;
    const n = (valeur: number): string => valeur.toFixed(2);
    const fin = this.#largeur - RAYON;
    // Tangentes horizontales aux deux bouts et sous la poignée : la corde ploie au lieu de casser.
    this.gauche().nativeElement.setAttribute(
      'd',
      `M${RAYON} ${n(m)}C${n(RAYON + (x - RAYON) * 0.45)} ${n(m)} ${n(x - (x - RAYON) * 0.4)} ${n(y)} ${n(x)} ${n(y)}`,
    );
    this.droite().nativeElement.setAttribute(
      'd',
      `M${n(x)} ${n(y)}C${n(x + (fin - x) * 0.4)} ${n(y)} ${n(fin - (fin - x) * 0.45)} ${n(m)} ${n(fin)} ${n(m)}`,
    );
    this.poignee().nativeElement.style.transform = `translateY(${n(this.#y)}px)`;
  }
}
