import { Component, computed, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { CarteRevelee, TexteReveleCartesComponent } from '../texte-revele-cartes.component';

const CARTES = [
  {
    etiquette: 'Bois',
    titre: 'Essences locales',
    texte: 'Du chêne et du noyer choisis à la scierie voisine.',
  },
  {
    etiquette: 'Atelier',
    titre: 'Pièces uniques',
    texte: 'Chaque meuble est tracé, assemblé et poncé à la main.',
  },
  {
    etiquette: 'Finition',
    titre: 'Huiles naturelles',
    texte: 'Un fini mat qui se répare au lieu de se remplacer.',
  },
  {
    etiquette: 'Sur mesure',
    titre: 'Pensé pour chez vous',
    texte: 'Table, étagère ou bureau : aux dimensions de la pièce.',
  },
  {
    etiquette: 'Livraison',
    titre: 'Montage inclus',
    texte: 'Nous installons, vous gardez vos week-ends.',
  },
  {
    etiquette: 'Garantie',
    titre: 'Dix ans',
    texte: 'Un défaut de fabrication ? Nous le reprenons, simplement.',
  },
];

/**
 * Scène de l'aperçu : un atelier de menuiserie fictif. Dans une case que le visiteur n'a pas activée, la
 * progression va et vient d'elle-même (non livrée) ; activée, la scène défile pour de vrai.
 */
@Component({
  selector: 'ngs-demo',
  imports: [TexteReveleCartesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-texte-revele-cartes
        data-hote
        surtitre="L’atelier · Depuis 2009"
        titre="Une petite équipe de menuisiers qui fabrique, à la main, des meubles faits pour durer."
        [cartes]="cartes()"
        [fond]="contexte.choix('fond', fonds, 'sombre')"
        [tailleTexte]="contexte.nombre('tailleTexte', 100)"
        [longueur]="contexte.nombre('longueur', 5)"
        [pilotage]="pilotage()"
        [progression]="progression()"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly fonds = ['sombre', 'clair'] as const;
  protected readonly contexte = inject(ApercuService);
  private readonly images = imagesDemo('texte-revele-cartes');
  protected readonly cartes = computed<readonly CarteRevelee[]>(() =>
    CARTES.slice(0, CARTES.length).map((carte, i) => ({
      ...carte,
      image: this.images[i % this.images.length]?.src ?? '',
      alt: this.images[i % this.images.length]?.alt ?? '',
    })),
  );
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
