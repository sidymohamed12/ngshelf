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
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';

export interface OngletElastique {
  readonly libelle: string;
  readonly contenu: string;
}

let compteur = 0;

const DUREE_MS = 460;
const MARGE = 4;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Onglets dont la pastille s'étire jusqu'à l'onglet choisi, puis se resserre. Un second calque de libellés,
 * découpé à la forme de la pastille, retourne leur couleur au pixel près. Flèches, Début et Fin changent
 * d'onglet. Mouvement coupé ou réduit : la pastille change de place sans glisser.
 */
@Component({
  selector: 'ngs-onglets-elastiques',
  templateUrl: './onglets-elastiques.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OngletsElastiquesComponent {
  readonly onglets = input.required<readonly OngletElastique[]>();
  /** Nom du groupe d'onglets pour les lecteurs d'écran. */
  readonly libelle = input.required<string>();
  /** Rang de l'onglet ouvert, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-onglets-elastiques-' + compteur++;
  /** Vrai quand la pastille connaît la place des onglets ; avant, l'onglet ouvert a un fond simple. */
  protected readonly mesure = signal(false);

  private readonly calque = viewChild.required<ElementRef<HTMLElement>>('calque');
  private readonly boutons = viewChildren<ElementRef<HTMLButtonElement>>('bouton');
  #precedent = -1;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const demarre = signal(false);
    afterNextRender(() => {
      demarre.set(true);
      if (typeof ResizeObserver === 'undefined') return;
      // La police qui finit de charger déplace les onglets.
      const taille = new ResizeObserver(() => this.#placer(false));
      taille.observe(this.calque().nativeElement);
      destroyRef.onDestroy(() => taille.disconnect());
    });
    effect(() => {
      this.actif();
      this.boutons();
      if (demarre()) untracked(() => this.#placer(true));
    });
  }

  protected clavier(evenement: KeyboardEvent): void {
    const dernier = this.onglets().length - 1;
    const rangs: Record<string, number> = {
      ArrowRight: this.actif() === dernier ? 0 : this.actif() + 1,
      ArrowLeft: this.actif() === 0 ? dernier : this.actif() - 1,
      Home: 0,
      End: dernier,
    };
    const rang = rangs[evenement.key];
    if (rang === undefined) return;
    evenement.preventDefault();
    this.actif.set(rang);
    this.boutons()[rang]?.nativeElement.focus();
  }

  #placer(glisser: boolean): void {
    const calque = this.calque().nativeElement;
    const rang = this.actif();
    const bouton = this.boutons()[rang]?.nativeElement;
    const ancien = this.boutons()[this.#precedent]?.nativeElement;
    this.#precedent = rang;
    if (!bouton) return;
    const largeur = calque.offsetWidth;
    const decouper = (debut: number, fin: number): string =>
      `inset(${MARGE}px ${largeur - fin}px ${MARGE}px ${debut}px round 999px)`;
    const bords = (element: HTMLElement): [number, number] => [
      element.offsetLeft,
      element.offsetLeft + element.offsetWidth,
    ];
    const [debut, fin] = bords(bouton);
    calque.style.clipPath = decouper(debut, fin);
    this.mesure.set(true);
    if (!glisser || !ancien || ancien === bouton || typeof calque.animate !== 'function') return;
    if (!mouvementPermis(calque, this.animations())) return;
    bouton.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    const [avantDebut, avantFin] = bords(ancien);
    calque.animate(
      [
        { clipPath: decouper(avantDebut, avantFin), easing: 'cubic-bezier(.5, 0, .3, 1)' },
        {
          clipPath: decouper(Math.min(debut, avantDebut), Math.max(fin, avantFin)),
          offset: 0.42,
          easing: 'cubic-bezier(.3, 0, .1, 1)',
        },
        { clipPath: decouper(debut, fin) },
      ],
      { duration: DUREE_MS },
    );
  }
}
