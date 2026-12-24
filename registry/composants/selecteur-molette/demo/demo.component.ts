import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ColonneMolette, SelecteurMoletteComponent } from '../selecteur-molette.component';

const deuxChiffres = (n: number): string => String(n).padStart(2, '0');

const CHOIX: readonly (readonly number[])[] = [
  [1, 9, 6],
  [4, 18, 2],
  [2, 7, 9],
  [0, 14, 3],
];

/** Scène de l'aperçu : l'heure d'un rendez-vous. Dans une case, les molettes tournent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [SelecteurMoletteComponent],
  template: `
    <div class="piece">
      <ngs-selecteur-molette
        data-hote
        label="Heure du rendez-vous"
        [colonnes]="colonnes"
        [(choix)]="choix"
        [courbure]="contexte.nombre('courbure', 20)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly choix = signal<readonly number[]>(CHOIX[0] ?? []);
  protected readonly colonnes: readonly ColonneMolette[] = [
    {
      libelle: 'Jour',
      options: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
    },
    { libelle: 'Heure', options: Array.from({ length: 24 }, (_, h) => `${deuxChiffres(h)} h`) },
    { libelle: 'Minutes', options: Array.from({ length: 12 }, (_, m) => deuxChiffres(m * 5)) },
  ];

  constructor() {
    const battement = creerBattement(2200);
    effect(() => this.choix.set(CHOIX[battement() % CHOIX.length] ?? []));
    jouerUneFois(
      [1, 2].map((rang) => ({ apres: 1200, faire: () => this.choix.set(CHOIX[rang] ?? []) })),
      () => undefined,
    );
  }
}
