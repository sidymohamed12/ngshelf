import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { EquipeCoulissesComponent, GroupeCoulisses } from '../equipe-coulisses.component';

/** Scène de l'aperçu : l'équipe d'un théâtre fictif. Dans une case, les métiers se suivent seuls (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [EquipeCoulissesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-equipe-coulisses
        data-hote
        titre="Derrière le rideau"
        texte="Douze personnes font tenir la saison. Choisissez un métier, elles viennent saluer."
        [groupes]="groupes"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly groupes: readonly GroupeCoulisses[] = [
    {
      nom: 'Plateau',
      personnes: [
        [0, 'Awa Ndiaye', 'Régie générale'],
        [1, 'Paul Morel', 'Machinerie'],
        [2, 'Fatou Sarr', 'Décors'],
        [3, 'Ismaël Roy', 'Accessoires'],
      ],
    },
    {
      nom: 'Lumière et son',
      personnes: [
        [4, 'Clara Bon', 'Éclairage'],
        [5, 'Malik Ba', 'Son'],
        [6, 'Inès Faye', 'Vidéo'],
        [7, 'Jean Colin', 'Poursuite'],
      ],
    },
    {
      nom: 'Accueil',
      personnes: [
        [2, 'Rose Diop', 'Billetterie'],
        [7, 'Alain Petit', 'Bar'],
        [0, 'Lise Kane', 'Public'],
        [5, 'Omar Sy Sène', 'Salle'],
      ],
    },
  ].map(({ nom, personnes }) => ({
    nom,
    personnes: personnes.map(([rang, qui, role]) => ({
      nom: String(qui),
      role: String(role),
      image: imagesDemo('equipe-coulisses')[Number(rang)]?.src ?? '',
    })),
  }));
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(2200);
    effect(() => this.actif.set(battement() % this.groupes.length));
    jouerUneFois(
      [1, 0].map((rang) => ({ apres: 1900, faire: () => this.actif.set(rang) })),
      () => undefined,
    );
  }
}
