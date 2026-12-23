import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  inject,
  input,
  model,
  numberAttribute,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface ElementDock {
  readonly libelle: string;
  /** Tracé SVG au trait, dans une grille de 24 × 24. */
  readonly trace: string;
  /** Fond de la tuile (couleur CSS), assez sombre pour une icône blanche ; absent : les couleurs du thème. */
  readonly couleur?: string;
  /** Route : la tuile devient un lien et s'active toute seule quand sa route est active. */
  readonly route?: string;
}

const PAS_S = 1 / 240;
const RETARD_MAX_S = 0.05;
/** La loupe s'ouvre et se referme sur un ressort (raideur et amorti par seconde). */
const RAIDEUR = 260;
const AMORTI = 24;
/** Vitesse à laquelle la loupe rattrape le pointeur, par seconde. */
const SUIVI = 26;
/** Portée de la loupe de chaque côté du pointeur, en tuiles. */
const PORTEE = 2.6;
/** Part de sa largeur qu'une tuile éloignée peut céder à la loupe quand la place manque. */
const CEDE_MAX = 0.3;
const REPOS = 0.001;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Dock dont les tuiles grossissent sous le pointeur et poussent leurs voisines. La tuile visée reste sous le
 * pointeur, et si la place manque, les tuiles éloignées rétrécissent pour elle. Au clavier, elle suit le focus.
 * Rien ne tourne au repos ; mouvement coupé ou réduit : les tuiles gardent leur taille.
 */
