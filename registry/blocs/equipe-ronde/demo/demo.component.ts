import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { EquipeRondeComponent, MembreRonde } from '../equipe-ronde.component';

/** Scène de l'aperçu : la brigade d'un fournil fictif. Dans une case, la ronde tourne seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [EquipeRondeComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-equipe-ronde
        data-hote
        titre="Six lèvent la pâte"
        [membres]="membres"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  readonly #photos = imagesDemo('equipe-ronde');
  protected readonly membres: readonly MembreRonde[] = [
    ['Awa Ndiaye', 'Tient le levain'],
    ['Moussa Sarr', 'Au four dès quatre heures'],
    ['Fatou Diop', 'Les pains spéciaux'],
    ['Cheikh Ba', 'Livre à vélo'],
    ['Khady Seck', 'La boutique'],
    ['Ibrahima Fall', 'Les comptes et les croissants'],
  ].map(([nom = '', role = ''], rang) => ({ nom, role, photo: this.#photos[rang]?.src ?? '' }));
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(1800);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3].map((tour) => ({ apres: 1800, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.actif.set([0, 2, 5, 3, 1][tour % 5] ?? 0);
  }
}
