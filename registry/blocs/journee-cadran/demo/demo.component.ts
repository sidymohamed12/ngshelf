import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { JourneeCadranComponent, MomentCadran } from '../journee-cadran.component';

/** Scène de l'aperçu : la journée d'un moulin fictif. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [JourneeCadranComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-journee-cadran
          data-hote
          titre="Une journée au moulin"
          [moments]="moments"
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
  protected readonly moments: readonly MomentCadran[] = [
    {
      heure: '05:40',
      titre: 'On ouvre la vanne',
      texte: 'L’eau met dix minutes à arriver, on en profite pour le café.',
    },
    {
      heure: '08:15',
      titre: 'La meule tourne',
      texte: 'Quarante kilos à l’heure, pas plus, sinon la farine chauffe.',
    },
    {
      heure: '12:30',
      titre: 'Tout le monde à table',
      texte: 'Le pain vient d’en face, avec la farine d’hier.',
    },
    {
      heure: '17:45',
      titre: 'On ferme, on balaie',
      texte: 'La poussière part au poulailler, rien ne se perd.',
    },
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
