import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

export interface LienApercu {
  readonly libelle: string;
  readonly href: string;
  readonly image: string;
  readonly note?: string;
}

const SUIVI = 0.13;
const ARRET_PX = 0.3;
/** Distance entre le pointeur et la photo. */
const ECART_PX = 40;
/** Inclinaison maximale, en degrés, et part de la vitesse qui la donne. */
const PENCHE_MAX = 14;
const PENCHE = 0.09;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Liste de liens dont la photo suit le pointeur. Au clavier, la photo se pose à droite du lien. Au doigt, elle
 * ne s'affiche pas. Mouvement coupé ou réduit : elle apparaît et se déplace d'un coup.
 */
@Component({
  selector: 'ngs-liens-apercu',
  templateUrl: './liens-apercu.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiensApercuComponent {
  readonly libelle = input.required<string>();
  readonly liens = input.required<readonly LienApercu[]>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly vise = signal({ ici: -1, sorti: -1 });
  protected readonly ouvert = computed(() => this.vise().ici >= 0);
  protected readonly sens = signal(1);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #fenetre = inject(DOCUMENT).defaultView;
  private readonly cadre = viewChild.required<ElementRef<HTMLElement>>('cadre');
  readonly #place = { x: 0, y: 0, cibleX: 0, cibleY: 0 };
  #image = 0;
  /** Vue remise à son départ : elle entre au rendu suivant. */
  readonly #amorce = signal(-1);
  readonly #injecteur = inject(Injector);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.#image) this.#fenetre?.cancelAnimationFrame(this.#image);
    });
  }

  protected suivre(evenement: PointerEvent): void {
    if (evenement.pointerType === 'touch') return;
    this.#viserPoint(evenement.clientX, evenement.clientY);
  }

  protected entrer(rang: number, evenement: PointerEvent): void {
    if (evenement.pointerType === 'touch') return;
    this.#montrer(rang, evenement.clientX, evenement.clientY);
  }

  protected cibler(rang: number, evenement: FocusEvent): void {
    const { right, top, height } = (evenement.target as HTMLElement).getBoundingClientRect();
    this.#montrer(rang, right * 0.6, top + height / 2);
  }

  protected fermer(): void {
    this.vise.set({ ici: -1, sorti: this.vise().ici });
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    const { ici, sorti } = this.vise();
    if (rang === ici) return rang === this.#amorce() ? 'attente' : 'ici';
    return rang === sorti ? 'sorti' : 'attente';
  }

  /** Replace la vue d'indice `rang` à son point de départ, sans transition, avant de la faire entrer. */
  #amorcer(rang: number): void {
    this.#amorce.set(rang);
    afterNextRender(
      () => {
        // Lecture qui oblige le navigateur à poser ce départ.
        void this.#hote.offsetWidth;
        this.#amorce.set(-1);
      },
      { injector: this.#injecteur },
    );
  }

  #montrer(rang: number, x: number, y: number): void {
    const { ici } = this.vise();
    if (ici === rang) return;
    this.sens.set(rang >= ici ? 1 : -1);
    this.vise.set({ ici: rang, sorti: ici });
    this.#amorcer(rang);
    this.#viserPoint(x, y);
    if (ici >= 0) return;
    // Première photo : elle s'ouvre sur place, sans traverser la liste.
    this.#place.x = this.#place.cibleX;
    this.#place.y = this.#place.cibleY;
  }

  #viserPoint(x: number, y: number): void {
    const { left, top, width, height } = this.#hote.getBoundingClientRect();
    const { offsetWidth, offsetHeight } = this.cadre().nativeElement;
    // À droite du pointeur, pour ne pas couvrir le nom, et toujours dans la liste.
    const [demiX, demiY] = [offsetWidth / 2, offsetHeight / 2];
    const borner = (valeur: number, demi: number, taille: number): number =>
      Math.min(Math.max(valeur, demi), Math.max(taille - demi, demi));
    this.#place.cibleX = borner(x - left + demiX + ECART_PX, demiX, width);
    this.#place.cibleY = borner(y - top, demiY, height);
    this.#image ||= this.#fenetre?.requestAnimationFrame(() => this.#avancer()) ?? 0;
  }

  #avancer(): void {
    this.#image = 0;
    const place = this.#place;
    const [dx, dy] = [place.cibleX - place.x, place.cibleY - place.y];
    const arrive = Math.hypot(dx, dy) < ARRET_PX || !mouvementPermis(this.#hote, this.animations());
    place.x = arrive ? place.cibleX : place.x + dx * SUIVI;
    place.y = arrive ? place.cibleY : place.y + dy * SUIVI;
    const penche = arrive ? 0 : Math.max(-PENCHE_MAX, Math.min(PENCHE_MAX, dx * PENCHE));
    this.cadre().nativeElement.style.transform = `translate(${place.x.toFixed(1)}px, ${place.y.toFixed(1)}px) translate(-50%, -50%) rotate(${penche.toFixed(2)}deg)`;
    if (!arrive) this.#image = this.#fenetre?.requestAnimationFrame(() => this.#avancer()) ?? 0;
  }
}
