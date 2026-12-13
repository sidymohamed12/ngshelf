import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { NavMobileActionComponent, ActionNav, OngletNav } from '../nav-mobile-action.component';

/** Scène de l'aperçu : la barre seule, à largeur de téléphone (non livrée). */
@Component({
  selector: 'ngs-demo',
  imports: [NavMobileActionComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-nav-mobile-action
          data-hote
          [onglets]="onglets"
          [actions]="actions"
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
      min-height: 14rem;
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
    { libelle: 'Messages', icone: 'messages', badge: 3 },
    { libelle: 'Profil', icone: 'profil' },
  ];
  protected readonly actions: readonly ActionNav[] = [
    { libelle: 'Prendre une photo', icone: 'camera' },
    { libelle: 'Écrire une note', icone: 'note' },
    { libelle: 'Enregistrer un message vocal', icone: 'micro' },
  ];
}
