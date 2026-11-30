import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { NavbarPleinEcranComponent, LienNav } from '../navbar-plein-ecran.component';

/** Scène de l'aperçu : la barre seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NavbarPleinEcranComponent],
  template: `
    <div class="piece" style="--largeur-scene: 64rem">
      <div class="scene">
        <ngs-navbar-plein-ecran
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
      transform: translateZ(0); /* retient le volet plein écran dans la scène (démo seulement) */
      min-height: 30rem;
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
