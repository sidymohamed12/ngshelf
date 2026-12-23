import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ActionEventail, MenuEventailComponent } from '../menu-eventail.component';

const ACTIONS: readonly ActionEventail[] = [
  { libelle: 'Une note', trace: 'M5 4h14v16H5zM9 9h6M9 13h6' },
  { libelle: 'Une photo', trace: 'M4 7h4l2-3h4l2 3h4v12H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
  {
    libelle: 'Un lieu',
    trace: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  },
  { libelle: 'Un enregistrement', trace: 'M9 4h6v9H9zM5 11a7 7 0 0 0 14 0M12 18v3' },
];

/** Scène de l'aperçu : le bouton d'ajout d'un carnet de voyage fictif. */
@Component({
  selector: 'ngs-demo',
  imports: [MenuEventailComponent],
  template: `
    <div class="piece">
      <div class="place">
        <ngs-menu-eventail
          data-hote
          libelle="Ajouter au carnet"
          [actions]="actions"
          [courbure]="contexte.nombre('courbure', 5)"
          [(ouvert)]="ouvert"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .place {
      display: grid;
      align-items: end;
      width: 100%;
      height: 21rem;
      padding-left: min(9rem, 45%);
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actions = ACTIONS;
  protected readonly ouvert = signal(false);

  constructor() {
    const battement = creerBattement(1700);
    effect(() => this.ouvert.set(battement() % 2 === 1));
    jouerUneFois([{ apres: 700, faire: () => this.ouvert.set(true) }], () => undefined);
  }
}
