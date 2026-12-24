import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { GaleriePersiennesComponent, PhotoPersienne } from '../galerie-persiennes.component';

/** Scène de l'aperçu : un carnet de route fictif. Dans une case, les photos se suivent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [GaleriePersiennesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-galerie-persiennes
        data-hote
        titre="Du col à la rivière"
        texte="Quatre étapes, une photo par jour, prise à midi pile."
        [photos]="photos"
        [(actif)]="actif"
        [lames]="contexte.nombre('lames', 9)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly photos: readonly PhotoPersienne[] = [
    'La falaise verte',
    'Le camp de neige',
    'Le fjord, vu du replat',
    'Le canyon au couchant',
  ].map((legende, i) => ({ legende, image: imagesDemo('galerie-persiennes')[i]?.src ?? '' }));
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(2200);
    effect(() => this.actif.set(battement() % this.photos.length));
    jouerUneFois(
      [1, 2].map((rang) => ({ apres: 1800, faire: () => this.actif.set(rang) })),
      () => undefined,
    );
  }
}
