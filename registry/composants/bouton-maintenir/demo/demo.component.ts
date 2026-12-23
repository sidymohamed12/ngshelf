import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { BoutonMaintenirComponent } from '../bouton-maintenir.component';

const REARMEMENT_MS = 2600;

/** Scène de l'aperçu : supprimer un brouillon fictif. Le bouton se réarme seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [BoutonMaintenirComponent],
  template: `
    <div class="piece">
      <ngs-bouton-maintenir
        #bouton
        data-hote
        libelle="Maintenir pour supprimer"
        libelleFait="Brouillon supprimé"
        [ton]="contexte.choix('ton', tons, 'danger')"
        [duree]="contexte.nombre('duree', 1400)"
        [(fait)]="fait"
        [animations]="contexte.animations()"
        (confirme)="rearmer()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly tons = ['action', 'danger'] as const;
  protected readonly fait = signal(false);
  private readonly bouton = viewChild.required('bouton', { read: ElementRef<HTMLElement> });
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #minuterie: number | undefined;

  constructor() {
    const battement = creerBattement(4600);
    // Dans une case, un clic sans appui lance le remplissage, comme le ferait une aide technique.
    effect(() => {
      if (battement() > 0) this.bouton().nativeElement.querySelector('button')?.click();
    });
    inject(DestroyRef).onDestroy(() => this.#fenetre?.clearTimeout(this.#minuterie));
  }

  protected rearmer(): void {
    this.#minuterie = this.#fenetre?.setTimeout(() => this.fait.set(false), REARMEMENT_MS);
  }
}
