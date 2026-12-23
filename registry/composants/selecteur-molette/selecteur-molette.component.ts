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
  model,
  numberAttribute,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';

export interface ColonneMolette {
  readonly libelle: string;
  readonly options: readonly string[];
}

/** Déplacement d'une molette : glissé à la souris, ou course vers un cran. */
interface Course {
  /** Course en cours vers un cran. */
  image: number;
  /** Relevé de la position une fois le défilement calmé. */
  minuterie: number;
  glisse: { y: number; t: number; vitesse: number; bouge: boolean } | null;
}

let compteur = 0;

const DEGRES = Math.PI / 180;
/** Recul de l'œil devant le tambour, en rayons. */
const RECUL = 4;
const CALME_MS = 110;
const SEUIL_GLISSE = 4;
/** Distance parcourue après un lancer, en millisecondes de la vitesse au lâcher. */
const ELAN_MS = 260;
const COURSE_MIN_MS = 260;
const COURSE_MAX_MS = 1100;
/** Dans ce délai sans bouger, un lâcher n'est plus un lancer. */
const ARRET_MS = 60;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Sélecteur à molettes : chaque colonne est un tambour qu'on lance, et qui ralentit jusqu'à un cran.
 * Le défilement est celui du navigateur (doigt, molette de souris, pavé tactile) ; le script ne fait que
 * courber les lignes. Chaque colonne est une liste au clavier : flèches, Origine, Fin, ou les premières lettres.
 */
