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
  untracked,
  viewChildren,
} from '@angular/core';

export interface ChiffreLiquide {
  /** Texte affiché, unité comprise : « 87 % ». */
  readonly valeur: string;
  /** Remplissage du chiffre, de 0 à 100. */
  readonly niveau: number;
  readonly libelle: string;
}

/** Surface d'un chiffre : des colonnes de liquide reliées, plus un niveau commun sur ressort. */
interface Cuve {
  readonly element: HTMLElement;
  readonly hauteurs: Float64Array;
  readonly vitesses: Float64Array;
  niveau: number;
  vitesse: number;
  cible: number;
}

const COLONNES = 36;
const PAS_S = 1 / 120;
const RETARD_MAX_S = 0.05;
/** Propagation entre colonnes, rappel vers le plat et frottement, par seconde. */
const TENSION = 1500;
const RAPPEL = 26;
const FROTTEMENT = 1.7;
/** Montée du niveau. */
const RAIDEUR = 11;
const AMORTI = 4.2;
const VAGUE_MAX = 0.2;
const REPOS = 0.0012;
/** Haut des chiffres et ligne de base, en part de la hauteur de la ligne. */
const HAUT = 0.13;
const BASE = 0.87;
const RETARD_ENTRE_CHIFFRES_MS = 180;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Chiffres clés remplis d'un liquide : il monte jusqu'à son niveau quand le chiffre entre dans l'écran,
 * clapote, puis se calme. Le pointeur et le défilement de la page y font des vagues. La surface est simulée,
 * et le calcul s'arrête au repos. Sans script, ou mouvement coupé ou réduit : le chiffre est rempli à son
 * niveau, sans vague.
 */
