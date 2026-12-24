import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { AvisSouffle, TemoignagesSouffleComponent } from '../temoignages-souffle.component';

/** Scène de l'aperçu : des visiteurs fictifs d'un refuge. Dans une case, les témoignages se suivent seuls (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [TemoignagesSouffleComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-temoignages-souffle
        data-hote
        titre="Dans le livre d’or du refuge"
        [avis]="avis"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly avis: readonly AvisSouffle[] = [
    {
      texte:
        'On est arrivés trempés, on est repartis avec la recette de la soupe et deux amis de plus.',
      nom: 'Moussa Diallo',
      role: 'Venu à pied depuis la vallée',
    },
    {
      texte: 'Le silence est tel, le soir, que l’on entend la neige tomber du toit.',
      nom: 'Aminata Fall',
      role: 'Trois nuits en février',
    },
    {
      texte: 'Mon fils de six ans a marché quatre heures sans se plaindre. Il veut y habiter.',
      nom: 'Khady Sow',
      role: 'En famille, l’été dernier',
    },
  ].map((un, i) => ({
    ...un,
    image: imagesDemo('temoignages-souffle')[[0, 2, 4][i] ?? 0]?.src ?? '',
  }));
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(2700);
    effect(() => this.actif.set(battement() % this.avis.length));
    jouerUneFois(
      [1, 2].map((rang) => ({ apres: 2200, faire: () => this.actif.set(rang) })),
      () => undefined,
    );
  }
}
