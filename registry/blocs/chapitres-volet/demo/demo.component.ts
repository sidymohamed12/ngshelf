import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { Chapitre, ChapitresVoletComponent } from '../chapitres-volet.component';

/** Scène de l'aperçu : le récit d'une randonnée fictive. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ChapitresVoletComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-chapitres-volet
          data-hote
          titre="Trois jours sur les crêtes"
          [chapitres]="chapitres"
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
  protected readonly chapitres: readonly Chapitre[] = [
    {
      nom: 'Le départ',
      texte: 'Le bus nous laisse au bout de la route. Après, il n’y a plus que le sentier.',
      description: 'Une vallée au pied des montagnes',
    },
    {
      nom: 'La crête',
      texte: 'Huit heures de marche sur le fil, avec le vide des deux côtés et le vent de face.',
      description: 'Des sommets dans la brume',
    },
    {
      nom: 'Le bivouac',
      texte: 'On plante la tente juste avant la nuit. La soupe n’a jamais été aussi bonne.',
      description: 'Un paysage de montagne au soir',
    },
    {
      nom: 'La mer',
      texte: 'Au troisième matin, elle est là, d’un coup, derrière le dernier col.',
      description: 'La mer vue de haut',
    },
  ].map((chapitre, i) => ({ ...chapitre, image: imagesDemo('chapitres-volet')[i]?.src ?? '' }));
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