@Component({
  selector: 'ngs-chiffres-liquides',
  templateUrl: './chiffres-liquides.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChiffresLiquidesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Le premier chiffre est le plus grand. */
  readonly chiffres = input.required<readonly ChiffreLiquide[]>();
  /** Force des vagues, en pourcentage. */
  readonly remous = input(100, { transform: numberAttribute });
  /** false : chiffres remplis, sans vague (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  private readonly liquides = viewChildren<ElementRef<HTMLElement>>('liquide');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #lances = new Set<HTMLElement>();
  #cuves: Cuve[] = [];
  #image = 0;
  #dernier = 0;
  #reste = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const demarre = signal(false);
    const minuteries: ReturnType<typeof setTimeout>[] = [];
    afterNextRender(() => {
      const fenetre = this.#hote.ownerDocument.defaultView;
      if (!fenetre || typeof IntersectionObserver === 'undefined') return;
      demarre.set(true);
      let place = fenetre.scrollY;
      const defiler = (): void => {
        const ecart = fenetre.scrollY - place;
        place = fenetre.scrollY;
        this.#pencher(ecart);
      };
      fenetre.addEventListener('scroll', defiler, { passive: true });
      destroyRef.onDestroy(() => fenetre.removeEventListener('scroll', defiler));
    });
    destroyRef.onDestroy(() => {
      this.#arreter();
      minuteries.forEach(clearTimeout);
    });
    effect((nettoyer) => {
      this.chiffres();
      const animations = this.animations();
      const elements = this.liquides().map((liquide) => liquide.nativeElement);
      if (!demarre()) return;
      if (!mouvementPermis(this.#hote, animations)) {
        this.#arreter();
        this.#cuves = [];
        this.#lances.clear();
        for (const element of elements) element.style.clipPath = '';
        return;
      }
      untracked(() => this.#preparer(elements));
      const vue = new IntersectionObserver(
        (entrees) => {
          entrees
            .filter((entree) => entree.isIntersecting)
            .forEach(({ target }, i) => {
              vue.unobserve(target);
              minuteries.push(
                setTimeout(
                  () => this.#remplir(elements.find((element) => element.parentElement === target)),
                  i * RETARD_ENTRE_CHIFFRES_MS,
                ),
              );
            });
        },
        { threshold: 0.4 },
      );
      // Le parent, pas le liquide : découpé à zéro, le liquide ne compte jamais comme visible.
      for (const { parentElement } of elements) if (parentElement) vue.observe(parentElement);
      nettoyer(() => vue.disconnect());
    });
  }

  /** Le pointeur traîne le liquide sous lui. */
  protected remuer(evenement: PointerEvent, rang: number): void {
    const cuve = this.#cuves[rang];
    if (!cuve || !this.#lances.has(cuve.element)) return;
    const { left, width, height } = cuve.element.getBoundingClientRect();
    if (!width || !height) return;
    const centre = ((evenement.clientX - left) / width) * (COLONNES - 1);
    const elan = (evenement.movementY * 0.7 + Math.abs(evenement.movementX) * 0.5) / height;
    this.#pousser(cuve, (i) => elan * 9 * Math.exp(-(((i - centre) / 2.6) ** 2)));
  }

  /** Garde les cuves déjà pleines : seul leur niveau visé change. */
  #preparer(elements: readonly HTMLElement[]): void {
    this.#cuves = elements.map((element) => {
      const connue = this.#cuves.find((cuve) => cuve.element === element);
      if (connue) return connue;
      return {
        element,
        hauteurs: new Float64Array(COLONNES),
        vitesses: new Float64Array(COLONNES),
        niveau: 0,
        vitesse: 0,
        cible: 0,
      };
    });
    this.#cuves.forEach((cuve) => this.#tracer(cuve));
  }

  #remplir(element: HTMLElement | undefined): void {
    const rang = this.#cuves.findIndex((cuve) => cuve.element === element);
    const cuve = this.#cuves[rang];
    if (!cuve) return;
    const cible = Math.min(100, Math.max(0, this.chiffres()[rang]?.niveau ?? 0)) / 100;
    const ecart = cible - cuve.niveau;
    this.#lances.add(cuve.element);
    cuve.cible = cible;
    // Le jet arrive d'un côté : la surface part penchée.
    this.#pousser(cuve, (i) => ecart * 2.4 * Math.cos((i / (COLONNES - 1)) * Math.PI));
  }

  #pencher(ecart: number): void {
    const elan = Math.max(-1, Math.min(1, ecart / 90));
    for (const cuve of this.#cuves) {
      if (!this.#lances.has(cuve.element)) continue;
      this.#pousser(cuve, (i) => elan * 0.35 * Math.cos((i / (COLONNES - 1)) * Math.PI * 2));
    }
  }

  #pousser(cuve: Cuve, force: (colonne: number) => number): void {
    const part = Math.max(0, this.remous()) / 100;
    for (let i = 0; i < COLONNES; i++) {
      cuve.vitesses[i] = (cuve.vitesses[i] ?? 0) + force(i) * part;
    }
    if (this.#image) return;
    this.#dernier = 0;
    this.#image = requestAnimationFrame((t) => this.#pas(t));
  }

  #arreter(): void {
    // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
    if (this.#image) cancelAnimationFrame(this.#image);
    this.#image = 0;
  }

  #pas(t: number): void {
    this.#image = 0;
    this.#reste += this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : PAS_S;
    this.#dernier = t;
    while (this.#reste >= PAS_S) {
      this.#reste -= PAS_S;
      for (const cuve of this.#cuves) this.#avancer(cuve);
    }
    let calme = true;
    for (const cuve of this.#cuves) {
      if (!this.#calmer(cuve)) calme = false;
      this.#tracer(cuve);
    }
    if (!calme) this.#image = requestAnimationFrame((suivant) => this.#pas(suivant));
  }

  #avancer(cuve: Cuve): void {
    const { hauteurs, vitesses } = cuve;
    cuve.vitesse += ((cuve.cible - cuve.niveau) * RAIDEUR - cuve.vitesse * AMORTI) * PAS_S;
    cuve.niveau += cuve.vitesse * PAS_S;
    let moyenne = 0;
    for (let i = 0; i < COLONNES; i++) {
      const ici = hauteurs[i] ?? 0;
      // Aux bords, la vague rebondit.
      const voisins = (hauteurs[i - 1] ?? ici) + (hauteurs[i + 1] ?? ici) - 2 * ici;
      const vitesse = vitesses[i] ?? 0;
      vitesses[i] = vitesse + (voisins * TENSION - ici * RAPPEL - vitesse * FROTTEMENT) * PAS_S;
    }
    for (let i = 0; i < COLONNES; i++) {
      hauteurs[i] = (hauteurs[i] ?? 0) + (vitesses[i] ?? 0) * PAS_S;
      moyenne += (hauteurs[i] ?? 0) / COLONNES;
    }
    // Le volume ne change pas : ce qui monte d'un côté descend de l'autre.
    for (let i = 0; i < COLONNES; i++) hauteurs[i] = (hauteurs[i] ?? 0) - moyenne;
  }

  #calmer(cuve: Cuve): boolean {
    const plat = cuve.hauteurs.every((hauteur) => Math.abs(hauteur) < REPOS);
    const lent = cuve.vitesses.every((vitesse) => Math.abs(vitesse) < REPOS * 10);
    const plein = Math.abs(cuve.cible - cuve.niveau) < REPOS && Math.abs(cuve.vitesse) < REPOS;
    if (!plat || !lent || !plein) return false;
    cuve.hauteurs.fill(0);
    cuve.vitesses.fill(0);
    cuve.niveau = cuve.cible;
    cuve.vitesse = 0;
    return true;
  }

  #tracer(cuve: Cuve): void {
    // Un chiffre plein ou vide n'a pas de surface : les vagues s'aplatissent aux deux bouts.
    const points = Array.from(cuve.hauteurs, (hauteur, i) => {
      const vague = VAGUE_MAX * Math.tanh(hauteur / VAGUE_MAX);
      const y = BASE - (cuve.niveau + vague) * (BASE - HAUT);
      const fond = cuve.niveau < REPOS ? 1 : y;
      return `${((i / (COLONNES - 1)) * 100).toFixed(1)}% ${(fond * 100).toFixed(2)}%`;
    });
    cuve.element.style.clipPath = `polygon(${points.join(', ')}, 100% 100%, 0 100%)`;
  }
}
