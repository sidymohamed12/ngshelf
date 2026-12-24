import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { Couche, CouchesEclateesComponent } from '../couches-eclatees.component';

/** Scène de l'aperçu : le dessert d'une pâtisserie fictive, couche par couche. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [CouchesEclateesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-couches-eclatees
          data-hote
          titre="Quatre couches, une cuillère"
          [couches]="couches"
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
  readonly #images = imagesDemo('couches-eclatees');
  protected readonly couches: readonly Couche[] = [
    {
      nom: 'Les fraises',
      texte: 'Cueillies le matin, posées entières, sans gelée par-dessus.',
      image: this.#images[0]?.src ?? '',
    },
    { nom: 'La crème', texte: 'Montée à la main, à peine sucrée, trois centimètres pas moins.' },
    {
      nom: 'Le café',
      texte: 'Un biscuit trempé dans l’espresso du comptoir.',
      image: this.#images[1]?.src ?? '',
    },
    { nom: 'Le chocolat', texte: 'Noir, fin, cassant. Il tient tout le reste.' },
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
