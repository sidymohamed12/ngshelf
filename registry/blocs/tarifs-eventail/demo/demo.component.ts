import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { FormuleTarif, TarifsEventailComponent } from '../tarifs-eventail.component';

const FORMULES: readonly FormuleTarif[] = [
  {
    nom: 'Curieux',
    description: 'Pour mettre les mains dans la farine, une fois par semaine.',
    prixMensuel: 19,
    prixAnnuel: 15,
    avantages: ['Un cours par semaine', 'Tablier prêté', 'Votre pain à emporter'],
    action: 'Choisir Curieux',
    route: '/inscription/curieux',
  },
  {
    nom: 'Assidu',
    description: 'Pour prendre le rythme et suivre votre propre levain.',
    prixMensuel: 49,
    prixAnnuel: 38,
    avantages: ['Trois cours par semaine', 'Four en accès libre', 'Un levain à votre nom'],
    action: 'Choisir Assidu',
    route: '/inscription/assidu',
    vedette: true,
    mention: 'Le plus choisi',
  },
  {
    nom: 'Fournil',
    description: 'Pour celles et ceux qui préparent leur ouverture.',
    prixMensuel: 120,
    prixAnnuel: 96,
    avantages: ['Un poste de travail à vous', 'Suivi par un artisan', 'Vente au marché du samedi'],
    action: 'Choisir Fournil',
    route: '/inscription/fournil',
  },
];

/** Scène de l'aperçu : une école de boulangerie fictive. Dans une case, la période change toute seule. */
@Component({
  selector: 'ngs-demo',
  imports: [TarifsEventailComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-tarifs-eventail
        data-hote
        titre="Trois façons d’apprendre le pain."
        texte="Changez de formule quand vous voulez, d’un mois sur l’autre."
        [formules]="formules"
        [(annuel)]="annuel"
        [inclinaison]="contexte.nombre('inclinaison', 4)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly formules = FORMULES;
  protected readonly contexte = inject(ApercuService);
  protected readonly annuel = signal(false);

  constructor() {
    const battement = creerBattement(2600);
    effect(() => {
      const regle = this.contexte.booleen('annuel', false);
      this.annuel.set(battement() % 2 === 1 ? !regle : regle);
    });
  }
}
