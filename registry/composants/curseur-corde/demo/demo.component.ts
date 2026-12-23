import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { CurseurCordeComponent } from '../curseur-corde.component';

const VALEURS = [62, 24, 81, 45] as const;

/** Scène de l'aperçu : le volume d'une salle. Dans une case, la valeur change seule et pince la corde. */
@Component({
  selector: 'ngs-demo',
  imports: [CurseurCordeComponent],
  template: `
    <div class="piece">
      <ngs-curseur-corde
        data-hote
        label="Volume de la salle"
        unite="%"
        [(valeur)]="volume"
        [resonance]="contexte.nombre('resonance', 100)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly volume = signal<number>(VALEURS[0]);

  constructor() {
    const battement = creerBattement(1500);
    effect(() => this.volume.set(VALEURS[battement() % VALEURS.length] ?? VALEURS[0]));
  }
}
