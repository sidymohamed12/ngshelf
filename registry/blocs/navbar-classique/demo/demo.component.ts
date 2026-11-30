import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { NavbarClassiqueComponent, LienNav } from '../navbar-classique.component';

/** Scène de l'aperçu : la barre seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NavbarClassiqueComponent],
  template: `
    <div class="piece" style="--largeur-scene: 64rem">
      <div class="scene">
        <ngs-navbar-classique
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
      min-height: 22rem;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(0);
  protected readonly liens: readonly LienNav[] = [
    { libelle: 'Produits' },
    { libelle: 'Solutions' },
    { libelle: 'Tarifs' },
    { libelle: 'Ressources' },
    { libelle: 'Contact' },
  ];
}
