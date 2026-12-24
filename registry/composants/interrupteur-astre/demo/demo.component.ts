import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { InterrupteurAstreComponent } from '../interrupteur-astre.component';

/** Scène de l'aperçu : l'interrupteur, agrandi. Dans une case, le jour et la nuit se suivent seuls (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [InterrupteurAstreComponent],
  template: `
    <div class="piece">
      <ngs-interrupteur-astre
        data-hote
        class="astre"
        [(nuit)]="nuit"
        [animations]="contexte.animations()"
      />
    </div>
  `,
  styles: `
    .astre {
      width: auto;
      container-type: normal;
      zoom: 1.75;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly nuit = signal(false);

  constructor() {
    const battement = creerBattement(1700);
    effect(() => this.nuit.set(battement() % 2 === 1));
    jouerUneFois(
      [true, false].map((nuit) => ({ apres: 1200, faire: () => this.nuit.set(nuit) })),
      () => undefined,
    );
  }
}
