import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { Intercalaire, OngletsIntercalairesComponent } from '../onglets-intercalaires.component';

/** Scène de l'aperçu : le guide d'une maison d'hôtes fictive. Dans une case, les onglets s'ouvrent seuls (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [OngletsIntercalairesComponent],
  template: `
    <div class="piece">
      <ngs-onglets-intercalaires
        data-hote
        libelle="Votre séjour"
        [onglets]="onglets"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly onglets: readonly Intercalaire[] = [
    {
      libelle: 'Arriver',
      titre: 'La clé est chez Awa',
      texte: 'Dès 16 h, au numéro 12. Elle garde aussi les bagages le matin.',
    },
    {
      libelle: 'Dormir',
      titre: 'Trois chambres sur cour',
      texte: 'Draps et serviettes sont sur les lits, les couvertures dans le coffre.',
    },
    {
      libelle: 'Partir',
      titre: 'Rien à ranger',
      texte: 'Laissez la clé sur la table avant 11 h, on s’occupe du reste.',
    },
  ];
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(1500);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 0].map((tour) => ({ apres: 1500, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.actif.set(tour % 3);
  }
}
