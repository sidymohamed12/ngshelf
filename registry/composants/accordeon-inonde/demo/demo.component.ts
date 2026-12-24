import { Component, ElementRef, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { AccordeonInondeComponent, LigneInonde } from '../accordeon-inonde.component';

/** Scène de l'aperçu : la carte d'un fournil fictif. Dans une case, les lignes s'ouvrent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [AccordeonInondeComponent],
  template: `
    <div class="piece">
      <ngs-accordeon-inonde
        #liste
        data-hote
        [lignes]="lignes"
        [(ouverte)]="ouverte"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly lignes: readonly LigneInonde[] = [
    {
      titre: 'Le levain',
      texte:
        'Nourri deux fois par jour depuis 2011. Il voyage dans la glacière quand on part en congé.',
    },
    { titre: 'La farine', texte: 'Du mil et du blé, moulus le mardi par le voisin d’en face.' },
    {
      titre: 'La cuisson',
      texte: 'Au bois, dès quatre heures. Les premières miches sortent à six.',
    },
  ];
  protected readonly ouverte = signal(0);
  private readonly liste = viewChild.required<unknown, ElementRef<HTMLElement>>('liste', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(1500);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2].map((tour) => ({ apres: 1500, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    const bouton = this.liste().nativeElement.querySelectorAll('button')[tour % 3];
    if (!tour || !bouton) return;
    const { left, top, width, height } = bouton.getBoundingClientRect();
    bouton.dispatchEvent(
      new MouseEvent('click', {
        detail: 1,
        bubbles: true,
        clientX: left + width * 0.25,
        clientY: top + height / 2,
      }),
    );
  }
}
