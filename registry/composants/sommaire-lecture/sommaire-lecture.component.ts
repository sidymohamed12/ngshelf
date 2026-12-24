import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';

export interface PartieSommaire {
  /** `id` de l'élément visé dans la page. */
  readonly id: string;
  readonly titre: string;
}

/** Vitesses des deux bouts du trait : celui de tête part devant, l'autre le rattrape. */
const TETE = 0.24;
const QUEUE = 0.11;
const ARRET_PX = 0.2;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

function approcher(valeur: number, cible: number, part: number): number {
  const reste = cible - valeur;
  return Math.abs(reste) < ARRET_PX ? cible : valeur + reste * part;
}

/**
 * Sommaire qui suit la lecture de la page. Un clic y mène en douceur. Mouvement coupé ou réduit : le trait et
 * la page sautent d'un coup.
 */
@Component({
  selector: 'ngs-sommaire-lecture',
  templateUrl: './sommaire-lecture.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SommaireLectureComponent {
  readonly libelle = input.required<string>();
  readonly parties = input.required<readonly PartieSommaire[]>();
  readonly repere = input(0.35, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Identifiant de la partie lue, à chaque changement. */
  readonly active = output<string>();

  protected readonly lue = signal(0);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #document = inject(DOCUMENT);
  readonly #fenetre = this.#document.defaultView;
  private readonly liens = viewChildren<ElementRef<HTMLElement>>('lien');
  private readonly trait = viewChild.required<ElementRef<HTMLElement>>('trait');
  #image = 0;
  #haut = -1;
  #bas = -1;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const suivre = (): void => this.#suivre();
      // En capture : la page peut défiler dans un conteneur.
      this.#fenetre?.addEventListener('scroll', suivre, { capture: true, passive: true });
      this.#fenetre?.addEventListener('resize', suivre, { passive: true });
      destroyRef.onDestroy(() => {
        this.#fenetre?.removeEventListener('scroll', suivre, { capture: true });
        this.#fenetre?.removeEventListener('resize', suivre);
        if (this.#image) this.#fenetre?.cancelAnimationFrame(this.#image);
      });
      suivre();
    });
  }

  protected aller(evenement: Event, id: string): void {
    const cible = this.#document.getElementById(id);
    if (!cible) return;
    evenement.preventDefault();
    const doux = mouvementPermis(this.#hote, this.animations());
    cible.scrollIntoView?.({ behavior: doux ? 'smooth' : 'auto', block: 'start' });
  }

  #suivre(): void {
    this.#image ||= this.#fenetre?.requestAnimationFrame(() => this.#avancer()) ?? 0;
  }

  #avancer(): void {
    this.#image = 0;
    const seuil = (this.#fenetre?.innerHeight ?? 0) * this.repere();
    const hauts = this.parties().map(
      ({ id }) => this.#document.getElementById(id)?.getBoundingClientRect().top ?? Infinity,
    );
    const lue = Math.max(0, hauts.filter((haut) => haut <= seuil).length - 1);
    if (lue !== this.lue()) {
      this.lue.set(lue);
      this.active.emit(this.parties()[lue]?.id ?? '');
    }
    const lien = this.liens()[lue]?.nativeElement;
    if (!lien) return;
    const haut = lien.offsetTop;
    const bas = haut + lien.offsetHeight;
    const saute = this.#haut < 0 || !mouvementPermis(this.#hote, this.animations());
    const descend = haut >= this.#haut;
    this.#haut = saute ? haut : approcher(this.#haut, haut, descend ? QUEUE : TETE);
    this.#bas = saute ? bas : approcher(this.#bas, bas, descend ? TETE : QUEUE);
    const { style } = this.trait().nativeElement;
    style.transform = `translateY(${this.#haut.toFixed(1)}px) scaleY(${(this.#bas - this.#haut).toFixed(1)})`;
    if (this.#haut !== haut || this.#bas !== bas) this.#suivre();
  }
}
