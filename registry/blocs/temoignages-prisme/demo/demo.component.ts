import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { AvisPrisme, TemoignagesPrismeComponent } from '../temoignages-prisme.component';

/** Scène de l'aperçu : les habitués d'une cantine fictive, personnages inventés. Dans une case, le volume roule seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [TemoignagesPrismeComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-temoignages-prisme
        data-hote
        titre="Les habitués en parlent"
        [avis]="avis"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  readonly #photos = imagesDemo('temoignages-prisme');
  protected readonly avis: readonly AvisPrisme[] = [
    {
      citation:
        'Je viens pour la soupe du jeudi. Je reste parce que quelqu’un finit toujours par sortir une guitare.',
      nom: 'Aminata Fall',
      role: 'Vient depuis trois ans',
    },
    {
      citation: 'On m’a demandé ce que je n’aimais pas, pas ce que je voulais. J’ai tout mangé.',
      nom: 'Cheikh Ba',
      role: 'Voisin du dessus',
    },
    {
      citation: 'Ma fille y a appris à éplucher. À la maison, elle dit qu’on fait mal.',
      nom: 'Khady Seck',
      role: 'Cliente du midi',
    },
  ].map((un, rang) => ({ ...un, photo: this.#photos[rang]?.src ?? '' }));
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(2000);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3].map((tour) => ({ apres: 2000, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.actif.set([0, 1, 2, 1][tour % 4] ?? 0);
  }
}
