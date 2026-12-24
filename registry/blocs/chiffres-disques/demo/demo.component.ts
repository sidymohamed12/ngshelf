import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { ChiffresDisquesComponent, MesureDisque } from '../chiffres-disques.component';

/** Scène de l'aperçu : une année de récolte dans un potager fictif. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ChiffresDisquesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <div class="espace"></div>
        <ngs-chiffres-disques
          data-hote
          titre="Ce que la terre a donné"
          texte="Une année au potager partagé, pesée sur la même balance."
          [mesures]="mesures"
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
  protected readonly mesures: readonly MesureDisque[] = [
    { valeur: 1240, libelle: 'kilos de tomates' },
    { valeur: 610, libelle: 'kilos de courges' },
    { valeur: 380, libelle: 'kilos de pommes' },
    { valeur: 170, libelle: 'kilos d’oignons' },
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
