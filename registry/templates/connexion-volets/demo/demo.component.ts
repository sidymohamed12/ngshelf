import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { imagesDemo } from '@apercus/images-demo';
import { ConnexionVoletsComponent, ModeAcces } from '../connexion-volets.component';

/** Scène de l'aperçu : l'accès d'une agence de voyage fictive. Rien n'est envoyé ; dans une case, le volet coulisse seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ConnexionVoletsComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-connexion-volets
        data-hote
        marque="Rivage"
        accroche="Vos carnets de route vous attendent là où vous les aviez laissés."
        [image]="image"
        lienOubli="#oubli"
        [(mode)]="mode"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly image = imagesDemo('connexion-volets')[0]?.src ?? '';
  protected readonly mode = signal<ModeAcces>('connexion');

  constructor() {
    const battement = creerBattement(2300);
    effect(() => this.mode.set(battement() % 2 ? 'inscription' : 'connexion'));
  }
}
