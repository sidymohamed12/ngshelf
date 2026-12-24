import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { HeroRideauComponent } from '../hero-rideau.component';

/** Scène de l'aperçu : la maison d'hôtes fictive des Pins. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [HeroRideauComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-hero-rideau
          data-hote
          [lignes]="lignes"
          [image]="image"
          description="Un sentier dans une forêt de pins"
          [action]="{ libelle: 'Voir les dates libres', href: '#dates' }"
          suite="Quatre chambres, un poêle et la mer à dix minutes de marche."
          [lames]="contexte.nombre('lames', 9)"
          [longueur]="contexte.nombre('longueur', 2)"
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
  protected readonly lignes = ['Une maison', 'sous les pins'];
  protected readonly image = imagesDemo('hero-rideau')[0]?.src ?? '';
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
