import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { TiroirReculComponent } from '../tiroir-recul.component';

/** Scène de l'aperçu : le panier d'une boutique fictive. Dans une case, le tiroir s'ouvre et se ferme seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [TiroirReculComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div class="fond">
        <div #page class="page">
          <p class="nom">Bivouac</p>
          <button type="button" class="ouvrir" (click)="ouvert.set(true)">Voir le panier</button>
        </div>
      </div>
      <ngs-tiroir-recul
        data-hote
        titre="Votre panier"
        [(ouvert)]="ouvert"
        [page]="page"
        [animations]="contexte.animations()"
      >
        @for (article of articles; track article.nom) {
          <div class="article">
            <span>{{ article.nom }}</span><span>{{ article.prix }}</span>
          </div>
        }
        <button pied type="button" class="ouvrir payer" (click)="ouvert.set(false)">
          Passer commande
        </button>
      </ngs-tiroir-recul>
    </div>
  `,
  styles: `
    .fond {
      width: 100%;
      align-self: stretch;
      overflow: hidden;
      background: var(--color-ngs-action);
    }
    .page {
      display: grid;
      align-content: center;
      justify-items: center;
      gap: 2rem;
      height: 34rem;
      background: var(--color-ngs-surface-alt);
    }
    .nom {
      margin: 0;
      font-size: clamp(3.5rem, 16vw, 9rem);
      font-weight: 740;
      line-height: 1;
      letter-spacing: -0.06em;
    }
    .ouvrir {
      min-height: 3.25rem;
      padding: 0 1.75rem;
      border: 0;
      border-radius: var(--radius-ngs);
      background: var(--color-ngs-action);
      color: var(--color-ngs-on-action);
      font: inherit;
      font-size: 1.0625rem;
      font-weight: 600;
      cursor: pointer;
    }
    .payer {
      width: 100%;
    }
    .article {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      padding: 1.25rem 0;
      border-top: 1px solid var(--color-ngs-border);
      font-size: 1.125rem;
      font-weight: 540;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly articles = [
    { nom: 'Tente deux places', prix: '180 €' },
    { nom: 'Réchaud à bois', prix: '64 €' },
    { nom: 'Lampe frontale', prix: '29 €' },
    { nom: 'Gourde isotherme', prix: '22 €' },
  ];
  protected readonly ouvert = signal(false);

  constructor() {
    const battement = creerBattement(1800);
    effect(() => this.ouvert.set(battement() % 2 === 1));
    jouerUneFois(
      [true, false].map((ouvert) => ({ apres: 1300, faire: () => this.ouvert.set(ouvert) })),
      () => undefined,
    );
  }
}
