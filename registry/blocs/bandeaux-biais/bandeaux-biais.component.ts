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
  viewChildren,
} from '@angular/core';

export interface LigneBandeau {
  readonly mots: readonly string[];
  /** Photos en pastille, glissées entre les mots. Décoratives. */
  readonly images?: readonly string[];
  readonly ton?: 'action' | 'clair';
}

interface ElementBandeau {
  readonly mot: string;
  readonly image: string;
}

const RETARD_MAX_S = 0.05;
const COPIES_MAX = 12;
/** Le défilement de la page accélère les bandeaux, jusqu'à cette vitesse relative. */
const ELAN_MAX = 9;
const ELAN_PAR_PIXEL = 0.0042;
/** Retour au calme de l'élan, par seconde. */
const CALME = 3.2;
const PENCHE_MAX = 16;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Bandeaux de grands mots, ouverts en éventail, qui glissent en sens contraires. Le défilement de la page les
 * accélère et les penche ; remonter la page les renvoie dans l'autre sens. Ils ne tournent que visibles, et
 * un bouton les met en pause. Les lecteurs d'écran lisent les mots une seule fois. Mouvement coupé ou
 * réduit : bandeaux immobiles, sans bouton.
 */
@Component({
  selector: 'ngs-bandeaux-biais',
  templateUrl: './bandeaux-biais.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BandeauxBiaisComponent {
  /** Une à trois lignes ; une ligne sur deux part dans l'autre sens. */
  readonly lignes = input.required<readonly LigneBandeau[]>();
  /** Vitesse au repos, en pixels par seconde. */
  readonly vitesse = input(90, { transform: numberAttribute });
  /** Pente des bandeaux, en degrés. */
  readonly pente = input(4, { transform: numberAttribute });
  /** Effet du défilement de la page, en pourcentage. */
  readonly elan = input(100, { transform: numberAttribute });
  /** Vrai quand les bandeaux sont arrêtés, à liaison bidirectionnelle `[(pause)]`. */
  readonly pause = model(false);
  /** false : bandeaux immobiles (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly rangees = computed(() =>
    this.lignes().map((ligne, i) => ({
      ton: ligne.ton ?? (i % 2 ? 'clair' : 'action'),
      sens: i % 2 ? -1 : 1,
      elements: ligne.mots.map((mot, m): ElementBandeau => ({
        mot,
        image: ligne.images?.length ? (ligne.images[m % ligne.images.length] ?? '') : '',
      })),
    })),
  );
  protected readonly lecture = computed(() =>
    this.lignes()
      .flatMap((ligne) => ligne.mots)
      .join(', '),
  );
  readonly #nombre = signal(4);
  /** Copies de chaque ligne, assez pour couvrir la largeur plus un tour. */
  protected readonly copies = computed(() => Array.from({ length: this.#nombre() }, (_, i) => i));
  protected readonly mobile = signal(false);

  private readonly rubans = viewChildren<ElementRef<HTMLElement>>('ruban');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #visible = signal(false);

  #tours: number[] = [];
  #places: number[] = [];
  #elan = 0;
  #defilement = 0;
  #image = 0;
  #dernier = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const demarre = signal(false);
    afterNextRender(() => {
      demarre.set(true);
      const fenetre = this.#hote.ownerDocument.defaultView;
      if (!fenetre) return;
      this.#defilement = fenetre.scrollY;
      const defiler = (): void => {
        const ecart = fenetre.scrollY - this.#defilement;
        this.#defilement = fenetre.scrollY;
        const suivant = this.#elan + (ecart * ELAN_PAR_PIXEL * this.elan()) / 10;
        this.#elan = Math.min(ELAN_MAX, Math.max(-ELAN_MAX, suivant));
      };
      fenetre.addEventListener('scroll', defiler, { passive: true });
      destroyRef.onDestroy(() => fenetre.removeEventListener('scroll', defiler));
      if (typeof ResizeObserver !== 'undefined') {
        const taille = new ResizeObserver(() => this.#mesurer());
        taille.observe(this.#hote);
        for (const ruban of this.rubans()) {
          const groupe = ruban.nativeElement.firstElementChild;
          // La police qui finit de charger change la largeur d'un groupe.
          if (groupe) taille.observe(groupe);
        }
        destroyRef.onDestroy(() => taille.disconnect());
      }
      if (typeof IntersectionObserver === 'undefined') {
        this.#visible.set(true);
        return;
      }
      const vue = new IntersectionObserver((entrees) =>
        this.#visible.set(entrees.at(-1)?.isIntersecting ?? false),
      );
      vue.observe(this.#hote);
      destroyRef.onDestroy(() => vue.disconnect());
    });
    destroyRef.onDestroy(() => this.#arreter());
    effect(() => {
      const animations = this.animations();
      this.lignes();
      const visible = this.#visible();
      const pause = this.pause();
      if (!demarre()) return;
      const permis = mouvementPermis(this.#hote, animations);
      this.mobile.set(permis);
      this.#mesurer();
      if (permis && visible && !pause) this.#lancer();
      else this.#arreter();
    });
  }

  protected basculer(): void {
    this.pause.update((pause) => !pause);
  }

  #mesurer(): void {
    const rubans = this.rubans().map((ruban) => ruban.nativeElement);
    this.#tours = rubans.map(
      (ruban) => (ruban.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0,
    );
    const court = Math.min(...this.#tours.filter((tour) => tour > 0));
    const largeur = rubans[0]?.parentElement?.offsetWidth ?? 0;
    if (Number.isFinite(court) && largeur) {
      this.#nombre.set(Math.min(COPIES_MAX, Math.ceil(largeur / court) + 1));
    }
    this.#poser();
  }

  #lancer(): void {
    if (this.#image || typeof requestAnimationFrame !== 'function') return;
    this.#dernier = 0;
    this.#image = requestAnimationFrame((t) => this.#pas(t));
  }

  #arreter(): void {
    // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
    if (this.#image) cancelAnimationFrame(this.#image);
    this.#image = 0;
  }

  #pas(t: number): void {
    const ecoule = this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : 0;
    this.#dernier = t;
    this.#elan *= Math.exp(-CALME * ecoule);
    // Vers le bas, l'élan s'ajoute ; vers le haut, il retourne le sens le temps du geste.
    const avance = this.vitesse() * (1 + this.#elan) * ecoule;
    this.#places = this.#tours.map((tour, i) =>
      tour ? ((this.#places[i] ?? 0) + avance) % tour : 0,
    );
    this.#poser();
    this.#image = requestAnimationFrame((suivant) => this.#pas(suivant));
  }

  #poser(): void {
    this.rubans().forEach((ruban, i) => {
      const tour = this.#tours[i] ?? 0;
      const sens = this.rangees()[i]?.sens ?? 1;
      // Ramené entre -tour et 0 : la première copie sort d'un côté quand la suivante entre de l'autre.
      const brut = tour ? (-(this.#places[i] ?? 0) * sens) % tour : 0;
      const x = brut > 0 ? brut - tour : brut;
      const penche = -PENCHE_MAX * Math.tanh(this.#elan / 4) * sens;
      ruban.nativeElement.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) skewX(${penche.toFixed(2)}deg)`;
    });
  }
}
