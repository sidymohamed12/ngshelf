import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ClassementCoursesComponent, LigneClassement } from '../classement-courses.component';

/** Scène de l'aperçu : les parfums d'un glacier fictif, chiffres inventés. Dans une case, les années défilent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ClassementCoursesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-classement-courses
        data-hote
        titre="La mangue a mis trois ans"
        texte="Boules vendues chaque été, au comptoir."
        unite="boules"
        [periodes]="periodes"
        [lignes]="lignes"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly periodes = ['2023', '2024', '2025', '2026'];
  protected readonly lignes: readonly LigneClassement[] = [
    { nom: 'Vanille', valeurs: [4200, 4100, 3900, 3700] },
    { nom: 'Chocolat', valeurs: [3900, 4300, 4000, 4150] },
    { nom: 'Fraise', valeurs: [2800, 2500, 2900, 2600] },
    { nom: 'Mangue', valeurs: [900, 2700, 4250, 5600] },
    { nom: 'Bissap', valeurs: [400, 1300, 2600, 3950] },
  ];
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(1600);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3].map((tour) => ({ apres: 1600, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.actif.set(tour % 4);
  }
}
