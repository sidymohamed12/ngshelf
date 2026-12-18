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
  numberAttribute,
  untracked,
  viewChild,
} from '@angular/core';

let compteur = 0;

const SEUIL_ARRET = 0.0005;
const PRECISION = 10_000;
const LISSAGE_MIN = 0.01;
/** Cadence de référence du lissage : 60 images par seconde. */
const IMAGES_PAR_SECONDE = 60;
/** Chaque rangée est répétée pour ne jamais laisser de vide pendant qu'elle glisse. */
const COPIES = [0, 1, 2] as const;

function borner(valeur: number, min: number, max: number): number {
  return Math.min(Math.max(valeur, min), max);
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

export interface LogoTitreGeant {
  /** Adresse de l'image du logo. */
  readonly src: string;
  /** Nom du partenaire, lu par les lecteurs d'écran. */
  readonly alt: string;
}

/**
 * Titre géant et mur de logos au défilement : un titre immense occupe l'écran, puis rétrécit en montant
 * pendant que deux rangées de logos apparaissent et glissent en sens opposés, et qu'une phrase s'affiche
 * dessous. La section fait `longueur` hauteurs d'écran, son contenu reste épinglé. Tout est du CSS lu dans
 * `--ngs-p` (progression de 0 à 1) que le composant mesure dans le défilement et lisse, dans les deux sens.
 * `pilotage="manuel"` la fixe à `progression`.
 */
@Component({
  selector: 'ngs-titre-geant-logos',
  templateUrl: './titre-geant-logos.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TitreGeantLogosComponent {
  /** Titre géant ; une ligne par `\n`, la dernière est mise en couleur d’action. */
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  /** Logos des partenaires, répartis sur `rangs` rangées qui défilent en sens opposés. */
  readonly logos = input.required<readonly LogoTitreGeant[]>();
  /** Couleur de la dernière ligne du titre (n'importe quelle couleur CSS) ; orange par défaut, vide : couleur d'action du design. */
  readonly couleurAccent = input('#f97316');
  /** Petite phrase qui apparaît sous les logos à la fin ; vide pour la masquer. */
  readonly legende = input('');
  /** Nombre de rangées de logos (1 à 3). */
  readonly rangs = input(2, { transform: numberAttribute });
  /** Longueur du défilement de la section, en hauteurs d’écran. */
  readonly longueur = input(3, { transform: numberAttribute });
  /** Déplacement horizontal des rangées, en pourcentage de leur largeur : plus c’est grand, plus elles glissent. */
  readonly amplitude = input(20, { transform: numberAttribute });
  /** De combien le titre rétrécit en montant, de 0 à 90 (en %). */
  readonly reduction = input(60, { transform: numberAttribute });
  /** Taille du titre au départ, en pourcentage de la taille par défaut. */
  readonly tailleTitre = input(100, { transform: numberAttribute });

  /** Lissage de la progression (0,01 : quasi instantané). */
  readonly lissage = input(0.14, { transform: numberAttribute });
  /** `defilement` : la progression suit le défilement ; `manuel` : elle vaut `progression` (aperçu, capture, démonstration). */
  readonly pilotage = input<'defilement' | 'manuel'>('defilement');
  /** Progression de 0 à 1 quand le pilotage est manuel. */
  readonly progression = input(0, { transform: numberAttribute });
  /** false : pas de lissage (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-titre-geant-logos-' + compteur++;

  private readonly racine = viewChild.required<ElementRef<HTMLElement>>('racine');
  private readonly scene = viewChild.required<ElementRef<HTMLElement>>('scene');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #destroyRef = inject(DestroyRef);

  #demarre = false;
  #image = 0;
  #courante = 0;
  #cible = 0;
  #nettoyer: (() => void) | null = null;

  constructor() {
    afterNextRender(() => {
      this.#demarre = true;
      this.#installer();
      this.#destroyRef.onDestroy(() => this.#nettoyer?.());
    });
    effect(() => {
      this.pilotage();
      this.progression();
      untracked(() => {
        if (this.#demarre) this.#installer();
      });
    });
  }

  protected readonly lignes = computed(() => this.titre().split('\n'));
  protected readonly copies = COPIES;
  protected readonly rangees = computed(() => {
    const nombre = borner(Math.round(this.rangs()), 1, 3);
    const rangees: LogoTitreGeant[][] = Array.from({ length: nombre }, () => []);
    this.logos().forEach((logo, i) => rangees[i % nombre]?.push(logo));
    return rangees;
  });

  #installer(): void {
    this.#nettoyer?.();
    const fenetre = this.racine().nativeElement.ownerDocument.defaultView;
    if (!fenetre) return;
    if (this.pilotage() === 'manuel') {
      this.#poser(borner(this.progression(), 0, 1));
      this.#nettoyer = null;
      return;
    }
    const surDefilement = (): void => {
      this.#cible = this.#lire();
      if (!this.#lisse()) {
        this.#courante = this.#cible;
        this.#poser(this.#courante);
        return;
      }
      this.#lancer();
    };
    const surTaille = (): void => {
      this.#cible = this.#courante = this.#lire();
      this.#poser(this.#courante);
    };
    this.#cible = this.#courante = this.#lire();
    this.#poser(this.#courante);
    fenetre.addEventListener('scroll', surDefilement, { passive: true });
    fenetre.addEventListener('resize', surTaille, { passive: true });
    this.#nettoyer = () => {
      if (this.#image) fenetre.cancelAnimationFrame(this.#image);
      this.#image = 0;
      fenetre.removeEventListener('scroll', surDefilement);
      fenetre.removeEventListener('resize', surTaille);
      this.#nettoyer = null;
    };
  }

  /** Progression de 0 à 1 : la part de la course épinglée déjà parcourue. */
  #lire(): number {
    const rect = this.racine().nativeElement.getBoundingClientRect();
    const course = Math.max(1, rect.height - this.scene().nativeElement.clientHeight);
    return borner(-rect.top / course, 0, 1);
  }

  #lisse(): boolean {
    return mouvementPermis(this.#hote.nativeElement, this.animations());
  }

  #lancer(): void {
    const fenetre = this.#hote.nativeElement.ownerDocument.defaultView;
    if (this.#image || !fenetre) return;
    this.#image = fenetre.requestAnimationFrame(() => this.#pas());
  }

  #pas(): void {
    this.#image = 0;
    const k = 1 - Math.exp(-1 / (IMAGES_PAR_SECONDE * Math.max(this.lissage(), LISSAGE_MIN)));
    this.#courante += (this.#cible - this.#courante) * k;
    const arrive = Math.abs(this.#cible - this.#courante) < SEUIL_ARRET;
    if (arrive) this.#courante = this.#cible;
    this.#poser(this.#courante);
    if (!arrive) this.#lancer();
  }

  #poser(valeur: number): void {
    const racine = this.racine().nativeElement;
    racine.style.setProperty('--ngs-p', String(Math.round(valeur * PRECISION) / PRECISION));
  }
}
