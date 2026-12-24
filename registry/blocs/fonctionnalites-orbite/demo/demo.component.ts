import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { ElementOrbite, FonctionnalitesOrbiteComponent } from '../fonctionnalites-orbite.component';

/** Scène de l'aperçu : le sac d'un loueur de matériel fictif. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FonctionnalitesOrbiteComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-fonctionnalites-orbite
          data-hote
          titre="Trois jours dehors, un seul sac"
          [elements]="elements"
          [tours]="contexte.nombre('tours', 0.35)"
          [longueur]="contexte.nombre('longueur', 4)"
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
  protected readonly elements: readonly ElementOrbite[] = [
    'La forêt',
    'Le lac',
    'Le col',
    'La rivière',
    'Le chien',
    'La plage',
  ].map((nom, i) => ({ nom, image: imagesDemo('fonctionnalites-orbite')[i]?.src ?? '' }));
  protected readonly enBoucle = computed(
    () => this.contexte.vignette() && !this.contexte.manipulation(),
  );
  readonly #avance = creerProgressionAuto();
  private readonly fenetre = viewChild.required<ElementRef<HTMLElement>>('fenetre');

  constructor() {
    effect(() => {
      const avance = 0.02 + this.#avance() * 0.98;
      const { nativeElement: cadre } = this.fenetre();
      if (this.enBoucle()) cadre.scrollTop = avance * (cadre.scrollHeight - cadre.clientHeight);
    });
  }

  /** Les liens de la démonstration ne mènent nulle part. */
  protected retenir(evenement: Event): void {
    if ((evenement.target as HTMLElement).closest('a')) evenement.preventDefault();
  }
}
