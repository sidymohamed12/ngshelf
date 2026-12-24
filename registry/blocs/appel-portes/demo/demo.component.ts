import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { AppelPortesComponent } from '../appel-portes.component';

/** Scène de l'aperçu : l'invitation d'une auberge fictive. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [AppelPortesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-appel-portes
          data-hote
          titre="La table est mise"
          gauche="Entrez"
          droite="donc"
          texte="Douze couverts, un seul service, ce que le jardin a donné le matin."
          [image]="image"
          action="Réserver une place"
          lien="#reserver"
          [longueur]="contexte.nombre('longueur', 3)"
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
  protected readonly image = imagesDemo('appel-portes')[0]?.src ?? '';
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
