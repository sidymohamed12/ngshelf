import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { AvatarsRessortComponent, PersonneAvatar } from '../avatars-ressort.component';

const NOMS = ['Moussa', 'Cheikh', 'Aminata', 'Ibrahima', 'Khady', 'Fatou'];
const TOUR = [1, 3, 4, 2, 0] as const;

/** Scène de l'aperçu : les participants d'un atelier fictif. Dans une case, le survol est simulé (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [AvatarsRessortComponent],
  template: `
    <div class="piece">
      <ngs-avatars-ressort
        #groupe
        data-hote
        libelle="Participants à l’atelier"
        [personnes]="personnes"
        [visibles]="5"
        [ecart]="contexte.nombre('ecart', 16)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly personnes: readonly PersonneAvatar[] = [...NOMS, 'Awa', 'Ousmane'].map(
    (nom, i) => ({ nom, image: imagesDemo('avatars-ressort')[i]?.src ?? '' }),
  );
  private readonly groupe = viewChild.required<unknown, ElementRef<HTMLElement>>('groupe', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(900);
    const viser = (rang: number): void => {
      this.groupe()
        .nativeElement.querySelectorAll('li button')
        [rang]?.dispatchEvent(new PointerEvent('pointerenter'));
    };
    effect(() => {
      if (battement()) viser(TOUR[battement() % TOUR.length] ?? 0);
    });
    jouerUneFois(
      [1, 2, 3].map((rang) => ({ apres: 700, faire: () => viser(rang) })),
      () => undefined,
    );
  }
}