@Component({
  selector: 'ngs-dock-loupe',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './dock-loupe.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DockLoupeComponent {
  readonly elements = input.required<readonly ElementDock[]>();
  /** Index de la tuile active, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** Taille de la tuile visée, en pourcentage de sa taille au repos. */
  readonly grossissement = input(180, { transform: numberAttribute });
  /** false : tuiles immobiles (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  private readonly barre = viewChild.required<ElementRef<HTMLElement>>('barre');
  private readonly fond = viewChild.required<ElementRef<HTMLElement>>('fond');

  #tuiles: HTMLElement[] = [];
  /** Bords gauches et largeurs au repos, dans la barre. */
  #bords: number[] = [];
  #largeurs: number[] = [];
  #place = 0;
  #largeur = 0;
  #force = 0;
  #vitesse = 0;
  #ouverte = false;
  #x = 0;
  #cible = 0;
  #image = 0;
  #dernier = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) cancelAnimationFrame(this.#image);
    });
  }

  protected suivre(evenement: PointerEvent): void {
    this.#viser(evenement.clientX - this.barre().nativeElement.getBoundingClientRect().left);
  }

  /** Au doigt, la loupe se referme quand on le lève : il n'y a plus de survol. */
  protected lever(evenement: PointerEvent): void {
    if (evenement.pointerType !== 'mouse') this.quitter();
  }

  protected quitter(): void {
    this.#ouverte = false;
    this.#reveiller();
  }

  protected viserFocus(index: number, evenement: Event): void {
    if (!(evenement.target as HTMLElement).matches(':focus-visible')) return;
    this.#mesurer();
    this.#viser((this.#bords[index] ?? 0) + (this.#largeurs[index] ?? 0) / 2);
  }

  protected choisir(index: number, evenement: Event): void {
    this.actif.set(index);
    const tuile = evenement.currentTarget as HTMLElement;
    const icone = tuile.querySelector<HTMLElement>('[data-saut]');
    if (typeof icone?.animate !== 'function' || !mouvementPermis(tuile, this.animations())) return;
    icone.animate(
      [
        { transform: 'none', easing: 'cubic-bezier(.2, .7, .4, 1)' },
        { transform: 'translateY(-42%)', offset: 0.28, easing: 'cubic-bezier(.6, 0, .8, .3)' },
        { transform: 'scale(1.06, .92)', offset: 0.52, easing: 'cubic-bezier(.2, .7, .4, 1)' },
        { transform: 'translateY(-14%)', offset: 0.72, easing: 'cubic-bezier(.6, 0, .8, .3)' },
        { transform: 'none' },
      ],
      { duration: 720 },
    );
  }

  protected surActivation(index: number, actif: boolean): void {
    if (actif) this.actif.set(index);
  }

  #viser(x: number): void {
    if (!mouvementPermis(this.barre().nativeElement, this.animations())) return;
    if (!this.#ouverte && this.#force < 0.05) {
      this.#mesurer();
      this.#x = x;
    }
    this.#ouverte = true;
    this.#cible = x;
    this.#reveiller();
  }

  /** `offsetLeft` et `offsetWidth` ignorent les transformations : ce sont les places au repos. */
  #mesurer(): void {
    const barre = this.barre().nativeElement;
    this.#tuiles = [...barre.querySelectorAll<HTMLElement>('[data-tuile]')];
    this.#bords = this.#tuiles.map((tuile) => tuile.offsetLeft);
    this.#largeurs = this.#tuiles.map((tuile) => tuile.offsetWidth);
    this.#largeur = barre.offsetWidth;
    this.#place = barre.parentElement?.clientWidth ?? barre.offsetWidth;
  }

  #reveiller(): void {
    if (this.#image || typeof requestAnimationFrame !== 'function') return;
    this.#dernier = 0;
    this.#image = requestAnimationFrame((t) => this.#pas(t));
  }

  #pas(t: number): void {
    this.#image = 0;
    const ecoule = this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : 1 / 60;
    this.#dernier = t;
    const but = this.#ouverte ? 1 : 0;
    for (let s = 0; s < ecoule; s += PAS_S) {
      this.#vitesse += ((but - this.#force) * RAIDEUR - this.#vitesse * AMORTI) * PAS_S;
      this.#force += this.#vitesse * PAS_S;
    }
    this.#x += (this.#cible - this.#x) * (1 - Math.exp(-SUIVI * ecoule));
    const calme =
      Math.abs(but - this.#force) < REPOS &&
      Math.abs(this.#vitesse) < REPOS &&
      Math.abs(this.#cible - this.#x) < 0.1;
    if (calme) {
      this.#force = but;
      this.#vitesse = 0;
      this.#x = this.#cible;
    }
    this.#poser();
    if (!calme) this.#image = requestAnimationFrame((suivant) => this.#pas(suivant));
  }

  #poser(): void {
    const fond = this.fond().nativeElement;
    if (this.#force === 0) {
      for (const tuile of this.#tuiles) tuile.style.transform = '';
      fond.style.left = fond.style.right = '';
      return;
    }
    const portee = PORTEE * (this.#largeurs[0] ?? 0);
    const plein = Math.max(0, this.grossissement() / 100 - 1) * this.#force;
    const proximites = this.#bords.map((bord, i) => {
      const distance = Math.abs(bord + (this.#largeurs[i] ?? 0) / 2 - this.#x) / portee;
      return Math.cos((Math.min(1, distance) * Math.PI) / 2) ** 2;
    });
    const libre = Math.max(0, this.#place - this.#largeur);
    const voulu = proximites.reduce((s, p, i) => s + p * plein * (this.#largeurs[i] ?? 0), 0);
    const eloignees = proximites.reduce((s, p, i) => s + (1 - p) * (this.#largeurs[i] ?? 0), 0);
    // Faute de place, les tuiles éloignées du pointeur cèdent un peu de la leur.
    const cede = eloignees
      ? Math.min(CEDE_MAX * this.#force, Math.max(0, voulu - libre) / eloignees)
      : 0;
    // Le dock ne déborde jamais de sa place : la loupe se limite à ce qui est libre ou cédé.
    const part = voulu > 0 ? Math.min(1, (libre + cede * eloignees) / voulu) : 0;
    const gains = proximites.map(
      (p, i) => (this.#largeurs[i] ?? 0) * (p * plein * part - (1 - p) * cede),
    );
    const total = gains.reduce((somme, gain) => somme + gain, 0);
    // Largeur gagnée à gauche du pointeur : tout recule d'autant, et la tuile visée reste dessous.
    const recul = gains.reduce((somme, gain, i) => {
      const passee = (this.#x - (this.#bords[i] ?? 0)) / (this.#largeurs[i] || 1);
      return somme + gain * Math.min(1, Math.max(0, passee));
    }, 0);
    const marge = libre / 2;
    const gauche = Math.min(marge, Math.max(total - marge, recul));
    let avance = -gauche;
    this.#tuiles.forEach((tuile, i) => {
      const gain = gains[i] ?? 0;
      const echelle = 1 + gain / (this.#largeurs[i] || 1);
      tuile.style.transform = `translateX(${avance.toFixed(2)}px) scale(${echelle.toFixed(4)})`;
      tuile.style.setProperty('--inverse', (1 / echelle).toFixed(4));
      avance += gain;
    });
    fond.style.left = `${(-gauche).toFixed(2)}px`;
    fond.style.right = `${(gauche - total).toFixed(2)}px`;
  }
}
