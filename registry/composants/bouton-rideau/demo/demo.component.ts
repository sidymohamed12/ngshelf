import { Component, ElementRef, effect, inject, untracked, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { BoutonRideauComponent } from '../bouton-rideau.component';

/** Scène de l'aperçu : deux actions d'un musée fictif. Dans une case, le pointeur est simulé (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [BoutonRideauComponent],
  template: `
    <div class="piece">
      <div #scene class="scene">
        <ngs-bouton-rideau
          data-hote
          class="un"
          texte="Réserver une visite"
          [animations]="contexte.animations()"
        />
        <ngs-bouton-rideau class="un" texte="Voir le plan" [animations]="contexte.animations()" />
      </div>
    </div>
  `,
  styles: `
    .scene {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.75rem;
      width: 100%;
    }
    .un {
      width: auto;
      container-type: normal;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  private readonly scene = viewChild.required<ElementRef<HTMLElement>>('scene');

  constructor() {
    const battement = creerBattement(900);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3, 4].map((tour) => ({ apres: 900, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    const boutons = [...this.scene().nativeElement.querySelectorAll('button')];
    const vise = [-1, 0, -1, 1][tour % 4];
    boutons.forEach((bouton, rang) => {
      const { left, right, top, bottom } = bouton.getBoundingClientRect();
      const dedans = rang === vise;
      const place =
        rang === 0
          ? { clientX: dedans ? left : right, clientY: (top + bottom) / 2 }
          : { clientX: (left + right) / 2, clientY: dedans ? bottom : top };
      bouton.dispatchEvent(new PointerEvent(dedans ? 'pointerenter' : 'pointerleave', place));
    });
  }
}
