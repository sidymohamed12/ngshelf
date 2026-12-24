import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  signal,
  viewChildren,
} from '@angular/core';

export interface FormuleDepliant {
  readonly nom: string;
  readonly prix: string;
  readonly unite: string;
  readonly inclus: readonly string[];
  readonly action: { readonly libelle: string; readonly href: string };
  readonly vedette?: boolean;
}

let compteur = 0;

const MARGES = '-34% 0px -22% 0px';

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Formules pliées en trois volets, ouvertes tant qu'elles sont à l'écran. Leur place ne change pas : rien ne
 * bouge autour. Atteindre un lien au clavier ouvre son dépliant. Mouvement coupé ou réduit, ou sans script :
 * tout est ouvert.
 */
@Component({
  selector: 'ngs-tarifs-depliants',
  templateUrl: './tarifs-depliants.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TarifsDepliantsComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly formules = input.required<readonly FormuleDepliant[]>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-tarifs-depliants-' + compteur++;
  private readonly depliants = viewChildren<ElementRef<HTMLElement>>('depliant');

  constructor() {
    const hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect((nettoyer) => {
      const depliants = this.depliants().map(({ nativeElement }) => nativeElement);
      const animations = this.animations();
      if (!pret() || typeof IntersectionObserver === 'undefined') return;
      if (!mouvementPermis(hote, animations)) {
        for (const depliant of depliants) depliant.removeAttribute('data-plie');
        return;
      }
      const observateur = new IntersectionObserver(
        (entrees) => {
          for (const { target, isIntersecting } of entrees) {
            const tenu = target.contains(target.ownerDocument.activeElement);
            target.toggleAttribute('data-plie', !isIntersecting && !tenu);
          }
        },
        { rootMargin: MARGES },
      );
      for (const depliant of depliants) observateur.observe(depliant);
      nettoyer(() => observateur.disconnect());
    });
  }

  protected ouvrir(evenement: Event): void {
    (evenement.currentTarget as HTMLElement).removeAttribute('data-plie');
  }
}
