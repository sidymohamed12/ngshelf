import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ChargementEscalierComponent } from '../chargement-escalier.component';

/** Scène de l'aperçu : le tirage d'un livre photo fictif, prêt au bout de quatre secondes (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ChargementEscalierComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-chargement-escalier
          data-hote
          libelle="On imprime vos douze pages"
          libelleFini="Votre livre est prêt"
          [fini]="fini()"
          [vitesse]="contexte.nombre('vitesse', 620)"
          [animations]="contexte.animations()"
        />
        <button type="button" class="bouton" (click)="fini.set(!fini())">
          {{ fini() ? 'Imprimer encore' : 'Terminer' }}
        </button>
      </div>
    </div>
  `,
  styles: `
    .scene {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      justify-items: center;
      gap: 2rem;
      width: 100%;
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
  protected readonly fini = signal(false);

  constructor() {
    const battement = creerBattement(2000);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2].map((tour) => ({ apres: 2000, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.fini.set(tour % 3 === 2);
  }
}
