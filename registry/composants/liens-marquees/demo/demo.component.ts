import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { LienMarquee, LiensMarqueesComponent } from '../liens-marquees.component';

/** Scène de l'aperçu : les rubriques d'une ferme fictive. Dans une case, le pointeur est simulé (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [LiensMarqueesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-liens-marquees
        #liste
        data-hote
        libelle="Rubriques"
        [liens]="liens"
        [duree]="contexte.nombre('duree', 9)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly liens: readonly LienMarquee[] = [
    { libelle: 'Récoltes', href: '#recoltes', detail: 'Chaque mardi' },
    { libelle: 'Ateliers', href: '#ateliers', detail: 'Greffe et taille' },
    { libelle: 'Marché', href: '#marche', detail: 'De 8 h à 13 h' },
    { libelle: 'La ferme', href: '#ferme', detail: 'Portes ouvertes en mai' },
  ];
  private readonly liste = viewChild.required<unknown, ElementRef<HTMLElement>>('liste', {
    read: ElementRef,
  });
  #vise = -1;

  constructor() {
    const battement = creerBattement(1500);
    effect(() => {
      const rang = battement();
      if (rang) this.#viser((rang - 1) % 5);
    });
    jouerUneFois(
      [0, 1, 2, 4].map((rang) => ({ apres: 1000, faire: () => this.#viser(rang) })),
      () => this.#viser(4),
    );
  }

  /** Le pointeur simulé descend : il sort par le bas et entre par le haut. */
  #viser(rang: number): void {
    const liens = this.liste().nativeElement.querySelectorAll('a');
    liens[this.#vise]?.dispatchEvent(new PointerEvent('pointerleave', { clientY: 1e6 }));
    liens[rang]?.dispatchEvent(new PointerEvent('pointerenter', { clientY: -1e6 }));
    this.#vise = rang;
  }
}
