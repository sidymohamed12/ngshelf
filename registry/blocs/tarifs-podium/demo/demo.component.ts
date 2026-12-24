import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { FormulePodium, TarifsPodiumComponent } from '../tarifs-podium.component';

/** Scène de l'aperçu : une salle d'escalade fictive. Dans une case, le choix change seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [TarifsPodiumComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-tarifs-podium
        data-hote
        titre="Vous grimpez combien de fois ?"
        texte="Chaussons et magnésie compris, sans abonnement caché."
        [formules]="formules"
        [(choisie)]="choisie"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly formules: readonly FormulePodium[] = [
    {
      nom: 'Pour essayer',
      prix: '14 €',
      detail: 'Une séance, à l’heure que vous voulez.',
      action: 'Venir essayer',
      lien: '#essai',
    },
    {
      nom: 'Dix séances',
      prix: '110 €',
      detail: 'Valables un an, à partager entre amis.',
      action: 'Prendre dix séances',
      lien: '#dix',
    },
    {
      nom: 'L’année',
      prix: '390 €',
      detail: 'Tous les jours, plus un cours par mois.',
      action: 'Grimper toute l’année',
      lien: '#annee',
    },
  ];
  protected readonly choisie = signal(1);

  constructor() {
    const battement = creerBattement(1600);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [2, 3, 4].map((tour) => ({ apres: 1600, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.choisie.set([1, 2, 0][tour % 3] ?? 1);
  }
}
