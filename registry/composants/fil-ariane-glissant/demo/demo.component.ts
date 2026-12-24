import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { FilArianeGlissantComponent, Maillon } from '../fil-ariane-glissant.component';

/** Scène de l'aperçu : les rayons d'une quincaillerie fictive. Dans une case, le chemin change seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FilArianeGlissantComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-fil-ariane-glissant
          data-hote
          [chemin]="chemin()"
          [animations]="contexte.animations()"
          (click)="remonter($event)"
        />
        <button type="button" class="bouton" (click)="descendre()">
          {{
            profondeur() < tout.length
              ? 'Ouvrir ' + tout[profondeur()]?.libelle
              : 'Revenir au début'
          }}
        </button>
      </div>
    </div>
  `,
  styles: `
    .scene {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 2rem;
      justify-items: start;
      align-content: start;
      width: 100%;
      min-height: 15rem;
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
  protected readonly tout: readonly Maillon[] = [
    { libelle: 'Magasin', lien: '#magasin' },
    { libelle: 'Visserie', lien: '#visserie' },
    { libelle: 'Vis à bois', lien: '#bois' },
    { libelle: 'Tête fraisée', lien: '#fraisee' },
  ];
  protected readonly profondeur = signal(2);
  protected readonly chemin = computed(() => this.tout.slice(0, this.profondeur()));

  constructor() {
    const battement = creerBattement(1200);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3].map((tour) => ({ apres: 1200, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.profondeur.set([2, 4, 1, 3][tour % 4] ?? 2);
  }

  protected descendre(): void {
    this.profondeur.update((rang) => (rang < this.tout.length ? rang + 1 : 1));
  }

  /** Les maillons de la démonstration remontent le chemin sans changer de page. */
  protected remonter(evenement: Event): void {
    const lien = (evenement.target as HTMLElement).closest('a')?.getAttribute('href');
    const rang = this.tout.findIndex((un) => un.lien === lien);
    if (rang < 0) return;
    evenement.preventDefault();
    this.profondeur.set(rang + 1);
  }
}
