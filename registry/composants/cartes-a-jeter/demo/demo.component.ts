import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { CarteAJeter, CartesAJeterComponent } from '../cartes-a-jeter.component';

/** Scène de l'aperçu : des balades fictives à trier. Dans une case, les cartes partent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [CartesAJeterComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-cartes-a-jeter
          #pile
          data-hote
          libelle="Vos prochaines balades"
          [cartes]="cartes"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .scene {
      width: 100%;
      overflow: hidden;
      padding: 1.5rem 0;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly cartes: readonly CarteAJeter[] = [
    ['La falaise verte', 'Une demi-journée, 9 km'],
    ['Le fjord', 'Deux jours, 31 km'],
    ['Le ravin aux fougères', 'Une journée, 14 km'],
    ['Le lac au réveil', 'Une matinée, 6 km'],
    ['Le camp de neige', 'Trois jours, 28 km'],
  ].map(([titre, texte], rang) => ({
    titre: titre ?? '',
    texte: texte ?? '',
    image: imagesDemo('cartes-a-jeter')[rang]?.src ?? '',
  }));
  private readonly pile = viewChild.required<unknown, ElementRef<HTMLElement>>('pile', {
    read: ElementRef,
  });

  constructor() {
    // Boutons, dans l'ordre : passer, rappeler, garder.
    const toucher = (rang: number): void =>
      this.pile().nativeElement.querySelectorAll('button')[rang]?.click();
    const battement = creerBattement(1100);
    effect(() => {
      const tour = battement();
      if (tour) toucher([2, 0, 2, 1, 1, 1][(tour - 1) % 6] ?? 2);
    });
    jouerUneFois(
      [2, 0, 1, 1].map((rang) => ({ apres: 1100, faire: () => toucher(rang) })),
      () => undefined,
    );
  }
}
