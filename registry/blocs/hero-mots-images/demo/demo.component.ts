import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { HeroMotsImagesComponent } from '../hero-mots-images.component';

/** Scène de l'aperçu : un bureau d'architecture fictif. Dans une case, le titre s'ouvre et se referme en défilant (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [HeroMotsImagesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <div class="espace"></div>
        <ngs-hero-mots-images
          data-hote
          titre="On bâtit {} des maisons basses {} en terre et en {} bois brûlé"
          texte="Trois personnes, un atelier, et des chantiers à moins d’une heure de route."
          [images]="images"
          action="Voir les maisons"
          lien="#maisons"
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
      height: 78svh;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly images = imagesDemo('hero-mots-images');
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
