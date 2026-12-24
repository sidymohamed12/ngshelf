import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { GalerieGrilleSoupleComponent, PhotoSouple } from '../galerie-grille-souple.component';

/** Scène de l'aperçu : les ateliers d'un tiers-lieu fictif. Dans une case, les photos s'ouvrent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [GalerieGrilleSoupleComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-galerie-grille-souple
        data-hote
        titre="Neuf pièces, une clé"
        texte="Tout est ouvert le samedi, entrez où vous voulez."
        [photos]="photos"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  readonly #legendes = [
    'La cuisine',
    'La serre',
    'Le bureau',
    'Le toit',
    'La réserve',
    'Le studio',
    'Le salon',
    'La cour',
    'Le garage',
  ];
  protected readonly photos: readonly PhotoSouple[] = imagesDemo('galerie-grille-souple').map(
    (image, rang) => ({ ...image, legende: this.#legendes[rang] ?? '' }),
  );
  protected readonly actif = signal(-1);

  constructor() {
    const battement = creerBattement(1300);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3].map((tour) => ({ apres: 1300, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.actif.set([-1, 4, 0, 5, 7][tour % 5] ?? -1);
  }
}
