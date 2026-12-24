import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { AvatarNouvellesComponent } from '../avatar-nouvelles.component';

/** Scène de l'aperçu : trois visages d'une troupe fictive. Dans une case, les nouvelles se suivent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [AvatarNouvellesComponent],
  template: `
    <div class="piece">
      <div class="rangee">
        @for (un of troupe; track un.nom) {
          <ngs-avatar-nouvelles
            data-hote
            class="un"
            [nom]="un.nom"
            [photos]="un.photos"
            [animations]="contexte.animations()"
            [(vues)]="un.vues"
          />
        }
      </div>
    </div>
  `,
  styles: `
    .rangee {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
      gap: 2rem 1rem;
      width: 100%;
    }
    .un {
      display: grid;
      justify-items: center;
    }
    .un:nth-child(3) {
      display: none;
    }
    @media (min-width: 640px) {
      .un:nth-child(3) {
        display: grid;
      }
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  readonly #images = imagesDemo('avatar-nouvelles');
  protected readonly troupe = ['Khady', 'Ibrahima', 'Aminata'].map((nom, rang) => ({
    nom,
    photos: [0, 3, 6, 9]
      .map((suite) => this.#images[(rang + suite) % this.#images.length])
      .filter((image) => image !== undefined),
    vues: signal(rang),
  }));

  constructor() {
    const battement = creerBattement(900);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3].map((tour) => ({ apres: 900, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    if (tour) this.troupe[tour % 3]?.vues.update((vues) => (vues + 1) % 4);
  }
}
