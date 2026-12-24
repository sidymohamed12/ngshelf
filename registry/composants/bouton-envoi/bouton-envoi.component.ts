import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

export type EtatEnvoi = 'repos' | 'envoi' | 'fait' | 'echec';

const TOUR_MS = 900;
const SECOUSSE = [0, -9, 8, -6, 4, 0].map((x) => ({ transform: `translateX(${x}px)` }));

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Bouton d'envoi piloté par son état. Il garde sa place et son focus pendant l'envoi. Mouvement coupé ou
 * réduit : il change d'un coup et rien ne tourne.
 */
@Component({
  selector: 'ngs-bouton-envoi',
  templateUrl: './bouton-envoi.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoutonEnvoiComponent {
  readonly etat = input<EtatEnvoi>('repos');
  readonly libelleFait = input('Envoyé');
  readonly libelleEchec = input('Réessayer');
  readonly type = input<'button' | 'submit'>('button');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Clic au repos ou après un échec. */
  readonly envoyer = output<void>();

  protected readonly annonce = computed(() => {
    const annonces: Readonly<Record<EtatEnvoi, string>> = {
      repos: '',
      envoi: 'Envoi en cours',
      fait: this.libelleFait(),
      echec: 'L’envoi a échoué',
    };
    return annonces[this.etat()];
  });
  protected readonly bloque = computed(() => this.etat() === 'envoi' || this.etat() === 'fait');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly arc = viewChild.required<ElementRef<SVGElement>>('arc');
  private readonly bouton = viewChild.required<ElementRef<HTMLElement>>('bouton');

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect((nettoyer) => {
      const etat = this.etat();
      if (!pret() || !mouvementPermis(this.#hote, this.animations())) return;
      if (etat === 'echec')
        this.bouton().nativeElement.animate?.(SECOUSSE, {
          duration: 420,
          delay: 260,
          easing: 'ease-out',
        });
      if (etat !== 'envoi') return;
      const tour = this.arc().nativeElement.animate?.(
        [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
        { duration: TOUR_MS, iterations: Infinity },
      );
      nettoyer(() => tour?.cancel());
    });
  }

  protected toucher(evenement: Event): void {
    if (this.bloque()) evenement.preventDefault();
    else this.envoyer.emit();
  }
}
