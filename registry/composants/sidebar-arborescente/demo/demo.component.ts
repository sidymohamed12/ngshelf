import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { NoeudArbre, SidebarArborescenteComponent } from '../sidebar-arborescente.component';

/** Scène de l'aperçu : la sidebar seule (non livrée). */
@Component({
  selector: 'ngs-demo',
  imports: [SidebarArborescenteComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div class="scene">
        <ngs-sidebar-arborescente
          data-hote
          marque="Atelier"
          [noeuds]="noeuds"
          [(actif)]="actif"
          [(deplies)]="deplies"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .scene {
      width: 100%;
      height: 34rem;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal('actifs');
  protected readonly deplies = signal<readonly string[]>(['projets']);
  protected readonly noeuds: readonly NoeudArbre[] = [
    {
      id: 'accueil',
      libelle: 'Accueil',
      icone: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1v-8z',
    },
    {
      id: 'projets',
      libelle: 'Projets',
      icone: 'M4 7a1 1 0 0 1 1-1h4l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7z',
      enfants: [
        { id: 'actifs', libelle: 'Actifs', badge: 3 },
        { id: 'brouillons', libelle: 'Brouillons' },
        { id: 'archives', libelle: 'Archivés' },
      ],
    },
    {
      id: 'equipe',
      libelle: 'Équipe',
      icone:
        'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19a6 6 0 0 1 12 0M16 11a2.5 2.5 0 1 0 0-5M17 14a5 5 0 0 1 4 5',
      enfants: [
        { id: 'membres', libelle: 'Membres' },
        { id: 'invitations', libelle: 'Invitations', badge: 2 },
      ],
    },
    { id: 'statistiques', libelle: 'Statistiques', icone: 'M5 20V10M12 20V4M19 20v-7' },
    {
      id: 'reglages',
      libelle: 'Réglages',
      icone:
        'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1',
    },
  ];
}
