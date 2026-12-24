import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ChoixCadre, SelectionCadreComponent } from '../selection-cadre.component';

/** Scène de l'aperçu : les chambres d'une auberge fictive. Dans une case, le choix change seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [SelectionCadreComponent],
  template: `
    <div class="piece">
      <ngs-selection-cadre
        data-hote
        libelle="Quelle chambre vous ferait plaisir ?"
        [choix]="choix"
        [(valeur)]="valeur"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly choix: readonly ChoixCadre[] = [
    { valeur: 'cour', nom: 'Sur cour', detail: 'La plus calme, 62 €' },
    { valeur: 'jardin', nom: 'Côté jardin', detail: 'Porte sur l’herbe, 78 €' },
    { valeur: 'grenier', nom: 'Au grenier', detail: 'Sous les poutres, 70 €' },
    { valeur: 'atelier', nom: 'L’atelier', detail: 'Pour quatre, 110 €' },
  ];
  protected readonly valeur = signal('cour');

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
    this.valeur.set(['cour', 'grenier', 'atelier', 'jardin'][tour % 4] ?? 'cour');
  }
}
