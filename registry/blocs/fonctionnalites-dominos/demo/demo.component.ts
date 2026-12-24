import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { AtoutDomino, FonctionnalitesDominosComponent } from '../fonctionnalites-dominos.component';

/** Scène de l'aperçu : une randonnée à vélo fictive. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FonctionnalitesDominosComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <div class="espace"></div>
        <ngs-fonctionnalites-dominos
          data-hote
          titre="Vous venez, le reste est prêt"
          texte="Quatre jours sur la côte, sans rien porter ni réserver."
          [atouts]="atouts"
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
  readonly #images = imagesDemo('fonctionnalites-dominos');
  protected readonly atouts: readonly AtoutDomino[] = [
    { titre: 'Un vélo à votre taille', texte: 'Réglé la veille, révisé chaque matin.' },
    {
      titre: 'La route',
      texte: 'Quarante kilomètres par jour, jamais plus.',
      image: this.#images[0]?.src ?? '',
    },
    {
      titre: 'Les repas',
      texte: 'Chez l’habitant, à la même table que tout le monde.',
      image: this.#images[1]?.src ?? '',
    },
    { titre: 'Vos bagages roulent devant', texte: 'Ils vous attendent dans la chambre.' },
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
