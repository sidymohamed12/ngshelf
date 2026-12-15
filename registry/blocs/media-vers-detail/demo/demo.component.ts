import { Component, computed, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { MediaVersDetailComponent } from '../media-vers-detail.component';

/**
 * Scène de l'aperçu : une formation de démonstration. Dans une case que le visiteur n'a pas activée, la
 * progression va et vient d'elle-même (non livrée) ; activée, la scène défile pour de vrai.
 */
@Component({
  selector: 'ngs-demo',
  imports: [MediaVersDetailComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-media-vers-detail
        data-hote
        [src]="image.src"
        [alt]="image.alt"
        surtitre="01 · Parcours"
        titre="Apprendre à voyager léger"
        sousTitre="Dix gestes simples, une valise de cabine."
        [infos]="['7 modules', '6 h', 'Français']"
        texte="Un parcours court et concret pour préparer ses départs sans stress, avec des fiches à garder sous la main."
        [points]="points"
        action="Accéder au parcours"
        mention="Accès libre, sans inscription."
        indice="Défiler"
        [longueur]="contexte.nombre('longueur', 5)"
        [cote]="contexte.choix('cote', cotes, 'gauche')"
        [largeurDepart]="contexte.nombre('largeurDepart', 42)"
        [hauteurDepart]="contexte.nombre('hauteurDepart', 58)"
        [voile]="contexte.nombre('voile', 45)"
        [pilotage]="pilotage()"
        [progression]="progression()"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly cotes = ['gauche', 'droite'] as const;
  protected readonly points = [
    'Choisir ce qui compte vraiment',
    'Plier, rouler, ranger',
    'Garder l’essentiel à portée de main',
  ];
  protected readonly image = imagesDemo('media-vers-detail')[0] ?? { src: '', alt: '' };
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
