import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  output,
  signal,
} from '@angular/core';

export interface CarteAJeter {
  readonly titre: string;
  readonly texte: string;
  readonly image: string;
}

export interface TriCarte {
  readonly rang: number;
  readonly garde: boolean;
}

/** Distance, en pixels, ou vitesse, en px/ms, à partir desquelles la carte est jetée. */
const SEUIL_PX = 90;
const SEUIL_VITESSE = 0.55;

/**
 * Pile de cartes à trier au doigt, à la souris ou avec les deux boutons. Mouvement coupé ou réduit : la carte
 * jetée disparaît et la suivante prend sa place d'un coup.
 */
@Component({
  selector: 'ngs-cartes-a-jeter',
  templateUrl: './cartes-a-jeter.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartesAJeterComponent {
  readonly libelle = input.required<string>();
  readonly cartes = input.required<readonly CarteAJeter[]>();
  readonly libelleNon = input('Passer');
  readonly libelleOui = input('Garder');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Chaque carte jetée. */
  readonly trier = output<TriCarte>();

  /** Sens de chaque carte jetée, dans l'ordre : -1 à gauche, 1 à droite. */
  protected readonly jetees = signal<readonly number[]>([]);
  protected readonly dessus = computed(() => this.jetees().length);
  protected readonly finie = computed(() => this.dessus() >= this.cartes().length);
  protected readonly annonce = computed(
    () => this.cartes()[this.dessus()]?.titre ?? 'Toutes les cartes sont triées',
  );
  protected readonly tiree = signal(false);
  #depart: { x: number; y: number; temps: number } | undefined;

  protected saisir(evenement: PointerEvent, rang: number): void {
    if (rang !== this.dessus() || evenement.button) return;
    this.#depart = { x: evenement.clientX, y: evenement.clientY, temps: evenement.timeStamp };
    (evenement.currentTarget as HTMLElement).setPointerCapture?.(evenement.pointerId);
    this.tiree.set(true);
  }

  protected tirer(evenement: PointerEvent): void {
    if (!this.#depart) return;
    this.#placer(evenement, evenement.clientX - this.#depart.x, evenement.clientY - this.#depart.y);
  }

  protected lacher(evenement: PointerEvent, annule = false): void {
    const depart = this.#depart;
    if (!depart) return;
    this.#depart = undefined;
    this.tiree.set(false);
    const dx = evenement.clientX - depart.x;
    const vitesse = dx / Math.max(evenement.timeStamp - depart.temps, 1);
    const jete = !annule && (Math.abs(dx) > SEUIL_PX || Math.abs(vitesse) > SEUIL_VITESSE);
    if (jete) this.jeter(dx > 0);
    else this.#placer(evenement, 0, 0);
  }

  protected jeter(garde: boolean): void {
    if (this.finie()) return;
    const rang = this.dessus();
    this.jetees.update((jetees) => [...jetees, garde ? 1 : -1]);
    this.trier.emit({ rang, garde });
  }

  protected rappeler(): void {
    this.jetees.update((jetees) => jetees.slice(0, -1));
  }

  #placer(evenement: Event, x: number, y: number): void {
    const { style } = evenement.currentTarget as HTMLElement;
    style.setProperty('--x', `${x}px`);
    style.setProperty('--y', `${y}px`);
    style.setProperty('--r', `${(x * 0.06).toFixed(2)}deg`);
  }
}
