import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { imagesDemo } from '@apercus/images-demo';
import { GaleriePolaroidsComponent, TirageGalerie } from '../galerie-polaroids.component';

const TIRAGES: readonly (readonly [description: string, legende: string])[] = [
  ['Un fjord entre deux falaises vertes', 'Premier matin'],
  ['Des montagnes enneigées sous un ciel clair', 'Le col, enfin'],
  ['Une cascade qui tombe dans la forêt', 'Douche froide'],
  ['Une tente plantée dans la neige', 'Moins douze'],
  ['Des vagues qui se retirent sur le sable', 'Arrivée à la mer'],
  ['Une rivière au milieu des sapins', 'La bonne rive'],
  ['Des roches rouges sous un ciel bleu', 'Détour'],
  ['Un phare au bout d’une jetée', 'Dernier soir'],
];

/** Scène de l'aperçu : les tirages d'un voyage fictif. Dans une case, ils se rangent et s'éparpillent seuls (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [GaleriePolaroidsComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-galerie-polaroids
        data-hote
        titre="Trois semaines dehors"
        texte="Attrapez un tirage, lancez-le. Tout se range d’un bouton."
        [photos]="photos"
        [desordre]="contexte.nombre('desordre', 100)"
        [(rangees)]="rangees"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly photos: readonly TirageGalerie[] = TIRAGES.map(
    ([description, legende], i) => ({
      image: imagesDemo('galerie-polaroids')[i]?.src ?? '',
      description,
      legende,
    }),
  );
  protected readonly rangees = signal(false);

  constructor() {
    const battement = creerBattement(2200);
    effect(() => this.rangees.set(battement() % 2 === 1));
  }
}
