import { Component, computed, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { EtapeParcours, ParcoursTraceComponent } from '../parcours-trace.component';

const TEXTES: readonly Omit<EtapeParcours, 'image'>[] = [
  {
    repere: 'Semaine 1',
    titre: 'Trier à la main',
    texte:
      'Chaque lot arrive en sac de jute. On écarte les grains fendus, un par un, sur la table.',
    alt: 'Grains de café étalés sur une table en bois',
  },
  {
    repere: 'Semaine 2',
    titre: 'Torréfier lentement',
    texte:
      'Quatorze minutes, jamais plus de douze kilos à la fois, à l’oreille autant qu’au minuteur.',
    alt: 'Grains de café torréfiés, vus de près',
  },
  {
    repere: 'Semaine 3',
    titre: 'Goûter, corriger',
    texte: 'Trois infusions par lot. Si l’une déçoit, la courbe de cuisson repart de zéro.',
    alt: 'Eau versée sur un filtre à café',
  },
  {
    repere: 'Le lundi suivant',
    titre: 'Servir chez vous',
    texte:
      'Le café part le jour même. Il est dans votre tasse moins de dix jours après la cuisson.',
    alt: 'Tasse de café au lait posée sur un comptoir',
  },
];

/**
 * Scène de l'aperçu : une brûlerie fictive. Dans une case que le visiteur n'a pas activée, une fenêtre d'une
 * hauteur d'écran glisse sur le bloc au rythme du tracé (non livrée) ; activée, la page défile pour de vrai.
 */
@Component({
  selector: 'ngs-demo',
  imports: [ParcoursTraceComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div class="fenetre" [class.fenetre--boucle]="enBoucle()">
        <ngs-parcours-trace
          data-hote
          [style.translate]="enBoucle() ? '0 calc((100svh - 100%) * ' + avance() + ')' : null"
          titre="Du grain à la tasse, en un mois."
          texte="Une petite brûlerie, douze producteurs, et quatre étapes qu’on ne saute jamais."
          [etapes]="etapes"
          [ondulation]="contexte.nombre('ondulation', 70)"
          [pilotage]="enBoucle() ? 'manuel' : 'defilement'"
          [progression]="avance()"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .fenetre {
      width: 100%;
    }
    .fenetre--boucle {
      height: 100svh;
      overflow: hidden;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly avance = creerProgressionAuto();
  protected readonly enBoucle = computed(
    () => this.contexte.vignette() && !this.contexte.manipulation(),
  );
  protected readonly etapes: readonly EtapeParcours[] = TEXTES.map((etape, i) => ({
    ...etape,
    image: imagesDemo('parcours-trace')[i]?.src,
  }));
}
