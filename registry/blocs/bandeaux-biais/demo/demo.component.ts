import { Component, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { BandeauxBiaisComponent, LigneBandeau } from '../bandeaux-biais.component';

/** Scène de l'aperçu : les bandeaux d'une brûlerie fictive. De la hauteur est ajoutée pour pouvoir défiler (non livrée). */
@Component({
  selector: 'ngs-demo',
  imports: [BandeauxBiaisComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div class="scene" [class.scene--fiche]="!contexte.vignette()">
        <ngs-bandeaux-biais
          data-hote
          [lignes]="lignes"
          [vitesse]="contexte.nombre('vitesse', 90)"
          [pente]="contexte.nombre('pente', 4)"
          [elan]="contexte.nombre('elan', 100)"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .scene {
      width: 100%;
    }
    .scene--fiche {
      padding-block: 12svh 70svh;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly lignes: readonly LigneBandeau[] = [
    {
      mots: ['Trié main', 'Torréfié lent', 'Servi frais'],
      images: imagesDemo('bandeaux-biais').map((image) => image.src),
    },
    { mots: ['Ouvert le dimanche', 'Goûter offert', 'Sacs consignés'] },
  ];
}