@Component({
  selector: 'ngs-selecteur-molette',
  templateUrl: './selecteur-molette.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelecteurMoletteComponent {
  readonly label = input.required<string>();
  readonly colonnes = input.required<readonly ColonneMolette[]>();
  /** Index choisi dans chaque colonne, à liaison bidirectionnelle `[(choix)]`. */
  readonly choix = model<readonly number[]>([]);
  /** Angle entre deux lignes, en degrés : plus il est grand, plus le tambour est bombé. */
  readonly courbure = input(20, { transform: numberAttribute });
  /** false : liste plate, sans course (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-selecteur-molette-' + compteur++;

  private readonly molettes = viewChildren<ElementRef<HTMLElement>>('molette');

  readonly #courses = new Map<number, Course>();
  #frappe = '';
  #heureFrappe = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const demarre = signal(false);
    afterNextRender(() => demarre.set(true));
    destroyRef.onDestroy(() => {
      for (const course of this.#courses.values()) this.#arreter(course);
    });
    let premiere = true;
    effect(() => {
      const molettes = this.molettes();
      this.choix();
      this.courbure();
      this.animations();
      if (!demarre()) return;
      untracked(() => {
        molettes.forEach((molette, c) => {
          this.#rejoindre(c, molette.nativeElement, premiere);
          this.#courber(molette.nativeElement);
        });
      });
      premiere = false;
    });
  }

  protected rang(colonne: number): number {
    const nombre = this.colonnes()[colonne]?.options.length ?? 0;
    return Math.min(Math.max(0, this.choix()[colonne] ?? 0), Math.max(0, nombre - 1));
  }

  protected defiler(colonne: number, molette: HTMLElement): void {
    this.#courber(molette);
    const course = this.#course(colonne);
    if (course.image || course.glisse) return;
    this.#relever(colonne, molette, course);
  }

  /** Un geste du visiteur reprend la main sur une course en cours. */
  protected reprendre(colonne: number, molette: HTMLElement): void {
    const course = this.#course(colonne);
    if (!course.image) return;
    this.#arreter(course);
    molette.style.scrollSnapType = '';
    this.#relever(colonne, molette, course);
  }

  protected saisir(colonne: number, molette: HTMLElement, evenement: PointerEvent): void {
    this.reprendre(colonne, molette);
    // Au doigt et au stylet, le navigateur défile lui-même, avec son inertie.
    if (evenement.pointerType !== 'mouse' || evenement.button !== 0) return;
    this.#course(colonne).glisse = {
      y: evenement.clientY,
      t: evenement.timeStamp,
      vitesse: 0,
      bouge: false,
    };
  }

  protected glisser(colonne: number, molette: HTMLElement, evenement: PointerEvent): void {
    const { glisse } = this.#course(colonne);
    if (!glisse) return;
    const ecart = glisse.y - evenement.clientY;
    if (!glisse.bouge) {
      if (Math.abs(ecart) < SEUIL_GLISSE) return;
      glisse.bouge = true;
      molette.style.scrollSnapType = 'none';
      molette.setPointerCapture?.(evenement.pointerId);
    }
    const duree = Math.max(1, evenement.timeStamp - glisse.t);
    glisse.vitesse = glisse.vitesse * 0.6 + (ecart / duree) * 0.4;
    glisse.y = evenement.clientY;
    glisse.t = evenement.timeStamp;
    molette.scrollTop += ecart;
  }

  protected lacher(colonne: number, molette: HTMLElement, evenement: PointerEvent): void {
    const course = this.#course(colonne);
    const { glisse } = course;
    course.glisse = null;
    if (!glisse?.bouge) return;
    const lance = evenement.timeStamp - glisse.t < ARRET_MS;
    const arrivee = molette.scrollTop + (lance ? glisse.vitesse * ELAN_MS : 0);
    this.#choisir(colonne, Math.round(arrivee / this.#pas(molette)));
    // Lâché sur le cran de départ, le choix n'a pas changé : la molette doit tout de même s'y recaler.
    this.#rejoindre(colonne, molette, false);
  }

  protected cliquer(colonne: number, option: number): void {
    this.#choisir(colonne, option);
  }

  protected touche(colonne: number, evenement: KeyboardEvent): void {
    const options = this.colonnes()[colonne]?.options ?? [];
    const rang = this.rang(colonne);
    const cibles: Readonly<Record<string, number>> = {
      ArrowDown: rang + 1,
      ArrowUp: rang - 1,
      PageDown: rang + 5,
      PageUp: rang - 5,
      Home: 0,
      End: options.length - 1,
    };
    const cible = cibles[evenement.key];
    if (cible !== undefined) {
      evenement.preventDefault();
      this.#choisir(colonne, cible);
      return;
    }
    if (evenement.key.length !== 1 || evenement.ctrlKey || evenement.metaKey || evenement.altKey) {
      return;
    }
    this.#frappe = evenement.timeStamp - this.#heureFrappe > 700 ? '' : this.#frappe;
    this.#heureFrappe = evenement.timeStamp;
    this.#frappe += evenement.key.toLocaleLowerCase();
    const trouvee = options.findIndex((o) => o.toLocaleLowerCase().startsWith(this.#frappe));
    if (trouvee >= 0) this.#choisir(colonne, trouvee);
  }

  #choisir(colonne: number, option: number): void {
    const nombre = this.colonnes()[colonne]?.options.length ?? 0;
    const rang = Math.min(Math.max(0, option), nombre - 1);
    if (nombre === 0 || rang === this.rang(colonne)) return;
    this.choix.set(this.colonnes().map((_, c) => (c === colonne ? rang : this.rang(c))));
  }

  #course(colonne: number): Course {
    let course = this.#courses.get(colonne);
    if (!course) {
      course = { image: 0, minuterie: 0, glisse: null };
      this.#courses.set(colonne, course);
    }
    return course;
  }

  #arreter(course: Course): void {
    // Rien à annuler au rendu côté serveur, où ces fonctions n'existent pas.
    if (course.image) cancelAnimationFrame(course.image);
    if (course.minuterie) clearTimeout(course.minuterie);
    course.image = course.minuterie = 0;
  }

  #pas(molette: HTMLElement): number {
    return molette.querySelector<HTMLElement>('[role="option"]')?.offsetHeight || 1;
  }

  /** Une fois le défilement calmé, la ligne au centre devient le choix. */
  #relever(colonne: number, molette: HTMLElement, course: Course): void {
    if (course.minuterie) clearTimeout(course.minuterie);
    course.minuterie = window.setTimeout(() => {
      course.minuterie = 0;
      this.#choisir(colonne, Math.round(molette.scrollTop / this.#pas(molette)));
    }, CALME_MS);
  }

  /** Amène la molette sur le choix, d'un coup ou en ralentissant. */
  #rejoindre(colonne: number, molette: HTMLElement, dUnCoup: boolean): void {
    const course = this.#course(colonne);
    if (course.glisse) return;
    const depart = molette.scrollTop;
    const arrivee = this.rang(colonne) * this.#pas(molette);
    const ecart = arrivee - depart;
    if (Math.abs(ecart) < 1 && !course.image) {
      molette.style.scrollSnapType = '';
      return;
    }
    this.#arreter(course);
    if (dUnCoup || !mouvementPermis(molette, this.animations())) {
      molette.scrollTop = arrivee;
      molette.style.scrollSnapType = '';
      return;
    }
    const duree = Math.min(COURSE_MAX_MS, COURSE_MIN_MS + Math.sqrt(Math.abs(ecart)) * 26);
    let debut = 0;
    // L'accroche du navigateur se battrait avec la course : elle revient à l'arrivée.
    molette.style.scrollSnapType = 'none';
    const avancer = (t: number): void => {
      debut ||= t;
      const part = Math.min(1, (t - debut) / duree);
      molette.scrollTop = depart + ecart * (1 - (1 - part) ** 4);
      if (part < 1) {
        course.image = requestAnimationFrame(avancer);
        return;
      }
      course.image = 0;
      molette.style.scrollSnapType = '';
    };
    course.image = requestAnimationFrame(avancer);
  }

  /** Enroule les lignes autour du tambour : hauteur, taille et écrasement suivent l'angle de chacune. */
  #courber(molette: HTMLElement): void {
    const pas = this.#pas(molette);
    const position = molette.scrollTop / pas;
    const plat = !mouvementPermis(molette, this.animations());
    const angle = Math.min(40, Math.max(6, this.courbure())) * DEGRES;
    const rayon = pas / angle;
    const lignes = molette.querySelectorAll<HTMLElement>('[data-ligne]');
    lignes.forEach((ligne, i) => {
      const ecart = i - position;
      const a = ecart * angle;
      const cachee = !plat && Math.abs(a) > 1.45;
      ligne.style.visibility = cachee ? 'hidden' : '';
      if (cachee) return;
      ligne.style.opacity = Math.max(0.12, 1 - Math.abs(ecart) * 0.34).toFixed(3);
      if (plat) {
        ligne.style.transform = '';
        return;
      }
      const echelle = RECUL / (RECUL + 1 - Math.cos(a));
      const y = rayon * Math.sin(a) * echelle - ecart * pas;
      // La ligne au centre grossit, comme sous une loupe.
      const loupe = echelle * (1 + 0.16 * Math.max(0, 1 - Math.abs(ecart)));
      ligne.style.transform = `translateY(${y.toFixed(2)}px) scale(${loupe.toFixed(4)}, ${(loupe * Math.cos(a)).toFixed(4)})`;
    });
  }
}
