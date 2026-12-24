import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { EquipePrenomsComponent, PersonnePrenom } from '../equipe-prenoms.component';

/** Scène de l'aperçu : l'équipe fictive d'un refuge. Dans une case, les portraits sont visés tour à tour (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [EquipePrenomsComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-equipe-prenoms
        data-hote
        titre="Ceux du refuge"
        [personnes]="personnes"
        [(active)]="active"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly personnes: readonly PersonnePrenom[] = [
    ['Awa', 'Gardienne'],
    ['Paul', 'Cuisine'],
    ['Fatou', 'Secours'],
    ['Ismaël', 'Sentiers'],
    ['Clara', 'Réservations'],
    ['Malik', 'Ravitaillement'],
    ['Inès', 'Météo'],
  ].map(([prenom, role], rang) => ({
    prenom: prenom ?? '',
    role: role ?? '',
    image: imagesDemo('equipe-prenoms')[rang]?.src ?? '',
  }));
  protected readonly active = signal(-1);

  constructor() {
    const battement = creerBattement(1400);
    effect(() => this.active.set([-1, 1, 2, 4, 6, 3][battement() % 6] ?? -1));
    jouerUneFois(
      [1, 2, 4, -1].map((rang) => ({ apres: 1200, faire: () => this.active.set(rang) })),
      () => undefined,
    );
  }
}
