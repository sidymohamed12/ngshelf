import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { PaginationRegletteComponent } from '../pagination-reglette.component';

const TOUR = [7, 8, 19, 32, 26] as const;

/** Scène de l'aperçu : les pages d'un catalogue fictif. */
@Component({
  selector: 'ngs-demo',
  imports: [PaginationRegletteComponent],
  template: `
    <div class="piece">
      <ngs-pagination-reglette
        data-hote
        [total]="contexte.nombre('total', 40)"
        [(page)]="page"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly page = signal(7);

  constructor() {
    const battement = creerBattement(1500);
    effect(() => this.page.set(TOUR[battement() % TOUR.length] ?? 1));
    jouerUneFois(
      [8, 19].map((page) => ({ apres: 900, faire: () => this.page.set(page) })),
      () => undefined,
    );
  }
}
