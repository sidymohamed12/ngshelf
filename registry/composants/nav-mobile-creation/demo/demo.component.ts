import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { NavMobileCreationComponent, OngletNav, OutilNav } from '../nav-mobile-creation.component';

/** Scène de l'aperçu : la barre seule, à largeur de téléphone (non livrée). */
@Component({
  selector: 'ngs-demo',
  imports: [NavMobileCreationComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-nav-mobile-creation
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
      min-height: 12rem;
      margin-inline: auto;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(0);
  protected readonly onglets: readonly OngletNav[] = [
    { libelle: 'Agenda', icone: 'calendrier' },
    { libelle: 'Piles', icone: 'pile' },
    { libelle: 'Contacts', icone: 'profil' },
    { libelle: 'Fichiers', icone: 'dossier' },
  ];
  protected readonly outils: readonly OutilNav[] = [
    { libelle: 'Note', icone: 'note' },
    { libelle: 'Liste', icone: 'liste' },
    { libelle: 'Photo', icone: 'photo' },
    { libelle: 'Scan', icone: 'scan' },
    { libelle: 'Voix', icone: 'voix' },
    { libelle: 'Croquis', icone: 'croquis' },
  ];
}
