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
import { RouterLink } from '@angular/router';

let compteur = 0;

/** Part du chemin rattrapée à chaque image : la traînée suit le pointeur avec un léger retard. */
const RATTRAPAGE = 0.14;
const SEUIL_ARRET_PX = 0.5;
/** Durée du passage automatique « une fois », en millisecondes (moins de 5 s : aucun bouton pause requis). */
const DUREE_PASSAGE_MS = 4200;
/** Le pointeur reprend la main ; la boucle automatique revient après ce repos. */
const REPOS_MS = 1800;
const VITESSE_BOUCLE = 0.0011;
const ROTATION_MAX = 14;
const ROTATION_PAR_PX = 0.09;
const CHUTE_PX = 60;
const ELAN = 0.5;
const PART_VISIBLE = 0.4;

interface Point {
  readonly x: number;
  readonly y: number;
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Appel à l'action à traînée d'images : le titre occupe toute la largeur et des photos jaillissent dans le
 * sillage du pointeur, s'inclinent selon la vitesse du geste, puis retombent. Au tactile, le doigt fait
 * pareil sans bloquer le défilement. À l'entrée dans l'écran, la traînée se dessine une fois toute seule
 * pour montrer qu'elle existe. Animations du navigateur (Web Animations), aucune image si le mouvement
 * est coupé ou réduit : le titre et les actions suffisent.
 */
@Component({
  selector: 'ngs-trainee-images',
  imports: [RouterLink],
  templateUrl: './trainee-images.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TraineeImagesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly action = input('');
  readonly routeAction = input('');
  readonly lien = input('');
  readonly routeLien = input('');
  /** Adresses des images de la traînée, dans l'ordre d'apparition : elles décorent (alt vide). Six à dix suffisent. */
  readonly images = input.required<readonly string[]>();
  /** Distance du pointeur entre deux images, en pixels : plus c'est petit, plus la traînée est dense. */
  readonly distance = input(110, { transform: numberAttribute });
  /** Durée de vie d'une image, en millisecondes. */
  readonly duree = input(1300, { transform: numberAttribute });
  /** Taille des images, en pourcentage de la taille par défaut. */
  readonly taille = input(100, { transform: numberAttribute });
  /** Traînée sans pointeur : `une-fois` à l'entrée dans l'écran, `boucle` (aperçu, borne), ou `non`. */
  readonly automatique = input<'une-fois' | 'boucle' | 'non'>('une-fois');
  /** false : aucune traînée (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-trainee-images-' + compteur++;

  private readonly racine = viewChild.required<ElementRef<HTMLElement>>('racine');
  private readonly calque = viewChild.required<ElementRef<HTMLElement>>('calque');
  readonly #destroyRef = inject(DestroyRef);
  readonly #visible = signal(false);

  #image = 0;
  #cible: Point = { x: 0, y: 0 };
  #lissee: Point = { x: 0, y: 0 };
  #derniere: Point = { x: 0, y: 0 };
  #suivante = 0;
  #plan = 0;
  /** Début du passage automatique, `null` s'il ne joue pas. */
  #debutAuto: number | null = null;
  #dernierGeste = Number.NEGATIVE_INFINITY;

  constructor() {
    afterNextRender(() => {
      this.#destroyRef.onDestroy(() => this.#arreter());
      if (typeof IntersectionObserver === 'undefined') return;
      const observateur = new IntersectionObserver(
        (entrees) => this.#visible.set(entrees.at(-1)?.isIntersecting ?? false),
        { threshold: PART_VISIBLE },
      );
      observateur.observe(this.racine().nativeElement);
      this.#destroyRef.onDestroy(() => observateur.disconnect());
    });
    effect(() => {
      const joue = this.#visible() && this.automatique() !== 'non' && this.animations();
      untracked(() => {
        this.#debutAuto = null;
        if (joue) this.#demarrerAuto();
      });
    });
  }

  protected suivre(evenement: PointerEvent): void {
    if (!this.#permis()) return;
    const rect = this.racine().nativeElement.getBoundingClientRect();
    const point = { x: evenement.clientX - rect.left, y: evenement.clientY - rect.top };
    const repos = evenement.timeStamp - this.#dernierGeste > REPOS_MS;
    this.#dernierGeste = evenement.timeStamp;
    // Le pointeur arrive : la traînée part de lui, pas de l'endroit où elle s'était arrêtée.
    if (repos) this.#lissee = this.#derniere = point;
    if (this.automatique() !== 'boucle') this.#debutAuto = null;
    this.#cible = point;
    this.#lancer();
  }

  #permis(): boolean {
    const racine = this.racine().nativeElement;
    return typeof racine.animate === 'function' && mouvementPermis(racine, this.animations());
  }

  #demarrerAuto(): void {
    const fenetre = this.racine().nativeElement.ownerDocument.defaultView;
    if (!fenetre || !this.#permis()) return;
    this.#debutAuto = fenetre.performance.now();
    this.#cible = this.#lissee = this.#derniere = this.#trajet(0);
    this.#lancer();
  }

  /** Grande courbe en huit qui traverse la section. */
  #trajet(ecoule: number): Point {
    const { clientWidth, clientHeight } = this.racine().nativeElement;
    const angle = ecoule * VITESSE_BOUCLE - Math.PI / 2;
    return {
      x: clientWidth * (0.5 + 0.38 * Math.sin(angle)),
      y: clientHeight * (0.5 + 0.28 * Math.sin(2 * angle)),
    };
  }

  #lancer(): void {
    const fenetre = this.racine().nativeElement.ownerDocument.defaultView;
    if (this.#image || !fenetre) return;
    this.#image = fenetre.requestAnimationFrame((t) => this.#pas(t));
  }

  #pas(t: number): void {
    this.#image = 0;
    const auto = this.#avancerAuto(t);
    const dx = this.#cible.x - this.#lissee.x;
    const dy = this.#cible.y - this.#lissee.y;
    this.#lissee = {
      x: this.#lissee.x + dx * RATTRAPAGE,
      y: this.#lissee.y + dy * RATTRAPAGE,
    };
    const parcouru = Math.hypot(
      this.#lissee.x - this.#derniere.x,
      this.#lissee.y - this.#derniere.y,
    );
    if (parcouru >= this.distance()) this.#semer();
    if (auto || Math.hypot(dx, dy) > SEUIL_ARRET_PX) this.#lancer();
  }

  /** Déplace la cible le long du trajet ; faux quand le passage est fini ou absent. */
  #avancerAuto(t: number): boolean {
    if (this.#debutAuto === null) return false;
    const ecoule = Math.max(0, t - this.#debutAuto);
    if (this.automatique() === 'une-fois' && ecoule > DUREE_PASSAGE_MS) {
      this.#debutAuto = null;
      return false;
    }
    if (t - this.#dernierGeste > REPOS_MS) this.#cible = this.#trajet(ecoule);
    return true;
  }

  /** Fait jaillir l'image suivante entre la dernière position et la position lissée. */
  #semer(): void {
    const elements = this.calque().nativeElement.children;
    const element = elements[this.#suivante % Math.max(1, elements.length)];
    if (!(element instanceof HTMLElement)) return;
    this.#suivante++;
    const depart = this.#derniere;
    const arrivee = this.#lissee;
    this.#derniere = arrivee;
    const elan = { x: this.#cible.x - arrivee.x, y: this.#cible.y - arrivee.y };
    const angle = Math.max(-ROTATION_MAX, Math.min(ROTATION_MAX, elan.x * ROTATION_PAR_PX));
    const pose = (p: Point, echelle: number, rotation: number): string =>
      `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%) rotate(${rotation.toFixed(1)}deg) scale(${echelle})`;
    const pleine = { x: arrivee.x + elan.x * ELAN, y: arrivee.y + elan.y * ELAN };
    const chute = { x: pleine.x + elan.x * ELAN, y: pleine.y + CHUTE_PX };
    element.style.zIndex = String(++this.#plan);
    for (const animation of element.getAnimations?.() ?? []) animation.cancel();
    element.animate(
      [
        { opacity: 0, transform: pose(depart, 0.35, 0), easing: 'cubic-bezier(.16, 1, .3, 1)' },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, offset: 0.45, transform: pose(pleine, 1, angle), easing: 'linear' },
        {
          opacity: 1,
          offset: 0.6,
          transform: pose(pleine, 1, angle),
          easing: 'cubic-bezier(.7, 0, .84, 0)',
        },
        { opacity: 0, transform: pose(chute, 0.5, angle * 1.8) },
      ],
      { duration: this.duree() },
    );
  }

  #arreter(): void {
    const fenetre = this.racine().nativeElement.ownerDocument.defaultView;
    if (this.#image) fenetre?.cancelAnimationFrame(this.#image);
    this.#image = 0;
  }
}
