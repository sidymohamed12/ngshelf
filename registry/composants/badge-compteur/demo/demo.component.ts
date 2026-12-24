import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { BadgeCompteurComponent } from '../badge-compteur.component';

/** Scène de l'aperçu : la cloche d'une messagerie fictive. Dans une case, les messages arrivent seuls (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [BadgeCompteurComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-badge-compteur
          data-hote
          class="cloche"
          annonce="messages non lus"
          [nombre]="nombre()"
          [animations]="contexte.animations()"
        >
          <svg class="icone" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M6 9.5a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5ZM10 19.5a2.2 2.2 0 0 0 4 0"
            />
          </svg>
        </ngs-badge-compteur>
        <div class="actions">
          <button type="button" class="bouton" (click)="ajouter(1)">Recevoir un message</button>
          <button type="button" class="bouton" (click)="nombre.set(0)">Tout lire</button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .scene {
      display: grid;
      justify-items: center;
      gap: 3rem;
      width: 100%;
      padding-top: 1rem;
    }
    .cloche {
      width: auto;
      container-type: normal;
    }
    .icone {
      display: block;
      width: clamp(5rem, 22vw, 8rem);
      fill: none;
      stroke: currentColor;
      stroke-width: 1.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.5rem;
    }
    .bouton {
      min-height: 3.25rem;
      padding: 0 1.25rem;
      border: 1px solid var(--color-ngs-text);
      border-radius: var(--radius-ngs);
      background: none;
      color: var(--color-ngs-text);
      font: inherit;
      font-size: 1.0625rem;
      font-weight: 600;
      cursor: pointer;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly nombre = signal(0);

  constructor() {
    const battement = creerBattement(1100);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3].map((tour) => ({ apres: 1100, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.nombre.set([0, 1, 2, 9, 12][tour % 5] ?? 0);
  }

  protected ajouter(pas: number): void {
    this.nombre.update((nombre) => nombre + pas);
  }
}
