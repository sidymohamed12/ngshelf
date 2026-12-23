import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { FormuleCurseur, TarifsCurseurComponent } from '../tarifs-curseur.component';

const FORMULES: readonly FormuleCurseur[] = [
  { nom: 'Atelier', jusqua: 10, prix: 9, atouts: ['Projets illimités', 'Réponse sous deux jours'] },
  {
    nom: 'Fabrique',
    jusqua: 35,
    prix: 7,
    atouts: ['Droits par équipe', 'Réponse dans la journée'],
  },
  { nom: 'Usine', jusqua: 100, prix: 5, atouts: ['Connexion unique', 'Une personne dédiée'] },
];
const TOUR = [8, 24, 52, 31] as const;

/** Scène de l'aperçu : l'abonnement d'un logiciel de planning fictif. Prix inventés. */
@Component({
  selector: 'ngs-demo',
  imports: [TarifsCurseurComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-tarifs-curseur
        data-hote
        titre="Payez pour qui travaille."
        texte="Un prix par personne, qui baisse quand l’équipe grandit. Pas de palier caché, pas d’engagement."
        [formules]="formules"
        [max]="contexte.nombre('max', 60)"
        [(quantite)]="quantite"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly formules = FORMULES;
  protected readonly quantite = signal(8);

  constructor() {
    const battement = creerBattement(1900);
    effect(() => this.quantite.set(TOUR[battement() % TOUR.length] ?? 8));
    jouerUneFois(
      [24, 12].map((taille) => ({ apres: 1100, faire: () => this.quantite.set(taille) })),
      () => undefined,
    );
  }
}
