import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { SectionRail, SidebarDoubleRailComponent } from '../sidebar-double-rail.component';

/** Scène de l'aperçu : la sidebar seule (non livrée). */
@Component({
  selector: 'ngs-demo',
  imports: [SidebarDoubleRailComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div class="scene">
        <ngs-sidebar-double-rail
          data-hote
          marque="Atelier"
          [sections]="sections"
          [(section)]="section"
          [(actif)]="actif"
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
  protected readonly section = signal(0);
  protected readonly actif = signal('actifs');
  protected readonly sections: readonly SectionRail[] = [
    {
      id: 'projets',
      libelle: 'Projets',
      icone: 'M4 7a1 1 0 0 1 1-1h4l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7z',
      liens: [
        { id: 'actifs', libelle: 'Actifs', badge: 3 },
        { id: 'brouillons', libelle: 'Brouillons' },
        { id: 'modeles', libelle: 'Modèles' },
        { id: 'archives', libelle: 'Archivés' },
      ],
    },
    {
      id: 'messages',
      libelle: 'Messages',
      icone: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9l-4 4v-4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
      badge: 4,
      liens: [
        { id: 'recus', libelle: 'Reçus', badge: 4 },
        { id: 'envoyes', libelle: 'Envoyés' },
        { id: 'brouillons-messages', libelle: 'Brouillons' },
      ],
    },
    {
      id: 'agenda',
      libelle: 'Agenda',
      icone:
        'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10h16M8 4v4M16 4v4',
      liens: [
        { id: 'semaine', libelle: 'Cette semaine' },
        { id: 'mois', libelle: 'Ce mois-ci' },
        { id: 'rappels', libelle: 'Rappels' },
      ],
    },
    {
      id: 'reglages',
      libelle: 'Réglages',
      icone:
        'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1',
      liens: [
        { id: 'profil', libelle: 'Profil' },
        { id: 'equipe', libelle: 'Équipe' },
        { id: 'facturation', libelle: 'Facturation' },
      ],
    },
  ];
}
