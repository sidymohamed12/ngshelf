import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { GalerieLivreComponent, PageLivre } from '../galerie-livre.component';

/** Scène de l'aperçu : le carnet d'une voyageuse fictive. Dans une case, les pages tournent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [GalerieLivreComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-galerie-livre
        data-hote
        titre="Carnet de la route du nord"
        texte="Huit jours, huit photos, une seule pellicule."
        [pages]="pages"
        [(tournees)]="tournees"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  readonly #legendes = [
    'Couverture',
    'Le départ',
    'La première montée',
    'Rien pendant deux heures',
    'Le refuge',
    'Un orage, au loin',
    'La descente',
    'Retour',
  ];
  protected readonly pages: readonly PageLivre[] = imagesDemo('galerie-livre').map(
    (image, rang) => ({ ...image, legende: this.#legendes[rang] ?? '' }),
  );
  protected readonly tournees = signal(1);

  constructor() {
    const battement = creerBattement(1500);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3].map((tour) => ({ apres: 1500, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.tournees.set([1, 2, 3, 4, 3, 2, 1, 0][tour % 8] ?? 1);
  }
}
