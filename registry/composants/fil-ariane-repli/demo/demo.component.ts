import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { FilArianeRepliComponent, NiveauAriane } from '../fil-ariane-repli.component';

/** Scène de l'aperçu : le chemin d'un article de jardinerie fictive. Dans une case, il se déplie seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FilArianeRepliComponent],
  template: `
    <div class="piece">
      <ngs-fil-ariane-repli
        data-hote
        [niveaux]="niveaux"
        [(deplie)]="deplie"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly niveaux: readonly NiveauAriane[] = [
    { libelle: 'Accueil', href: '#accueil' },
    { libelle: 'Jardin', href: '#jardin' },
    { libelle: 'Outils', href: '#outils' },
    { libelle: 'Taille', href: '#taille' },
    { libelle: 'Sécateur' },
  ];
  protected readonly deplie = signal(false);

  constructor() {
    const battement = creerBattement(1600);
    effect(() => this.deplie.set(battement() % 2 === 1));
    jouerUneFois(
      [true, false].map((deplie) => ({ apres: 1300, faire: () => this.deplie.set(deplie) })),
      () => undefined,
    );
  }
}
