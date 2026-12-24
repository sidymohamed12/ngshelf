import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { AccordeonRessortComponent, LigneAccordeon } from '../accordeon-ressort.component';

/** Scène de l'aperçu : les réponses d'un réparateur fictif. Dans une case, les lignes s'ouvrent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [AccordeonRessortComponent],
  template: `
    <div class="piece">
      <ngs-accordeon-ressort
        data-hote
        class="accordeon"
        [lignes]="lignes"
        [(ouverte)]="ouverte"
        [animations]="contexte.animations()"
      />
    </div>
  `,
  styles: `
    .accordeon {
      max-width: 34rem;
      min-height: 25rem;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly lignes: readonly LigneAccordeon[] = [
    {
      titre: 'Combien de temps dure une réparation ?',
      texte:
        'Une journée pour un pneu ou un frein, trois jours si une pièce doit venir d’ailleurs.',
    },
    {
      titre: 'Prêtez-vous un vélo ?',
      texte:
        'Oui, gratuitement, dès que la réparation dépasse la journée. Il suffit de le rendre propre.',
    },
    {
      titre: 'Reprenez-vous les vieux vélos ?',
      texte: 'Tous, même rouillés. Ce qui peut rouler repart, le reste devient des pièces.',
    },
    {
      titre: 'Travaillez-vous le samedi ?',
      texte: 'Le matin, sans rendez-vous, de neuf heures à midi et demi.',
    },
  ];
  protected readonly ouverte = signal(0);

  constructor() {
    const battement = creerBattement(1700);
    effect(() => this.ouverte.set([0, 1, 2, -1][battement() % 4] ?? 0));
    jouerUneFois(
      [1, 2].map((rang) => ({ apres: 1300, faire: () => this.ouverte.set(rang) })),
      () => undefined,
    );
  }
}
