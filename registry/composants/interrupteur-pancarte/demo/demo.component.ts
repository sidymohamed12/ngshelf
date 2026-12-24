import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { InterrupteurPancarteComponent } from '../interrupteur-pancarte.component';

/** Scène de l'aperçu : la vitrine d'un coiffeur fictif. Dans une case, la pancarte se retourne seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [InterrupteurPancarteComponent],
  template: `
    <div class="piece">
      <ngs-interrupteur-pancarte
        data-hote
        class="pancarte"
        libelle="Salon ouvert"
        [elan]="contexte.nombre('elan', 100)"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
  styles: `
    .pancarte {
      display: grid;
      justify-items: center;
      max-width: 26rem;
      margin-inline: auto;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(true);

  constructor() {
    const battement = creerBattement(1800);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2].map((tour) => ({ apres: 1800, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.actif.set(tour % 2 === 0);
  }
}
