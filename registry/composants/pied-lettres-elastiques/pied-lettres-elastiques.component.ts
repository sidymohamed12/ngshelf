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
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

/** Ressort de chaque lettre : raideur et amorti par seconde, réglés pour un léger rebond. */
const RAIDEUR = 210;
const AMORTI = 13;
const PAS_MAX_S = 1 / 30;
const SEUIL_ARRET = 0.0008;
const MS_PAR_S = 1000;
/** Une vague traverse le nom en ce temps, puis chaque lettre retombe. */
const DUREE_VAGUE_MS = 1100;
const LARGEUR_VAGUE = 0.16;
/** Pause entre deux vagues en boucle. */
const PAUSE_VAGUE_MS = 900;
const PART_VISIBLE = 0.5;
/** Taille de mesure : la largeur du nom y est lue, puis rapportée à celle du pied. */
const TAILLE_MESURE_PX = 100;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/** Cloche de 1 (au centre) à 0 (loin). */
function cloche(ecart: number, largeur: number): number {
  return Math.exp(-(ecart * ecart) / (2 * largeur * largeur));
}

export interface LienPied {
  readonly libelle: string;
  readonly route: string;
}

export interface ColonnePied {
  readonly titre: string;
  readonly liens: readonly LienPied[];
}

/**
 * Pied de page aux lettres élastiques : sous les colonnes de liens, le nom de la marque occupe toute la
 * largeur ; ses lettres s'étirent vers le haut à l'approche du pointeur ou du doigt et retombent comme sur
 * un ressort. Une vague les soulève à leur entrée dans l'écran, une autre à chaque clic. Le nom est ajusté
 * à la largeur par mesure, quelle que soit sa longueur.
 */
