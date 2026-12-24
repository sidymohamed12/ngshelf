import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { PaginationChenilleComponent } from '../pagination-chenille.component';

/** Scène de l'aperçu : la pagination d'un album. Dans une case, les pages se suivent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [PaginationChenilleComponent],
  template: `
    <div class="piece">
      <ngs-pagination-chenille
        data-hote
        libelle="Photos de l’album"
        [total]="contexte.nombre('total', 6)"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(1000);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3, 0].map((tour) => ({ apres: 1000, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.actif.set([0, 1, 4, 2][tour % 4] ?? 0);
  }
}
