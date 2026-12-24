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
  viewChild,
} from '@angular/core';

export interface EtapeParcours {
  readonly titre: string;
  readonly texte: string;
  /** Repère au-dessus du titre, par exemple une durée. */
  readonly repere?: string;
  readonly image?: string;
  /** Texte alternatif de l'image ; absent si elle est décorative. */
  readonly alt?: string;
}

interface Point {
  readonly x: number;
  readonly y: number;
}
/** Point relevé sur le tracé, avec la longueur parcourue depuis le départ. */
interface Releve extends Point {
  readonly longueur: number;
}

let compteur = 0;

const RELEVES_PAR_COURBE = 32;
/** Hauteur de l'écran où se tient la tête du tracé. */
const LIGNE_DE_LECTURE = 0.62;
/** Départ du tracé, au-dessus de la première étape, en pixels. */
const AVANCE = 72;
const SEUIL_ARRET = 0.3;
const LISSAGE_MIN = 0.01;

function borner(valeur: number, min: number, max: number): number {
  return Math.min(Math.max(valeur, min), max);
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/** Relevés d'une courbe de Bézier à tangentes verticales : elle descend toujours, sans revenir en arrière. */
function relever(depart: Releve, arrivee: Point): Releve[] {
  const releves: Releve[] = [];
  let { x, y, longueur } = depart;
  for (let i = 1; i <= RELEVES_PAR_COURBE; i++) {
    const t = i / RELEVES_PAR_COURBE;
    const adouci = t * t * (3 - 2 * t);
    const suivantX = depart.x + (arrivee.x - depart.x) * adouci;
    const suivantY =
      depart.y +
      (arrivee.y - depart.y) * (1.5 * t * (1 - t) * (1 - t) + 1.5 * t * t * (1 - t) + t ** 3);
    longueur += Math.hypot(suivantX - x, suivantY - y);
    x = suivantX;
    y = suivantY;
    releves.push({ x, y, longueur });
  }
  return releves;
}

/**
 * Étapes reliées par un tracé qui se dessine en défilant : sa tête reste à hauteur de lecture, et chaque
 * étape apparaît quand elle l'atteint. Le tracé passe par les vraies places des étapes, relevées à chaque
 * changement de taille ; sous 48 rem, il longe le bord gauche. Rien n'est épinglé, la page défile
 * normalement. Sans script, ou mouvement coupé ou réduit : tout est visible et le tracé est complet.
 */
@Component({
  selector: 'ngs-parcours-trace',
  templateUrl: './parcours-trace.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParcoursTraceComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly etapes = input.required<readonly EtapeParcours[]>();
  /** Écart du tracé de part et d'autre du centre, en pixels. */
  readonly ondulation = input(70, { transform: numberAttribute });
  /** Lissage de la progression (0,01 : quasi instantané). */
  readonly lissage = input(0.1, { transform: numberAttribute });
  /** `defilement` : le tracé suit la page ; `manuel` : il vaut `progression` (aperçu, capture, démonstration). */
  readonly pilotage = input<'defilement' | 'manuel'>('defilement');
  /** Progression de 0 à 1 quand le pilotage est manuel. */
  readonly progression = input(0, { transform: numberAttribute });
  /** false : tout visible, tracé complet (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-parcours-trace-' + compteur++;
  /** Nombre d'étapes atteintes ; toutes tant que le script n'a rien mesuré. */
  protected readonly atteintes = signal(Number.POSITIVE_INFINITY);

  private readonly piste = viewChild.required<ElementRef<HTMLElement>>('piste');
  private readonly fond = viewChild.required<ElementRef<SVGPathElement>>('fond');
  private readonly plein = viewChild.required<ElementRef<SVGPathElement>>('plein');
  private readonly tete = viewChild.required<ElementRef<HTMLElement>>('tete');

  readonly #demarre = signal(false);
  #releves: readonly Releve[] = [];
  #bornes: readonly number[] = [];
  #image = 0;
  #dernier = 0;
  #courante = 0;
  #nettoyer: (() => void) | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.#demarre.set(true);
      if (typeof ResizeObserver === 'undefined') return;
      const taille = new ResizeObserver(() => this.#mesurer());
      taille.observe(this.piste().nativeElement);
      destroyRef.onDestroy(() => taille.disconnect());
    });
    destroyRef.onDestroy(() => this.#nettoyer?.());
    effect(() => {
      this.etapes();
      this.ondulation();
      this.pilotage();
      this.animations();
      if (this.#demarre()) untracked(() => this.#installer());
    });
    effect(() => {
      this.progression();
      if (this.#demarre()) untracked(() => this.pilotage() === 'manuel' && this.#recaler());
    });
  }

  #installer(): void {
    this.#nettoyer?.();
    this.#mesurer();
    const fenetre = this.piste().nativeElement.ownerDocument.defaultView;
    if (!fenetre || this.pilotage() === 'manuel' || !this.#permis()) return;
    const suivre = (): void => this.#reveiller(fenetre);
    fenetre.addEventListener('scroll', suivre, { passive: true });
    fenetre.addEventListener('resize', suivre, { passive: true });
    this.#nettoyer = () => {
      if (this.#image) fenetre.cancelAnimationFrame(this.#image);
      this.#image = 0;
      fenetre.removeEventListener('scroll', suivre);
      fenetre.removeEventListener('resize', suivre);
      this.#nettoyer = null;
    };
  }

  #permis(): boolean {
    return mouvementPermis(this.piste().nativeElement, this.animations());
  }

  /** Fait passer le tracé par le centre de chaque borne, là où la mise en page l'a posée. */
  #mesurer(): void {
    const piste = this.piste().nativeElement;
    const cadre = piste.getBoundingClientRect();
    const points = [...piste.querySelectorAll('[data-borne]')].map((borne): Point => {
      const { left, top, width, height } = borne.getBoundingClientRect();
      return { x: left + width / 2 - cadre.left, y: top + height / 2 - cadre.top };
    });
    const [premier] = points;
    if (!premier) return;
    let dernier: Releve = { x: premier.x, y: premier.y - AVANCE, longueur: 0 };
    const releves = [dernier];
    let d = `M${dernier.x.toFixed(1)} ${dernier.y.toFixed(1)}`;
    for (const point of points) {
      const demi = (point.y - dernier.y) / 2;
      d += `C${dernier.x.toFixed(1)} ${(dernier.y + demi).toFixed(1)} ${point.x.toFixed(1)} ${(point.y - demi).toFixed(1)} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
      releves.push(...relever(dernier, point));
      dernier = releves.at(-1) ?? dernier;
    }
    this.#releves = releves;
    this.#bornes = points.map((point) => point.y);
    for (const trait of [this.fond(), this.plein()]) trait.nativeElement.setAttribute('d', d);
    this.plein().nativeElement.setAttribute('pathLength', dernier.longueur.toFixed(1));
    this.#recaler();
  }

  /** Hauteur visée par la tête, dans la piste. */
  #viser(): number {
    const debut = this.#releves[0]?.y ?? 0;
    const fin = this.#bornes.at(-1) ?? 0;
    if (!this.#permis()) return fin;
    if (this.pilotage() === 'manuel')
      return debut + borner(this.progression(), 0, 1) * (fin - debut);
    const piste = this.piste().nativeElement;
    const ecran = piste.ownerDocument.defaultView?.innerHeight ?? 0;
    return borner(ecran * LIGNE_DE_LECTURE - piste.getBoundingClientRect().top, debut, fin);
  }

  #recaler(): void {
    this.#courante = this.#viser();
    this.#poser();
  }

  #reveiller(fenetre: Window): void {
    if (this.#image) return;
    this.#dernier = 0;
    this.#image = fenetre.requestAnimationFrame((t) => this.#pas(fenetre, t));
  }

  #pas(fenetre: Window, t: number): void {
    this.#image = 0;
    const ecoule = this.#dernier ? Math.min(0.05, (t - this.#dernier) / 1000) : 1 / 60;
    this.#dernier = t;
    const cible = this.#viser();
    this.#courante +=
      (cible - this.#courante) * (1 - Math.exp(-ecoule / Math.max(this.lissage(), LISSAGE_MIN)));
    const arrive = Math.abs(cible - this.#courante) < SEUIL_ARRET;
    if (arrive) this.#courante = cible;
    this.#poser();
    if (!arrive)
      this.#image = fenetre.requestAnimationFrame((suivant) => this.#pas(fenetre, suivant));
  }

  #poser(): void {
    const releves = this.#releves;
    const y = this.#courante;
    let rang = releves.findIndex((releve) => releve.y >= y);
    if (rang < 1) rang = y > 0 && rang < 0 ? releves.length - 1 : 1;
    const avant = releves[rang - 1];
    const apres = releves[rang];
    if (!avant || !apres) return;
    const part = borner((y - avant.y) / Math.max(0.001, apres.y - avant.y), 0, 1);
    const longueur = avant.longueur + (apres.longueur - avant.longueur) * part;
    const x = avant.x + (apres.x - avant.x) * part;
    const angle = Math.atan2(apres.y - avant.y, apres.x - avant.x) * (180 / Math.PI) - 90;
    const total = releves.at(-1)?.longueur ?? 0;
    this.plein().nativeElement.style.strokeDasharray = `${longueur.toFixed(1)} ${(total + 1).toFixed(1)}`;
    this.tete().nativeElement.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${angle.toFixed(1)}deg)`;
    this.atteintes.set(this.#bornes.filter((borne) => borne <= y + 2).length);
  }
}
