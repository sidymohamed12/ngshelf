import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { FormuleBascule, TarifsBasculeComponent } from '../tarifs-bascule.component';

/** Scène de l'aperçu : les formules d'un atelier partagé fictif. Dans une case, la période change seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [TarifsBasculeComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-tarifs-bascule
        data-hote
        titre="Un prix rond, l’atelier entier"
        [formules]="formules"
        [(annuel)]="annuel"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly formules: readonly FormuleBascule[] = [
    {
      nom: 'Le soir',
      mois: 29,
      annee: 24,
      points: ['Après 18 h', 'Outils à main', 'Un casier'],
      action: 'Venir le soir',
      lien: '#soir',
    },
    {
      nom: 'La semaine',
      mois: 85,
      annee: 68,
      points: ['De 8 h à 20 h', 'Toutes les machines', 'Un établi à votre nom'],
      action: 'Prendre un établi',
      lien: '#semaine',
      phare: true,
    },
    {
      nom: 'À plusieurs',
      mois: 210,
      annee: 175,
      points: ['Quatre badges', 'La réserve de bois', 'Une formation par mois'],
      action: 'Venir à quatre',
      lien: '#equipe',
    },
  ];
  protected readonly annuel = signal(false);

  constructor() {
    const battement = creerBattement(2000);
    effect(() => this.annuel.set(battement() % 2 === 1));
    jouerUneFois(
      [true, false].map((annuel) => ({ apres: 1600, faire: () => this.annuel.set(annuel) })),
      () => undefined,
    );
  }
}
