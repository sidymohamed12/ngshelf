import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { OngletElastique, OngletsElastiquesComponent } from '../onglets-elastiques.component';

const ONGLETS: readonly OngletElastique[] = [
  {
    libelle: 'Cadre',
    contenu:
      'Acier brasé à la main, garanti à vie. Trois tailles, et une potence réglable pour les petits gabarits.',
  },
  {
    libelle: 'Transmission',
    contenu:
      'Courroie crantée et moyeu à huit vitesses. Rien à graisser, et on change de rapport à l’arrêt.',
  },
  {
    libelle: 'Freins',
    contenu:
      'Disques hydrauliques de 160 mm. Les plaquettes se remplacent en cinq minutes, sans outil spécial.',
  },
  {
    libelle: 'Livraison',
    contenu: 'Monté, réglé et livré chez vous sous dix jours. Reste à visser les pédales.',
  },
];
const TOUR = [0, 2, 3, 1] as const;

/** Scène de l'aperçu : la fiche d'un vélo fictif. */
@Component({
  selector: 'ngs-demo',
  imports: [OngletsElastiquesComponent],
  template: `
    <div class="piece">
      <ngs-onglets-elastiques
        data-hote
        libelle="Fiche du vélo"
        [onglets]="onglets"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly onglets = ONGLETS;
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(1500);
    effect(() => this.actif.set(TOUR[battement() % TOUR.length] ?? 0));
    jouerUneFois(
      [2, 0].map((rang) => ({ apres: 900, faire: () => this.actif.set(rang) })),
      () => undefined,
    );
  }
}
