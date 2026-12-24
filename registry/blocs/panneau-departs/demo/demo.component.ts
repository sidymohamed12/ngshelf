import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { JourPanneau, PanneauDepartsComponent } from '../panneau-departs.component';

/** Scène de l'aperçu : trois soirs d'un festival fictif. Dans une case, les jours changent seuls (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [PanneauDepartsComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-panneau-departs
        data-hote
        titre="Trois soirs, neuf départs"
        texte="Les portes ouvrent une demi-heure avant, on ne ferme personne dehors."
        [jours]="jours"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly jours: readonly JourPanneau[] = [
    {
      nom: 'Jeudi',
      lignes: [
        { heure: '19:00', lieu: 'Cour', titre: 'Kora et cordes' },
        { heure: '20:45', lieu: 'Halle', titre: 'Bal des voisins' },
        { heure: '23:10', lieu: 'Quai', titre: 'Feu et tambours' },
      ],
    },
    {
      nom: 'Vendredi',
      lignes: [
        { heure: '18:30', lieu: 'Quai', titre: 'Chants de mer' },
        { heure: '21:00', lieu: 'Cour', titre: 'Le grand orchestre' },
        { heure: '22:30', lieu: 'Halle', titre: 'Nuit du mbalax' },
      ],
    },
    {
      nom: 'Samedi',
      lignes: [
        { heure: '17:00', lieu: 'Halle', titre: 'Contes à voix nue' },
        { heure: '20:00', lieu: 'Quai', titre: 'Repas partagé' },
        { heure: '21:30', lieu: 'Cour', titre: 'Tout le monde joue' },
      ],
    },
  ];
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(3000);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2].map((tour) => ({ apres: 3000, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.actif.set(tour % 3);
  }
}
