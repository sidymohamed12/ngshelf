import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { FichePile, FonctionnalitesPileComponent } from '../fonctionnalites-pile.component';

const TEXTES: readonly Omit<FichePile, 'image'>[] = [
  {
    titre: 'Des sentiers relus à pied',
    texte:
      'Chaque tracé est marché deux fois par an. Un pont emporté disparaît de la carte le jour même.',
    alt: 'Route sinueuse au pied d’une falaise verte',
  },
  {
    titre: 'L’eau, toujours en vue',
    texte:
      'Sources, rivières et robinets sont affichés avec leur débit du moment, même sans réseau.',
    alt: 'Personne debout au bord d’une rivière en forêt',
  },
  {
    titre: 'Un bivouac pour ce soir',
    texte:
      'L’application propose les replats abrités du vent, à moins d’une heure de votre position.',
    alt: 'Tente jaune plantée dans la neige devant des sommets',
  },
  {
    titre: 'Quelqu’un veille',
    texte:
      'Sans nouvelle à l’heure prévue, un proche reçoit votre dernière position et votre itinéraire.',
    alt: 'Phare allumé sous un ciel étoilé',
  },
];

/**
 * Scène de l'aperçu : une application de randonnée fictive. Dans une case que le visiteur n'a pas activée,
 * un cadre d'une hauteur d'écran défile tout seul (non livré) ; activée, la page défile pour de vrai.
 */
@Component({
  selector: 'ngs-demo',
  imports: [FonctionnalitesPileComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()">
        <ngs-fonctionnalites-pile
          data-hote
          titre="Partez léger, on porte la carte."
          texte="Quatre choses que l’application fait pendant que vous regardez le paysage."
          [fiches]="fiches"
          [inclinaison]="contexte.nombre('inclinaison', 7)"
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
  readonly #avance = creerProgressionAuto();
  protected readonly enBoucle = computed(
    () => this.contexte.vignette() && !this.contexte.manipulation(),
  );
  protected readonly fiches: readonly FichePile[] = TEXTES.map((texte, i) => ({
    ...texte,
    image: imagesDemo('fonctionnalites-pile')[i]?.src ?? '',
  }));
  private readonly fenetre = viewChild.required<ElementRef<HTMLElement>>('fenetre');

  constructor() {
    effect(() => {
      const avance = this.#avance();
      const { nativeElement: cadre } = this.fenetre();
      if (this.enBoucle()) cadre.scrollTop = avance * (cadre.scrollHeight - cadre.clientHeight);
    });
  }
}
