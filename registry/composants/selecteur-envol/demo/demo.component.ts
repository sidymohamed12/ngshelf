import { Component, ElementRef, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { SelecteurEnvolComponent } from '../selecteur-envol.component';

/** Scène de l'aperçu : le départ d'un voyage fictif. Dans une case, la liste s'ouvre et choisit seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [SelecteurEnvolComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-selecteur-envol
          #liste
          data-hote
          class="liste"
          libelle="Ville de départ"
          invite="D’où partez-vous ?"
          [options]="villes"
          [(valeur)]="ville"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .scene {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      width: 100%;
      justify-items: center;
      min-height: 25rem;
    }
    .liste {
      max-width: 26rem;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly villes = ['Dakar', 'Thiès', 'Saint-Louis', 'Ziguinchor', 'Kaolack'];
  protected readonly ville = signal('');
  private readonly liste = viewChild.required<unknown, ElementRef<HTMLElement>>('liste', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(1200);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2].map((tour) => ({ apres: 1200, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    const hote = this.liste().nativeElement;
    const rang = [2, 0, 3][Math.floor(tour / 2) % 3] ?? 0;
    if (!tour) return;
    if (tour % 2) hote.querySelector('button')?.click();
    else hote.querySelectorAll<HTMLElement>('[role="option"]')[rang]?.click();
  }
}
