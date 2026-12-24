import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { ChiffreTranche, ChiffresTranchesComponent } from '../chiffres-tranches.component';

/** Scène de l'aperçu : le bilan d'un atelier fictif. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ChiffresTranchesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-chiffres-tranches
          data-hote
          titre="Une année à l’atelier"
          [chiffres]="chiffres"
          [tranches]="contexte.nombre('tranches', 6)"
          [longueur]="contexte.nombre('longueur', 4.5)"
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
  protected readonly chiffres: readonly ChiffreTranche[] = [
    { valeur: '412', libelle: 'vélos remis sur la route' },
    { valeur: '38', libelle: 'apprentis passés par l’établi' },
    { valeur: '97 %', libelle: 'de pièces récupérées ou réparées' },
  ];
  protected readonly enBoucle = computed(
    () => this.contexte.vignette() && !this.contexte.manipulation(),
  );
  readonly #avance = creerProgressionAuto();
  private readonly fenetre = viewChild.required<ElementRef<HTMLElement>>('fenetre');

  constructor() {
    effect(() => {
      const avance = 0.06 + this.#avance() * 0.88;
      const { nativeElement: cadre } = this.fenetre();
      if (this.enBoucle()) cadre.scrollTop = avance * (cadre.scrollHeight - cadre.clientHeight);
    });
  }

  /** Les liens de la démonstration ne mènent nulle part. */
  protected retenir(evenement: Event): void {
    if ((evenement.target as HTMLElement).closest('a')) evenement.preventDefault();
  }
}
