import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ChampQuantiteComponent } from '../champ-quantite.component';

/** Scène de l'aperçu : les places d'une traversée fictive. Dans une case, la quantité change seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ChampQuantiteComponent],
  template: `
    <div class="piece">
      <ngs-champ-quantite
        data-hote
        class="quantite"
        libelle="Nombre de places"
        [minimum]="1"
        [maximum]="contexte.nombre('maximum', 120)"
        [(valeur)]="valeur"
        [animations]="contexte.animations()"
      />
    </div>
  `,
  styles: `
    .quantite {
      width: auto;
      container-type: normal;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly valeur = signal(8);

  constructor() {
    const suite = [8, 9, 10, 11, 48, 104, 7];
    const battement = creerBattement(1100);
    effect(() => this.valeur.set(suite[battement() % suite.length] ?? 8));
    jouerUneFois(
      [9, 10, 11].map((valeur) => ({ apres: 700, faire: () => this.valeur.set(valeur) })),
      () => undefined,
    );
  }
}
