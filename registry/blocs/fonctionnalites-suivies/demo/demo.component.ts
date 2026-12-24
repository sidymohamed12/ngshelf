import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { EtapeSuivie, FonctionnalitesSuiviesComponent } from '../fonctionnalites-suivies.component';

/** Scène de l'aperçu : la matinée d'une brûlerie fictive. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FonctionnalitesSuiviesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-fonctionnalites-suivies
          data-hote
          titre="Une matinée à la brûlerie"
          texte="Quatre gestes, les mêmes depuis trente ans."
          [etapes]="etapes"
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
  protected readonly etapes: readonly EtapeSuivie[] = [
    ['Goûter', 'Chaque sac est goûté avant d’être acheté. Neuf sur dix repartent.'],
    ['Torréfier', 'Douze kilos à la fois, à l’oreille autant qu’au thermomètre.'],
    ['Reposer', 'Trois jours au calme, sacs ouverts, avant la mouture.'],
    ['Servir', 'Au comptoir dès sept heures, ou chez vous le lendemain.'],
  ].map(([titre, texte], rang) => ({
    titre: titre ?? '',
    texte: texte ?? '',
    image: imagesDemo('fonctionnalites-suivies')[rang]?.src ?? '',
  }));
  protected readonly enBoucle = computed(
    () => this.contexte.vignette() && !this.contexte.manipulation(),
  );
  readonly #avance = creerProgressionAuto();
  private readonly fenetre = viewChild.required<ElementRef<HTMLElement>>('fenetre');

  constructor() {
    effect(() => {
      const avance = 0.1 + this.#avance() * 0.8;
      const { nativeElement: cadre } = this.fenetre();
      if (this.enBoucle()) cadre.scrollTop = avance * (cadre.scrollHeight - cadre.clientHeight);
    });
  }

  /** Les liens de la démonstration ne mènent nulle part. */
  protected retenir(evenement: Event): void {
    if ((evenement.target as HTMLElement).closest('a')) evenement.preventDefault();
  }
}
