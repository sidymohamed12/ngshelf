import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { NavMobileOutilsComponent, OngletNav, OutilNav } from '../nav-mobile-outils.component';

/** Scène de l'aperçu : la barre seule, à largeur de téléphone (non livrée). */
@Component({
  selector: 'ngs-demo',
  imports: [NavMobileOutilsComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-nav-mobile-outils
          data-hote
          [onglets]="onglets"
          [outils]="outils"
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
      min-height: 17rem;
      margin-inline: auto;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(0);
  protected readonly onglets: readonly OngletNav[] = [
    { libelle: 'Accueil', icone: 'accueil' },
    { libelle: 'Boîte de réception', icone: 'boite', badge: 1 },
    { libelle: 'Notifications', icone: 'cloche' },
    { libelle: 'Vues', icone: 'couches' },
  ];
  protected readonly outils: readonly OutilNav[] = [
    { libelle: 'Couper', icone: 'ciseaux' },
    { libelle: 'Recadrer', icone: 'recadrer' },
    { libelle: 'Améliorer', icone: 'baguette' },
    { libelle: 'Texte', icone: 'texte' },
    { libelle: 'Audio', icone: 'musique' },
    { libelle: 'Vitesse', icone: 'vitesse' },
    { libelle: 'Dupliquer', icone: 'dupliquer' },
    { libelle: 'Annuler', icone: 'annuler' },
    { libelle: 'Partager', icone: 'partager' },
    { libelle: 'Enregistrer', icone: 'signet' },
    { libelle: 'Supprimer', icone: 'corbeille' },
  ];
}
