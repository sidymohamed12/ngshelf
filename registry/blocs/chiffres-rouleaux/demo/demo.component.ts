import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { ChiffreRouleau, ChiffresRouleauxComponent } from '../chiffres-rouleaux.component';

/** Scène de l'aperçu : le bilan d'une cantine fictive. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ChiffresRouleauxComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <div class="espace"></div>
        <ngs-chiffres-rouleaux
          data-hote
          titre="Une année en cuisine"
          texte="Comptés à la main, chaque soir, sur le tableau du passe."
          [chiffres]="chiffres"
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
  protected readonly chiffres: readonly ChiffreRouleau[] = [
    { valeur: '48 210', libelle: 'repas servis, dimanche compris' },
    { valeur: '96 %', libelle: 'des légumes achetés à moins de trente kilomètres' },
    { valeur: '1 375', libelle: 'litres de bouillon, tous faits le matin' },
  ];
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
