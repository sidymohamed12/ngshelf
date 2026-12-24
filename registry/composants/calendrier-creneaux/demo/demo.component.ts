import { Component, ElementRef, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { CalendrierCreneauxComponent, JourCreneaux } from '../calendrier-creneaux.component';

/** Scène de l'aperçu : l'agenda d'une réparatrice de vélos fictive. Dans une case, les jours défilent seuls (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [CalendrierCreneauxComponent],
  template: `
    <div class="piece">
      <ngs-calendrier-creneaux
        #agenda
        data-hote
        libelle="Déposer votre vélo"
        [jours]="jours"
        [(choix)]="choix"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly jours: readonly JourCreneaux[] = [
    { date: '2027-01-04', heures: ['08:30', '09:15', '10:00', '14:30', '16:00'] },
    { date: '2027-01-05', heures: ['09:00', '11:30', '15:00'] },
    { date: '2027-01-06', heures: [] },
    { date: '2027-01-07', heures: ['08:30', '10:45', '13:00', '14:15', '15:30', '17:00', '17:45'] },
    { date: '2027-01-08', heures: ['10:00', '12:30', '16:15', '18:00'] },
  ];
  protected readonly choix = signal('');
  private readonly agenda = viewChild.required<unknown, ElementRef<HTMLElement>>('agenda', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(1300);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2].map((tour) => ({ apres: 1300, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    const rang = [0, 3, 1, 4][tour % 4] ?? 0;
    if (tour)
      this.agenda().nativeElement.querySelectorAll<HTMLElement>('[role="tab"]')[rang]?.click();
  }
}
