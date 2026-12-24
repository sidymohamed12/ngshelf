import { Component, ElementRef, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ChampMotDePasseComponent } from '../champ-mot-de-passe.component';

/** Scène de l'aperçu : la création d'un compte fictif. Dans une case, la saisie se fait seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ChampMotDePasseComponent],
  template: `
    <div class="piece">
      <ngs-champ-mot-de-passe
        #champ
        data-hote
        class="champ"
        libelle="Choisissez un mot de passe"
        [(valeur)]="valeur"
        [animations]="contexte.animations()"
      />
    </div>
  `,
  styles: `
    .champ {
      max-width: 34rem;
      margin-inline: auto;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly valeur = signal('');
  private readonly champ = viewChild.required<unknown, ElementRef<HTMLElement>>('champ', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(900);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3, 4, 5].map((tour) => ({ apres: 900, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    const suite = ['', 'troisbaobabs', 'TroisBaobabs', 'TroisBaobabs7'];
    this.valeur.set(suite[Math.min(tour % 7, 3)] ?? '');
    const bouton = this.champ().nativeElement.querySelector('button');
    if ((bouton?.getAttribute('aria-pressed') === 'true') !== tour % 7 >= 4) bouton?.click();
  }
}
