import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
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
} from '@angular/core';

export interface LogoVitesse {
  readonly nom: string;
  /** Tracé SVG rempli, dans un cadre de 24 × 24. */
  readonly trace: string;
}

let compteur = 0;

const RAIDEUR = 0.09;
const AMORTI = 0.78;
const PENCHE_MAX = 24;
const ARRET = 0.02;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Deux rangées de logos liées au défilement : rien ne bouge quand la page est immobile. Mouvement coupé ou
 * réduit : les logos sont posés en grille.
 */
@Component({
  selector: 'ngs-logos-vitesse',
  templateUrl: './logos-vitesse.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogosVitesseComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly logos = input.required<readonly LogoVitesse[]>();
  readonly course = input(0.5, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-logos-vitesse-' + compteur++;
  protected readonly fige = signal(false);
  /** Une moitié des logos par rangée, répétée pour déborder de l'écran. */
  protected readonly rangees = computed(() => {
    const logos = this.logos();
    const milieu = Math.ceil(logos.length / 2);
    return [logos.slice(0, milieu), logos.slice(milieu)].map((moitie) =>
      [0, 1, 2, 3].flatMap((copie) => moitie.map((logo) => ({ ...logo, copie }))),
    );
  });
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #image = 0;
  #place: number | undefined;
  #penche = 0;
  #elan = 0;

  constructor() {
    const pret = signal(false);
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
      pret.set(true);
    });
    effect(() => {
      const animations = this.animations();
      this.course();
      if (!pret()) return;
      this.fige.set(!mouvementPermis(this.#hote, animations));
      this.#suivre();
    });
  }

  #suivre(): void {
    this.#image ||= this.#fenetre?.requestAnimationFrame(() => this.#avancer()) ?? 0;
  }

  #avancer(): void {
    this.#image = 0;
    if (this.fige()) return;
    const { top, height } = this.#hote.getBoundingClientRect();
    const ecran = this.#fenetre?.innerHeight ?? 0;
    // Écart au milieu de l'écran, borné : hors de vue, les rangées attendent sur le bord.
    const portee = (ecran + height) / 2;
    const cible = Math.min(Math.max(top + height / 2 - ecran / 2, -portee), portee) * this.course();
    const avant = this.#place ?? cible;
    this.#place = avant + (cible - avant) * 0.14;
    const vitesse = this.#place - avant;
    const voulue = Math.min(Math.max(vitesse * 1.4, -PENCHE_MAX), PENCHE_MAX);
    this.#elan = (this.#elan + (voulue - this.#penche) * RAIDEUR) * AMORTI;
    this.#penche += this.#elan;
    const { style } = this.#hote;
    style.setProperty('--x', `${this.#place.toFixed(1)}px`);
    style.setProperty('--penche', `${this.#penche.toFixed(2)}deg`);
    const reste =
      Math.abs(cible - this.#place) / 10 + Math.abs(this.#penche) + Math.abs(this.#elan);
    if (reste > ARRET) this.#suivre();
  }
}
