import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { ImageManifeste, ManifesteImagesComponent } from '../manifeste-images.component';

/** Scène de l'aperçu : le manifeste d'une pépinière fictive. L'espace autour n'est pas livré ; dans une case, il défile seul. */
@Component({
  selector: 'ngs-demo',
  imports: [ManifesteImagesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <div class="espace"></div>
        <ngs-manifeste-images
          data-hote
          [morceaux]="morceaux"
          [animations]="contexte.animations()"
        />
        <div class="espace"></div>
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
    .espace {
      height: 60svh;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly morceaux: readonly (string | ImageManifeste)[] = [
    'On plante des arbres',
    this.#image(0, 'une forêt'),
    'pour des gens',
    this.#image(1, 'une promeneuse au bord d’un lac'),
    'que l’on ne verra jamais. Les racines',
    this.#image(2, 'des grains entre les mains'),
    'prennent dix ans, l’ombre en prend trente, et la forêt',
    this.#image(3, 'un paysage sous un grand ciel'),
    'prend tout son temps.',
  ];

  #image(rang: number, description: string): ImageManifeste {
    return { image: imagesDemo('manifeste-images')[rang]?.src ?? '', description };
  }
  protected readonly enBoucle = computed(
    () => this.contexte.vignette() && !this.contexte.manipulation(),
  );
  readonly #avance = creerProgressionAuto();
  private readonly fenetre = viewChild.required<ElementRef<HTMLElement>>('fenetre');

  constructor() {
    effect(() => {
      const avance = this.#avance();
      const { nativeElement: cadre } = this.fenetre();
      if (this.enBoucle()) cadre.scrollTop = avance * (cadre.scrollHeight - cadre.clientHeight);
    });
  }

  /** Les liens de la démonstration ne mènent nulle part. */
  protected retenir(evenement: Event): void {
    if ((evenement.target as HTMLElement).closest('a')) evenement.preventDefault();
  }
}
