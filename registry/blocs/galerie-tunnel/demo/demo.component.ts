import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { GalerieTunnelComponent, PhotoTunnel } from '../galerie-tunnel.component';

/** Scène de l'aperçu : l'album d'un club de marche fictif. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [GalerieTunnelComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-galerie-tunnel
          data-hote
          titre="Dix ans de marche"
          [photos]="photos"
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
  protected readonly photos: readonly PhotoTunnel[] = [
    'La rivière au dégel',
    'Les nuages sous le col',
    'La vallée au matin',
    'Le canyon',
    'La brume sur les pins',
    'Le lac',
    'La falaise',
    'Le sentier du retour',
  ].map((legende, i) => ({ legende, image: imagesDemo('galerie-tunnel')[i]?.src ?? '' }));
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
