import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { NavMobileEncocheComponent, OngletNav } from '../nav-mobile-encoche.component';

/** Scène de l'aperçu : la barre seule, à largeur de téléphone (non livrée). */
@Component({
  selector: 'ngs-demo',
  imports: [NavMobileEncocheComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-nav-mobile-encoche
          data-hote
          style="--ngs-encoche-fond: var(--ngs-color-surface)"
          [onglets]="onglets"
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
      min-height: 8rem;
      margin-inline: auto;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(0);
  protected readonly onglets: readonly OngletNav[] = [
    { libelle: 'Accueil', icone: 'accueil' },
    { libelle: 'Recherche', icone: 'recherche' },
    { libelle: 'Favoris', icone: 'favoris' },
    { libelle: 'Messages', icone: 'messages', badge: 3 },
    { libelle: 'Profil', icone: 'profil' },
  ];
}
