import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { HeroDiaporamaComponent, VueDiaporama } from '../hero-diaporama.component';

/** Scène de l'aperçu : les refuges d'une association fictive. Dans une case, les vues se suivent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [HeroDiaporamaComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-hero-diaporama
        data-hote
        libelle="Nos refuges"
        [vues]="vues"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  readonly #images = imagesDemo('hero-diaporama');
  protected readonly vues: readonly VueDiaporama[] = [
    {
      titre: 'La crête',
      texte: 'Douze lits face au nord. On monte par la forêt, on redescend par les pierres.',
      lien: '#crete',
    },
    {
      titre: 'Le vallon',
      texte: 'Une seule table, longue de six mètres, et le pain du matin.',
      lien: '#vallon',
    },
    {
      titre: 'La rive',
      texte: 'Le plus bas des trois : on y arrive en barque quand l’eau est calme.',
      lien: '#rive',
    },
  ].map((vue, rang) => ({
    ...vue,
    action: 'Y passer une nuit',
    image: this.#images[rang]?.src ?? '',
  }));
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(2200);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2].map((tour) => ({ apres: 2200, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.actif.set(tour % 3);
  }
}
