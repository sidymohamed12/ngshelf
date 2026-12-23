import { Component, computed, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { TraineeImagesComponent } from '../trainee-images.component';

const IMAGES: readonly string[] = imagesDemo('trainee-images').map((image) => image.src);

/** Scène de l'aperçu : un studio photo fictif. La traînée tourne en boucle dans les cases de la planche. */
@Component({
  selector: 'ngs-demo',
  imports: [TraineeImagesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-trainee-images
        data-hote
        titre="Montrez-nous votre lumière."
        texte="Le studio ouvre douze résidences photo au printemps. Un mois, un tirage, une exposition."
        action="Envoyer mon dossier"
        routeAction="/candidature"
        lien="Lire le règlement"
        routeLien="/reglement"
        [images]="images"
        [distance]="contexte.nombre('distance', 110)"
        [duree]="contexte.nombre('duree', 1300)"
        [taille]="contexte.nombre('taille', 100)"
        [automatique]="automatique()"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly images = IMAGES;
  protected readonly contexte = inject(ApercuService);
  protected readonly automatique = computed(() =>
    this.contexte.vignette()
      ? ('boucle' as const)
      : this.contexte.choix<'une-fois' | 'boucle' | 'non'>(
          'automatique',
          ['une-fois', 'boucle', 'non'],
          'une-fois',
        ),
  );
}
