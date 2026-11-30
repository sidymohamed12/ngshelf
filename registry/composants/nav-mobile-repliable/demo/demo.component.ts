import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { NavMobileRepliableComponent, ElementMenu } from '../nav-mobile-repliable.component';

/** Scène de l'aperçu : le menu seul, à largeur de téléphone (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NavMobileRepliableComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-nav-mobile-repliable
          data-hote
          [elements]="elements"
          [(actif)]="actif"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .scene {
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      width: min(100%, 23rem);
      min-height: 19rem;
      margin-inline: auto;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(0);
  protected readonly elements: readonly ElementMenu[] = [
    { libelle: 'Accueil', icone: 'accueil' },
    { libelle: 'Boîte de réception', icone: 'boite', badge: 1 },
    { libelle: 'Mes tickets', icone: 'cible' },
    { libelle: 'Projets', icone: 'cube' },
    { libelle: 'Vues', icone: 'couches' },
    { libelle: 'Réglages', icone: 'reglages' },
  ];
}
