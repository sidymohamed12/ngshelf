import { Component, computed, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { MediaExtensibleComponent } from '../media-extensible.component';

/**
 * Scène de l'aperçu : un séjour en Casamance. Dans une case que le visiteur n'a pas activée, la progression
 * va et vient d'elle-même (non livrée) ; activée, la scène défile pour de vrai.
 */
@Component({
  selector: 'ngs-demo',
  imports: [MediaExtensibleComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-media-extensible
        data-hote
        [src]="image.src"
        [alt]="image.alt"
        titre="Casamance, côté rivière"
        [sousTitre]="
          contexte.booleen('afficherSousTitre', true)
            ? 'Quatre jours entre mangrove et villages, au rythme des marées.'
            : ''
        "
        [action]="contexte.booleen('afficherBouton', true) ? 'Voir les séjours' : ''"
        lienAction="/sejours"
        indice="Défiler"
        [fondTitre]="contexte.choix('fondTitre', fonds, 'clair')"
        [opaciteFond]="contexte.nombre('opaciteFond', 70)"
        [tailleTitre]="contexte.nombre('tailleTitre', 100)"
        [tailleTexte]="contexte.nombre('tailleTexte', 100)"
        [tailleBouton]="contexte.nombre('tailleBouton', 100)"
        [largeurDepart]="contexte.nombre('largeurDepart', 42)"
        [hauteurDepart]="contexte.nombre('hauteurDepart', 58)"
        [zoomDepart]="contexte.nombre('zoomDepart', 1.35)"
        [voile]="contexte.nombre('voile', 0.55)"
        [pilotage]="pilotage()"
        [progression]="progression()"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly fonds = ['aucun', 'clair', 'sombre', 'action'] as const;
  protected readonly image = imagesDemo('media-extensible')[0] ?? { src: '', alt: '' };
  protected readonly contexte = inject(ApercuService);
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
