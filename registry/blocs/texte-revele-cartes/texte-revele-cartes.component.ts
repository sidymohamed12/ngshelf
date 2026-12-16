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

function borner(valeur: number, min: number, max: number): number {
  return Math.min(Math.max(valeur, min), max);
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

export interface CarteRevelee {
  /** Adresse de l'image de fond. */
  readonly image: string;
  /** Texte alternatif de l'image ; vide si elle est décorative. */
  readonly alt?: string;
  /** Petite étiquette en haut à gauche. */
  readonly etiquette?: string;
  readonly titre: string;
  readonly texte?: string;
}

/**
 * Texte révélé mot à mot, puis cartes qui défilent à l'horizontale : sur fond sombre, un grand texte passe
 * de terne à net, mot après mot, pendant le défilement ; il rétrécit alors vers le haut et une rangée de
 * cartes numérotées entre par la droite jusqu'à la dernière. La section fait `longueur` hauteurs d'écran,
 * son contenu reste épinglé. Tout est du CSS lu dans `--ngs-p` (progression de 0 à 1) que le composant
 * mesure dans le défilement et lisse ; la distance du glissement des cartes est mesurée (`--parcours`).
 * `pilotage="manuel"` fixe la progression à `progression`.
 */
@Component({
  selector: 'ngs-texte-revele-cartes',
  templateUrl: './texte-revele-cartes.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TexteReveleCartesComponent {
  /** Petite ligne au-dessus du texte ; vide pour la masquer. */
  readonly surtitre = input('');
  /** Texte révélé mot à mot : il passe de terne à net en défilant. */
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  /** Cartes qui entrent par la droite ; numérotées 01, 02… dans l'ordre. */
  readonly cartes = input.required<readonly CarteRevelee[]>();
  /** Thème : `sombre` (fond noir, texte clair) ou `clair` (couleurs du design). */
  readonly fond = input<'sombre' | 'clair'>('sombre');
  /** Longueur du défilement de la section, en hauteurs d'écran. */
  readonly longueur = input(5, { transform: numberAttribute });
  /** Taille du texte, en pourcentage de la taille par défaut. */
  readonly tailleTexte = input(100, { transform: numberAttribute });

  /** Lissage de la progression (0,01 : quasi instantané). */
  readonly lissage = input(0.14, { transform: numberAttribute });
  /** `defilement` : la progression suit le défilement ; `manuel` : elle vaut `progression` (aperçu, capture, démonstration). */
  readonly pilotage = input<'defilement' | 'manuel'>('defilement');
  /** Progression de 0 à 1 quand le pilotage est manuel. */
  readonly progression = input(0, { transform: numberAttribute });
  /** false : pas de lissage (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-texte-revele-cartes-' + compteur++;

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
      if (typeof ResizeObserver !== 'undefined') {
        const observateur = new ResizeObserver(() => this.#mesurer());
        observateur.observe(this.scene().nativeElement);
        observateur.observe(this.piste().nativeElement);
        this.#destroyRef.onDestroy(() => observateur.disconnect());
      }
      this.#mesurer();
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

  private readonly piste = viewChild.required<ElementRef<HTMLElement>>('piste');
  protected readonly mots = computed(() => this.titre().split(/\s+/).filter(Boolean));
  protected readonly numeros = computed(() =>
    this.cartes().map((_, i) => String(i + 1).padStart(2, '0')),
  );

  /** Distance dont la piste de cartes doit glisser pour montrer la dernière : mesurée, jamais devinée. */
  #mesurer(): void {
    const racine = this.racine().nativeElement;
    const piste = this.piste().nativeElement;
    const parcours = Math.max(0, piste.scrollWidth - this.scene().nativeElement.clientWidth);
    racine.style.setProperty('--parcours', parcours + 'px');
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
  }
}
