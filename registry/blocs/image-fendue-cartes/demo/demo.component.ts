import { Component, computed, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { CarteFendue, ImageFendueCartesComponent } from '../image-fendue-cartes.component';

const CARTES: readonly CarteFendue[] = [
  {
    etiquette: 'Avant',
    titre: 'Un itinéraire tracé avec vous',
    texte: 'Un guide vous appelle, écoute vos envies et dessine le parcours étape par étape.',
  },
  {
    etiquette: 'Pendant',
    titre: 'Des hôtes, pas des hôtels',
    texte: 'Vous dormez chez des familles de la vallée et partagez leur table le soir.',
  },
  {
    etiquette: 'Après',
    titre: 'Un carnet qui reste',
    texte: 'Photos, cartes et recettes du voyage, reliées et envoyées chez vous.',
  },
];

/**
 * Scène de l'aperçu : une agence de randonnée fictive. Dans une case que le visiteur n'a pas activée, la
 * progression va et vient d'elle-même (non livrée) ; activée, la scène défile pour de vrai.
 */
@Component({
  selector: 'ngs-demo',
  imports: [ImageFendueCartesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-image-fendue-cartes
        data-hote
        titre="La vallée se découvre à pied."
        texte="Trois temps pour un voyage de dix jours, en petit groupe, du premier appel au retour."
        [image]="image.src"
        [alt]="image.alt"
        [cartes]="cartes"
        [ecart]="contexte.nombre('ecart', 20)"
        [inclinaison]="contexte.nombre('inclinaison', 4)"
        [longueur]="contexte.nombre('longueur', 4)"
        [pilotage]="pilotage()"
        [progression]="progression()"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly cartes = CARTES;
  protected readonly contexte = inject(ApercuService);
  protected readonly image = imagesDemo('image-fendue-cartes')[0] ?? { src: '', alt: '' };
  readonly #auto = creerProgressionAuto();
  /** Case de la planche que le visiteur n'a pas activée : boucle automatique ; activée : vrai défilement. */
  readonly #enBoucle = computed(() => this.contexte.vignette() && !this.contexte.manipulation());
  protected readonly pilotage = computed(() =>
    this.#enBoucle()
      ? ('manuel' as const)
      : this.contexte.choix<'defilement' | 'manuel'>(
          'pilotage',
          ['defilement', 'manuel'],
          'defilement',
        ),
  );
  protected readonly progression = computed(() =>
    this.#enBoucle() ? this.#auto() : this.contexte.nombre('progression', 0.5),
  );
}
