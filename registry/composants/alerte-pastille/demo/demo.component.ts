import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { AlertePastilleComponent } from '../alerte-pastille.component';

/** Scène de l'aperçu : l'annonce d'une bibliothèque fictive. Dans une case, elle se range et revient seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [AlertePastilleComponent],
  template: `
    <div class="piece">
      <ngs-alerte-pastille
        data-hote
        titre="Pas de prêt le lundi 29"
        texte="On refait les étagères. Rendez vos livres dans la boîte, côté cour."
        [(ouverte)]="ouverte"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly ouverte = signal(true);

  constructor() {
    const battement = creerBattement(1500);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2].map((tour) => ({ apres: 1500, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.ouverte.set(tour % 2 === 0);
  }
}
