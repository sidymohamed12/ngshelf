import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import {
  CarteDistribuee,
  FonctionnalitesDistributionComponent,
} from '../fonctionnalites-distribution.component';

/** Scène de l'aperçu : une application de randonnée fictive. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FonctionnalitesDistributionComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-fonctionnalites-distribution
          data-hote
          titre="Quatre atouts dans la poche"
          [cartes]="cartes"
          [longueur]="contexte.nombre('longueur', 3.5)"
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
  protected readonly cartes: readonly CarteDistribuee[] = [
    { nom: 'Sans réseau', texte: 'La carte entière tient dans le téléphone.' },
    { nom: 'Relief réel', texte: 'La pente se lit avant de la monter.' },
    { nom: 'Météo du col', texte: 'Le vent, heure par heure, là-haut.' },
    { nom: 'À plusieurs', texte: 'Chacun voit où sont les autres.' },
  ].map((carte, i) => ({
    ...carte,
    image: imagesDemo('fonctionnalites-distribution')[i]?.src ?? '',
  }));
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
