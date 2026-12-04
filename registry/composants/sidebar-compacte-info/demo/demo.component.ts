import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { ElementCompact, SidebarCompacteInfoComponent } from '../sidebar-compacte-info.component';

/** Scène de l'aperçu : la sidebar seule (non livrée). */
@Component({
  selector: 'ngs-demo',
  imports: [SidebarCompacteInfoComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div class="scene">
        <ngs-sidebar-compacte-info
          data-hote
          marque="Atelier"
          [elements]="elements"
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
  protected readonly actif = signal(0);
  protected readonly elements: readonly ElementCompact[] = [
    { libelle: 'Accueil', icone: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1v-8z' },
    {
      libelle: 'Messages',
      icone: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9l-4 4v-4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
      badge: 4,
    },
    {
      libelle: 'Projets',
      icone: 'M4 7a1 1 0 0 1 1-1h4l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7z',
    },
    {
      libelle: 'Agenda',
      icone:
        'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10h16M8 4v4M16 4v4',
      badge: 2,
    },
    { libelle: 'Rapports', icone: 'M5 20V10M12 20V4M19 20v-7' },
    { libelle: 'Factures', icone: 'M4 7h16v10H4zM4 11h16M8 15h3' },
    {
      libelle: 'Réglages',
      icone:
        'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1',
    },
  ];
}
