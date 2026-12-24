import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { NavbarTiroirsComponent, RubriqueTiroir } from '../navbar-tiroirs.component';

/** Scène de l'aperçu : la barre d'un loueur de bateaux fictif. Dans une case, elle s'ouvre et se ferme seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NavbarTiroirsComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div class="quai">
        <ngs-navbar-tiroirs
          data-hote
          marque="Ponton"
          action="Réserver"
          lienAction="#reserver"
          [rubriques]="rubriques"
          [(ouverte)]="ouverte"
          [animations]="contexte.animations()"
        />
        <p class="phrase">La mer, à la demi-journée.</p>
      </div>
    </div>
  `,
  styles: `
    .quai {
      display: grid;
      width: 100%;
      grid-template: auto 1fr / minmax(0, 1fr);
      min-height: 44rem;
      background: var(--color-ngs-surface-alt);
    }
    .phrase {
      max-width: 13ch;
      align-self: end;
      margin: 0;
      padding: 2rem max(1rem, 3vw);
      font-size: clamp(2.5rem, 10vw, 9rem);
      font-weight: 700;
      line-height: 0.95;
      letter-spacing: -0.05em;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly rubriques: readonly RubriqueTiroir[] = [
    {
      titre: 'Louer',
      liens: [
        { libelle: 'Voiliers', href: '#voiliers' },
        { libelle: 'Barques', href: '#barques' },
      ],
    },
    {
      titre: 'Apprendre',
      liens: [
        { libelle: 'Première sortie', href: '#sortie' },
        { libelle: 'Permis côtier', href: '#permis' },
      ],
    },
    {
      titre: 'Le port',
      liens: [
        { libelle: 'Marées du jour', href: '#marees' },
        { libelle: 'Nous trouver', href: '#plan' },
      ],
    },
  ];
  protected readonly ouverte = signal(false);

  constructor() {
    const battement = creerBattement(1900);
    effect(() => this.ouverte.set(battement() % 2 === 1));
    jouerUneFois(
      [true, false].map((ouverte) => ({ apres: 1300, faire: () => this.ouverte.set(ouverte) })),
      () => undefined,
    );
  }
}
