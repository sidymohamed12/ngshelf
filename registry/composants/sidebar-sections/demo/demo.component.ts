import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { GroupeSection, SidebarSectionsComponent } from '../sidebar-sections.component';

/** Scène de l'aperçu : la sidebar seule (non livrée). */
@Component({
  selector: 'ngs-demo',
  imports: [SidebarSectionsComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div class="scene">
        <ngs-sidebar-sections
          data-hote
          marque="Atelier"
          [groupes]="groupes"
          [(actif)]="actif"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .scene {
      width: 100%;
      height: 40rem;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal('accueil');
  protected readonly groupes: readonly GroupeSection[] = [
    {
      id: 'principal',
      libelle: 'Principal',
      elements: [
        {
          id: 'accueil',
          libelle: 'Accueil',
          icone: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1v-8z',
        },
        {
          id: 'messages',
          libelle: 'Messages',
          icone: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9l-4 4v-4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
          badge: 4,
        },
        {
          id: 'calendrier',
          libelle: 'Calendrier',
          icone:
            'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10h16M8 4v4M16 4v4',
        },
      ],
    },
    {
      id: 'gestion',
      libelle: 'Gestion',
      elements: [
        {
          id: 'projets',
          libelle: 'Projets',
          icone: 'M4 7a1 1 0 0 1 1-1h4l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7z',
          badge: 12,
        },
        {
          id: 'clients',
          libelle: 'Clients',
          icone:
            'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19a6 6 0 0 1 12 0M16 11a2.5 2.5 0 1 0 0-5M17 14a5 5 0 0 1 4 5',
        },
        { id: 'factures', libelle: 'Factures', icone: 'M4 7h16v10H4zM4 11h16M8 15h3' },
      ],
    },
    {
      id: 'compte',
      libelle: 'Compte',
      elements: [
        {
          id: 'profil',
          libelle: 'Profil',
          icone: 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20a7 7 0 0 1 14 0',
        },
        {
          id: 'reglages',
          libelle: 'Réglages',
          icone:
            'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1',
        },
      ],
    },
  ];
}
