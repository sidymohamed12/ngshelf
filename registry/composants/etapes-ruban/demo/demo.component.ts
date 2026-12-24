import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { EtapesRubanComponent } from '../etapes-ruban.component';

/** Scène de l'aperçu : une réservation fictive. Dans une case, les étapes se suivent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [EtapesRubanComponent],
  template: `
    <div class="piece">
      <div class="parcours">
        <ngs-etapes-ruban
          data-hote
          libelle="Votre réservation"
          [etapes]="etapes"
          [actif]="actif()"
          [animations]="contexte.animations()"
        />
        <div class="actions">
          <button type="button" class="bouton" [disabled]="actif() === 0" (click)="aller(-1)">
            Revenir
          </button>
          <button
            type="button"
            class="bouton plein"
            [disabled]="actif() === etapes.length"
            (click)="aller(1)"
          >
            Continuer
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .parcours {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      width: 100%;
      gap: 2rem;
    }
    .actions {
      display: flex;
      gap: 0.5rem;
    }
    .bouton {
      min-height: 3.25rem;
      padding: 0 1.5rem;
      border: 1px solid var(--color-ngs-text);
      border-radius: var(--radius-ngs);
      background: none;
      color: var(--color-ngs-text);
      font: inherit;
      font-size: 1.0625rem;
      font-weight: 600;
      cursor: pointer;
    }
    .bouton:disabled {
      border-color: var(--color-ngs-border);
      color: var(--color-ngs-text-muted);
      cursor: default;
    }
    .plein:not(:disabled) {
      border-color: var(--color-ngs-action);
      background: var(--color-ngs-action);
      color: var(--color-ngs-on-action);
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly etapes = ['Vos dates', 'La chambre', 'Le petit mot', 'C’est prêt'];
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(1300);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2].map((tour) => ({ apres: 1300, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.actif.set(tour % 5);
  }

  protected aller(pas: number): void {
    this.actif.update((actif) => actif + pas);
  }
}
