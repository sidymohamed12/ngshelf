import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import {
  ArretPlateau,
  FonctionnalitesPlateauComponent,
} from '../fonctionnalites-plateau.component';

/** Scène de l'aperçu : la visite d'une ferme fictive. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FonctionnalitesPlateauComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-fonctionnalites-plateau
          data-hote
          titre="Le tour de la ferme"
          [arrets]="arrets"
          [longueur]="contexte.nombre('longueur', 5)"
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
  readonly #images = imagesDemo('fonctionnalites-plateau');
  protected readonly arrets: readonly ArretPlateau[] = [
    { titre: 'Le verger', texte: 'Deux cents arbres, et des ruches au bout de l’allée.' },
    { titre: 'La cuisine', texte: 'On y transforme le jour même ce qui a été cueilli.' },
    { titre: 'La remise', texte: 'Les paniers partent d’ici, le mercredi et le samedi.' },
    { titre: 'Le chemin', texte: 'Il reste ouvert toute l’année, même quand on dort.' },
  ].map((arret, rang) => ({ ...arret, image: this.#images[rang]?.src ?? '' }));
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
