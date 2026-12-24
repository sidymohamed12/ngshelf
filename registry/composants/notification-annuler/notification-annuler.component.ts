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
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

const CONFIRMATION_MS = 1500;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Message avec un délai pour annuler, suspendu au survol et au focus. Mouvement coupé ou réduit : le délai
 * court toujours, mais le fond ne bouge pas.
 */
@Component({
  selector: 'ngs-notification-annuler',
  templateUrl: './notification-annuler.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationAnnulerComponent {
  readonly texte = input.required<string>();
  readonly texteAnnule = input('C’est annulé');
  /** Vrai tant que le message est là, à liaison bidirectionnelle `[(visible)]`. */
  readonly visible = model(false);
  readonly duree = input(6, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  readonly annuler = output<void>();
  /** Le délai est passé sans annulation. */
  readonly expirer = output<void>();

  protected readonly annule = signal(false);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly fond = viewChild.required<ElementRef<HTMLElement>>('fond');
  #minuterie: ReturnType<typeof setTimeout> | undefined;
  #vidage: Animation | undefined;
  #reste = 0;
  #depart = 0;

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect(() => {
      const visible = this.visible();
      const duree = this.duree() * 1000;
      if (pret()) untracked(() => (visible ? this.#lancer(duree) : this.#arreter()));
    });
    inject(DestroyRef).onDestroy(() => this.#arreter());
  }

  protected suspendre(): void {
    if (this.annule() || !this.visible()) return;
    clearTimeout(this.#minuterie);
    this.#reste -= Date.now() - this.#depart;
    this.#depart = Date.now();
    this.#vidage?.pause();
  }

  protected reprendre(): void {
    if (this.annule() || !this.visible()) return;
    this.#compter();
    this.#vidage?.play();
  }

  protected revenir(): void {
    this.#arreter();
    this.annule.set(true);
    this.annuler.emit();
    this.#minuterie = setTimeout(() => this.visible.set(false), CONFIRMATION_MS);
  }

  #lancer(duree: number): void {
    this.#arreter();
    this.annule.set(false);
    this.#reste = duree;
    this.#compter();
    if (!mouvementPermis(this.#hote, this.animations())) return;
    this.#vidage = this.fond().nativeElement.animate?.([{ scale: '1 1' }, { scale: '0 1' }], {
      duration: duree,
      fill: 'forwards',
    });
  }

  #compter(): void {
    clearTimeout(this.#minuterie);
    this.#depart = Date.now();
    this.#minuterie = setTimeout(() => {
      this.visible.set(false);
      this.expirer.emit();
    }, this.#reste);
  }

  #arreter(): void {
    clearTimeout(this.#minuterie);
    this.#vidage?.cancel();
    this.#vidage = undefined;
  }
}
