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
/** Au-delà de cette progression, la fiche détail est visible et ses liens atteignables. */
const FIN_FICHE = 0.72;

function borner(valeur: number, min: number, max: number): number {
  return Math.min(Math.max(valeur, min), max);
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Média vers fiche détail au défilement : une carte image arrondie, au centre, s'ouvre jusqu'à remplir
 * l'écran pendant qu'un grand titre apparaît par-dessus ; puis le titre s'efface, l'image se range en
 * colonne sur un côté et la fiche détail (sous-titre, pastilles, texte, points, bouton) apparaît à
 * l'autre. La section fait `longueur` hauteurs d'écran, son contenu reste épinglé. Tout est du CSS lu
 * dans `--ngs-p` (progression de 0 à 1) que le composant mesure dans le défilement et lisse, dans les
 * deux sens. `pilotage="manuel"` la fixe à `progression`. Sous 40 rem de large, l'image passe au-dessus
 * de la fiche.
 */
@Component({
  selector: 'ngs-media-vers-detail',
  templateUrl: './media-vers-detail.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MediaVersDetailComponent {
  /** Adresse de l’image. */
  readonly src = input.required<string>();
  /** Texte alternatif de l’image ; vide si elle est décorative. */
  readonly alt = input('');
  /** Petite ligne au-dessus du titre ; vide pour la masquer. */
  readonly surtitre = input('');
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  /** Sous-titre en italique de la fiche détail ; vide pour le masquer. */
  readonly sousTitre = input('');
  /** Pastilles de la fiche (durée, langue…) ; liste vide pour les masquer. */
  readonly infos = input<readonly string[]>([]);
  /** Paragraphe de la fiche détail. */
  readonly texte = input('');
  /** Liste à puces de la fiche détail. */
  readonly points = input<readonly string[]>([]);
  /** Texte du bouton ; vide pour le masquer. */
  readonly action = input('');
  readonly lienAction = input('#');
  /** Petite mention sous le bouton. */
  readonly mention = input('');
  /** Indice en bas de l’écran au départ, par exemple « Défiler » ; vide pour le masquer. */
  readonly indice = input('');
  /** Côté de l’écran où l’image se range : `gauche` ou `droite`. */
  readonly cote = input<'gauche' | 'droite'>('gauche');
  /** Longueur du défilement de la section, en hauteurs d’écran. */
  readonly longueur = input(5, { transform: numberAttribute });
  /** Largeur de la carte image au départ, en pourcentage de l’écran. */
  readonly largeurDepart = input(42, { transform: numberAttribute });
  /** Hauteur de la carte image au départ, en pourcentage de l’écran. */
  readonly hauteurDepart = input(58, { transform: numberAttribute });
  /** Zoom de l’image au départ (1 = aucun). */
  readonly zoomDepart = input(1.25, { transform: numberAttribute });
  /** Opacité du voile sombre derrière le titre plein écran, de 0 à 100. */
  readonly voile = input(45, { transform: numberAttribute });

  /** Lissage de la progression (0,01 : quasi instantané). */
  readonly lissage = input(0.14, { transform: numberAttribute });
  /** `defilement` : la progression suit le défilement ; `manuel` : elle vaut `progression` (aperçu, capture, démonstration). */
  readonly pilotage = input<'defilement' | 'manuel'>('defilement');
  /** Progression de 0 à 1 quand le pilotage est manuel. */
  readonly progression = input(0, { transform: numberAttribute });
  /** false : pas de lissage (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-media-vers-detail-' + compteur++;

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
    racine.dataset['fin'] = valeur > FIN_FICHE ? 'oui' : 'non';
  }
}
