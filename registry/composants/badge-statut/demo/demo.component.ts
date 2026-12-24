import { Component, computed, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { BadgeStatutComponent, Statut } from '../badge-statut.component';

/** Scène de l'aperçu : le suivi d'un colis fictif. Dans une case, les statuts se suivent seuls (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [BadgeStatutComponent],
  template: `
    <div class="piece">
      <div class="colis">
        <ngs-badge-statut
          data-hote
          class="badge"
          [statuts]="statuts"
          [actuel]="actuel()"
          [animations]="contexte.animations()"
        />
        <button type="button" class="suivant" (click)="avancer()">Statut suivant</button>
      </div>
    </div>
  `,
  styles: `
    .colis {
      display: grid;
      justify-items: center;
      gap: 1.5rem;
    }
    .badge {
      width: auto;
      container-type: normal;
    }
    .suivant {
      min-height: 2.75rem;
      padding: 0 0.5rem;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      font-size: 1.0625rem;
      text-decoration: underline;
      text-underline-offset: 0.25em;
      cursor: pointer;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly statuts: readonly Statut[] = [
    { cle: 'recue', libelle: 'Commande reçue', ton: 'neutre' },
    { cle: 'route', libelle: 'En route', ton: 'cours' },
    { cle: 'livree', libelle: 'Livrée ce matin', ton: 'succes' },
    { cle: 'refusee', libelle: 'Refusée', ton: 'echec' },
  ];
  readonly #rang = signal(0);
  protected readonly actuel = computed(() => this.statuts[this.#rang()]?.cle ?? '');

  constructor() {
    const battement = creerBattement(1400);
    effect(() => this.#rang.set(battement() % this.statuts.length));
    jouerUneFois(
      [1, 2].map((rang) => ({ apres: 1200, faire: () => this.#rang.set(rang) })),
      () => undefined,
    );
  }

  protected avancer(): void {
    this.#rang.update((rang) => (rang + 1) % this.statuts.length);
  }
}