@Component({
  selector: 'ngs-pied-lettres-elastiques',
  imports: [RouterLink],
  templateUrl: './pied-lettres-elastiques.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiedLettresElastiquesComponent {
  /** Nom écrit en géant ; court de préférence (4 à 12 lettres), affiché en capitales. */
  readonly marque = input.required<string>();
  /** Grande phrase au-dessus des liens ; vide pour la masquer. */
  readonly accroche = input('');
  readonly colonnes = input<readonly ColonnePied[]>([]);
  /** Ligne du bas : droits, adresse… */
  readonly mentions = input('');
  /** Fond : couleur d'action du design, noir, ou surface claire. */
  readonly fond = input<'action' | 'sombre' | 'clair'>('action');
  /** Étirement maximal d'une lettre, en pourcentage de sa hauteur. */
  readonly etirement = input(80, { transform: numberAttribute });
  /** Portée du pointeur, en pourcentage de la largeur du nom. */
  readonly portee = input(12, { transform: numberAttribute });
  /** Vague sans pointeur : `une-fois` à l'entrée dans l'écran, `boucle` (aperçu, borne), ou `non`. */
  readonly vague = input<'une-fois' | 'boucle' | 'non'>('une-fois');
  /** false : lettres immobiles (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly lettres = computed(() => [...this.marque()]);

  private readonly nom = viewChild.required<ElementRef<HTMLElement>>('nom');
  readonly #destroyRef = inject(DestroyRef);
  readonly #visible = signal(false);
  readonly #pret = signal(false);

  #etats: { valeur: number; vitesse: number }[] = [];
  #pointeur: number | null = null;
  #debutVague: number | null = null;
  #image = 0;
  #precedent = 0;

  constructor() {
    afterNextRender(() => {
      const nom = this.nom().nativeElement;
      this.#pret.set(true);
      if (typeof ResizeObserver !== 'undefined') {
        const taille = new ResizeObserver(() => this.#ajuster());
        taille.observe(nom);
        this.#destroyRef.onDestroy(() => taille.disconnect());
      }
      if (typeof IntersectionObserver !== 'undefined') {
        const vue = new IntersectionObserver(
          (entrees) => this.#visible.set(entrees.at(-1)?.isIntersecting ?? false),
          { threshold: PART_VISIBLE },
        );
        vue.observe(nom);
        this.#destroyRef.onDestroy(() => vue.disconnect());
      }
      // Une police chargée après coup change la largeur du nom.
      void nom.ownerDocument.fonts?.ready.then(() => this.#ajuster());
      this.#destroyRef.onDestroy(() => this.#arreter());
    });
    effect(() => {
      this.lettres();
      if (this.#pret()) untracked(() => this.#ajuster());
    });
    effect(() => {
      const joue = this.#visible() && this.vague() !== 'non' && this.animations();
      untracked(() => {
        this.#debutVague = null;
        if (joue) this.onduler();
      });
    });
  }

  /** Lance une vague d'un bout à l'autre du nom. */
  onduler(): void {
    const fenetre = this.#fenetre();
    if (!fenetre || !this.#permis()) return;
    this.#debutVague = fenetre.performance.now();
    this.#lancer();
  }

  protected suivre(evenement: PointerEvent): void {
    if (!this.#permis()) return;
    const rect = this.nom().nativeElement.getBoundingClientRect();
    this.#pointeur = (evenement.clientX - rect.left) / Math.max(1, rect.width);
    this.#lancer();
  }

  protected relacher(): void {
    this.#pointeur = null;
    if (this.#permis()) this.#lancer();
  }

  #fenetre(): Window | null {
    return this.nom().nativeElement.ownerDocument.defaultView;
  }

  #permis(): boolean {
    return mouvementPermis(this.nom().nativeElement, this.animations());
  }

  /** Taille de police qui fait tenir le nom exactement dans la largeur. */
  #ajuster(): void {
    const nom = this.nom().nativeElement;
    const mot = nom.firstElementChild;
    if (!(mot instanceof HTMLElement) || nom.clientWidth === 0) return;
    nom.style.setProperty('--taille', TAILLE_MESURE_PX + 'px');
    const largeur = mot.getBoundingClientRect().width;
    if (largeur === 0) {
      nom.style.removeProperty('--taille');
      return;
    }
    const taille = (nom.clientWidth / largeur) * TAILLE_MESURE_PX;
    nom.style.setProperty('--taille', taille.toFixed(2) + 'px');
  }

  #lancer(): void {
    const fenetre = this.#fenetre();
    if (this.#image || !fenetre) return;
    this.#precedent = fenetre.performance.now();
    this.#image = fenetre.requestAnimationFrame((t) => this.#pas(t));
  }

  #pas(t: number): void {
    this.#image = 0;
    const dt = Math.min(PAS_MAX_S, Math.max(0, t - this.#precedent) / MS_PAR_S);
    this.#precedent = t;
    const mot = this.nom().nativeElement.firstElementChild;
    if (!mot) return;
    const elements = [...mot.children] as HTMLElement[];
    const front = this.#frontVague(t);
    let bouge = this.#debutVague !== null;
    elements.forEach((element, i) => {
      const centre = (i + 0.5) / elements.length;
      const etat = (this.#etats[i] ??= { valeur: 0, vitesse: 0 });
      const cible = this.#cible(centre, front);
      etat.vitesse += ((cible - etat.valeur) * RAIDEUR - etat.vitesse * AMORTI) * dt;
      etat.valeur += etat.vitesse * dt;
      if (Math.abs(cible - etat.valeur) + Math.abs(etat.vitesse) > SEUIL_ARRET) bouge = true;
      element.style.setProperty('--e', etat.valeur.toFixed(4));
    });
    const fenetre = this.#fenetre();
    if (bouge && fenetre) this.#image = fenetre.requestAnimationFrame((suite) => this.#pas(suite));
  }

  #cible(centre: number, front: number | null): number {
    const pointeur =
      this.#pointeur === null ? 0 : cloche(centre - this.#pointeur, this.portee() / 100);
    const vague = front === null ? 0 : cloche(centre - front, LARGEUR_VAGUE);
    return Math.max(pointeur, vague);
  }

  /** Position de la vague (hors du nom aux deux bouts), `null` s'il n'y en a pas. */
  #frontVague(t: number): number | null {
    if (this.#debutVague === null) return null;
    const ecoule = Math.max(0, t - this.#debutVague);
    if (ecoule > DUREE_VAGUE_MS) {
      const boucle = this.vague() === 'boucle' && this.#visible();
      if (!boucle) this.#debutVague = null;
      else if (ecoule > DUREE_VAGUE_MS + PAUSE_VAGUE_MS) this.#debutVague = t;
      return null;
    }
    const marge = LARGEUR_VAGUE * 2;
    return -marge + (ecoule / DUREE_VAGUE_MS) * (1 + 2 * marge);
  }

  #arreter(): void {
    if (this.#image) this.#fenetre()?.cancelAnimationFrame(this.#image);
    this.#image = 0;
  }
}
