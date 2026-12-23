import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { DateFrise, FriseAnneesComponent } from '../frise-annees.component';

const RECITS: readonly DateFrise[] = [
  {
    annee: 1968,
    titre: 'Un poêle et deux établis',
    texte: 'Le hangar prend l’eau, mais il est à nous. On y répare des selles et des cartables.',
    description: 'Un établi de travail du cuir',
  },
  {
    annee: 1984,
    titre: 'La boutique sur la rue',
    texte: 'Une vitrine de trois mètres. Les gens entrent pour l’odeur et restent pour discuter.',
    description: 'Une rue pleine de passants',
  },
  {
    annee: 2003,
    titre: 'Le toit vert',
    texte:
      'On déménage à la campagne. Le tannage devient végétal et l’eau repart propre à la rivière.',
    description: 'Une rivière au milieu des sapins',
  },
  {
    annee: 2026,
    titre: 'Trois ateliers',
    texte: 'Vingt-six personnes, dont quatre qui ont appris ici. Le poêle marche toujours.',
    description: 'Des ustensiles rangés sur un plan de travail',
  },
];

/** Scène de l'aperçu : l'histoire d'une sellerie fictive. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FriseAnneesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()">
        <ngs-frise-annees
          data-hote
          titre="D’un hangar à trois ateliers"
          texte="Près de soixante ans de cuir, racontés par ceux qui l’ont cousu."
          [dates]="dates"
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
  protected readonly dates: readonly DateFrise[] = RECITS.map((recit, i) => ({
    ...recit,
    image: imagesDemo('frise-annees')[i]?.src ?? '',
  }));
  protected readonly enBoucle = computed(
    () => this.contexte.vignette() && !this.contexte.manipulation(),
  );
  readonly #avance = creerProgressionAuto();
  private readonly fenetre = viewChild.required<ElementRef<HTMLElement>>('fenetre');

  constructor() {
    effect(() => {
      const avance = this.#avance();
      const { nativeElement: cadre } = this.fenetre();
      const course = cadre.scrollHeight - cadre.clientHeight;
      if (this.enBoucle()) cadre.scrollTop = (0.12 + avance * 0.8) * course;
    });
  }
}
