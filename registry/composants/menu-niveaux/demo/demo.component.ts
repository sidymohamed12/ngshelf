import { Component, ElementRef, effect, inject, untracked, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { EntreeNiveau, MenuNiveauxComponent } from '../menu-niveaux.component';

/** Scène de l'aperçu : les actions d'un carnet de croquis fictif. Dans une case, le menu s'ouvre et descend seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [MenuNiveauxComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-menu-niveaux
          #menu
          data-hote
          class="menu"
          libelle="Le croquis"
          [entrees]="entrees"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .scene {
      display: grid;
      justify-content: center;
      align-content: start;
      width: 100%;
      min-height: 22rem;
    }
    .menu {
      width: 17.5rem;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly entrees: readonly EntreeNiveau[] = [
    { libelle: 'Renommer' },
    {
      libelle: 'Exporter',
      enfants: [
        { libelle: 'En image' },
        { libelle: 'En PDF' },
        { libelle: 'Pour l’imprimeur' },
        { libelle: 'Avec les calques' },
      ],
    },
    {
      libelle: 'Ranger dans',
      enfants: [{ libelle: 'Carnet d’hiver' }, { libelle: 'À reprendre' }],
    },
    { libelle: 'Dupliquer' },
  ];
  private readonly menu = viewChild.required<unknown, ElementRef<HTMLElement>>('menu', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(1200);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3].map((tour) => ({ apres: 1200, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    const hote = this.menu().nativeElement;
    const boutons = hote.querySelectorAll<HTMLElement>('ul:not([inert]) button');
    if (tour % 4 === 1) hote.querySelector('button')?.click();
    if (tour % 4 === 2) boutons[1]?.click();
    if (tour % 4 === 3) boutons[4]?.click();
    if (tour && tour % 4 === 0) boutons[0]?.click();
  }
}
