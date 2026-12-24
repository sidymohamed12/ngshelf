import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ChampEtiquettesComponent } from '../champ-etiquettes.component';

/** Scène de l'aperçu : les envies d'un voyageur fictif. Dans une case, des étiquettes arrivent et repartent (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ChampEtiquettesComponent],
  template: `
    <div class="piece">
      <ngs-champ-etiquettes
        data-hote
        class="champ"
        libelle="Vos envies de voyage"
        aide="Écrivez un mot, puis Entrée."
        [(valeurs)]="valeurs"
        [animations]="contexte.animations()"
      />
    </div>
  `,
  styles: `
    .champ {
      max-width: 32rem;
      min-height: 14rem;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly valeurs = signal<readonly string[]>(['Montagne', 'Train de nuit']);

  constructor() {
    const suite = [
      ['Montagne', 'Train de nuit'],
      ['Montagne', 'Train de nuit', 'Refuges'],
      ['Montagne', 'Refuges'],
      ['Montagne', 'Refuges', 'Baignade'],
      ['Refuges', 'Baignade'],
      ['Baignade', 'Train de nuit'],
    ];
    const battement = creerBattement(1200);
    effect(() => this.valeurs.set(suite[battement() % suite.length] ?? []));
    jouerUneFois(
      [1, 2, 3].map((rang) => ({ apres: 1200, faire: () => this.valeurs.set(suite[rang] ?? []) })),
      () => undefined,
    );
  }
}
