import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { NavbarMegaMenuComponent, LienNav } from '../navbar-mega-menu.component';

/** Scène de l'aperçu : la barre seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NavbarMegaMenuComponent],
  template: `
    <div class="piece" style="--largeur-scene: 64rem">
      <div class="scene">
        <ngs-navbar-mega-menu
          data-hote
          marque="Atelier"
          action="Commencer"
          [liens]="liens"
          [(actif)]="actif"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .scene {
      width: 100%;
      min-height: 26rem;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(0);
  protected readonly liens: readonly LienNav[] = [
    {
      libelle: 'Produits',
      enfants: [
        { libelle: 'Analyses', description: 'Suivez vos indicateurs en temps réel.' },
        { libelle: 'Automatisations', description: 'Déclenchez des actions sans écrire de code.' },
        { libelle: 'Intégrations', description: 'Reliez vos outils du quotidien.' },
        { libelle: 'Sécurité', description: 'Gardez la main sur les accès.' },
      ],
    },
    {
      libelle: 'Solutions',
      enfants: [
        { libelle: 'Équipes produit', description: 'Livrez plus vite, avec moins de réunions.' },
        { libelle: 'Support client', description: 'Répondez en quelques minutes.' },
        { libelle: 'Finance', description: 'Clôturez le mois sans stress.' },
      ],
    },
    { libelle: 'Tarifs' },
    { libelle: 'Contact' },
  ];
}
