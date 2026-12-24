import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { EtapesBilleComponent } from '../etapes-bille.component';

const ETAPES = ['Panier', 'Adresse', 'Livraison', 'Paiement'];
const TOUR = [0, 1, 2, 3, 1] as const;

/** Scène de l'aperçu : une commande fictive. */
@Component({
  selector: 'ngs-demo',
  imports: [EtapesBilleComponent],
  template: `
    <div class="piece">
      <ngs-etapes-bille
        data-hote
        libelle="Avancement de la commande"
        [etapes]="etapes"
        [(actuelle)]="actuelle"
        [animations]="contexte.animations()"
      />
      @if (!contexte.vignette()) {
        <button type="button" class="suite" (click)="avancer()">
          {{ actuelle() < 3 ? 'Étape suivante' : 'Recommencer' }}
        </button>
      }
    </div>
  `,
  styles: `
    .suite {
      min-height: 2.75rem;
      margin-top: 2rem;
      padding-inline: 1.25rem;
      border: 0;
      border-radius: var(--ngs-radius);
      background: var(--ngs-color-action);
      color: var(--ngs-color-on-action);
      font: 600 1rem / 1.5 var(--ngs-font-family);
      cursor: pointer;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly etapes = ETAPES;
  protected readonly actuelle = signal(0);

  constructor() {
    const battement = creerBattement(1300);
    effect(() => this.actuelle.set(TOUR[battement() % TOUR.length] ?? 0));
    jouerUneFois(
      [1, 2].map((rang) => ({ apres: 900, faire: () => this.actuelle.set(rang) })),
      () => undefined,
    );
  }

  protected avancer(): void {
    this.actuelle.update((rang) => (rang + 1) % ETAPES.length);
  }
}
