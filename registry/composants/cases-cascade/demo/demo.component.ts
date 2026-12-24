import {
  Component,
  ElementRef,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { CasesCascadeComponent } from '../cases-cascade.component';

/** Scène de l'aperçu : le sac d'une randonnée fictive. Dans une case, les cases se cochent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [CasesCascadeComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-cases-cascade
          #cases
          data-hote
          class="cases"
          libelle="Tout emporter"
          [options]="options"
          [(choisies)]="choisies"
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
    }
    .cases {
      max-width: 30rem;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly options = ['La tente', 'Le réchaud', 'Deux lampes', 'La carte au 1/25 000'];
  protected readonly choisies = signal<readonly string[]>(['Le réchaud']);
  private readonly cases = viewChild.required<unknown, ElementRef<HTMLElement>>('cases', {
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
    if (tour)
      this.cases().nativeElement.querySelectorAll('input')[[2, 0, 0][tour % 3] ?? 0]?.click();
  }
}
