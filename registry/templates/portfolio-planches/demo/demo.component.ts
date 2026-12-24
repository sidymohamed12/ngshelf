import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { PortfolioPlanchesComponent, ProjetPlanche } from '../portfolio-planches.component';

/** Scène de l'aperçu : les projets d'une photographe fictive. Dans une case, ils se suivent seuls (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [PortfolioPlanchesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-portfolio-planches
        data-hote
        auteur="Lina Faye"
        metier="Photographe d’architecture"
        contact="#ecrire"
        [projets]="projets"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly projets: readonly ProjetPlanche[] = [
    ['Origami', 'Un immeuble de bureaux, 2026'],
    ['Aplomb', 'Une tour en brume, 2025'],
    ['Puits', 'Une cour vue du sol, 2025'],
    ['Rivage', 'La ville au premier soleil, 2024'],
  ].map(([titre, detail], rang) => ({
    titre: titre ?? '',
    detail: detail ?? '',
    lien: '#projet',
    image: imagesDemo('portfolio-planches')[rang]?.src ?? '',
  }));
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(2100);
    effect(() => this.actif.set(battement() % this.projets.length));
    jouerUneFois(
      [1, 2].map((rang) => ({ apres: 1600, faire: () => this.actif.set(rang) })),
      () => undefined,
    );
  }
}
