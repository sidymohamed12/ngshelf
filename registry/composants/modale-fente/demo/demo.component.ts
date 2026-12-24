import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ModaleFenteComponent } from '../modale-fente.component';

/** Scène de l'aperçu : un carnet de recettes fictif. Dans une case, la fenêtre s'ouvre et se ferme seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ModaleFenteComponent],
  template: `
    <div class="piece">
      <div class="page">
        <p class="nom">Tajine de courge</p>
        <button type="button" class="bouton" (click)="ouverte.set(true)">Retirer la recette</button>
      </div>
      <ngs-modale-fente
        data-hote
        titre="Retirer cette recette ?"
        [(ouverte)]="ouverte"
        [animations]="contexte.animations()"
      >
        Vos notes et vos trois photos partent avec elle.
        <button pied type="button" class="bouton" (click)="ouverte.set(false)">
          Retirer la recette
        </button>
        <button pied type="button" class="bouton autre" (click)="ouverte.set(false)">
          La garder
        </button>
      </ngs-modale-fente>
    </div>
  `,
  styles: `
    .page {
      display: grid;
      justify-items: center;
      align-content: center;
      gap: 1.75rem;
      min-height: 26rem;
      text-align: center;
    }
    .nom {
      margin: 0;
      font-size: clamp(2.5rem, 9vw, 5rem);
      font-weight: 680;
      line-height: 1;
      letter-spacing: -0.05em;
    }
    .bouton {
      min-height: 3.25rem;
      padding: 0 1.5rem;
      border: 1px solid var(--color-ngs-action);
      border-radius: var(--radius-ngs);
      background: var(--color-ngs-action);
      color: var(--color-ngs-on-action);
      font: inherit;
      font-size: 1.0625rem;
      font-weight: 600;
      cursor: pointer;
    }
    .autre {
      background: none;
      color: var(--color-ngs-text);
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly ouverte = signal(false);

  constructor() {
    const battement = creerBattement(1700);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2].map((tour) => ({ apres: 1700, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.ouverte.set(tour % 2 === 1);
  }
}
