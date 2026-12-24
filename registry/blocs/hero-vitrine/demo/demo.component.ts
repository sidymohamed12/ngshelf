import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { HeroVitrineComponent, VueVitrine } from '../hero-vitrine.component';

/** Scène de l'aperçu : une agence de marche fictive. Dans une case, les vues se suivent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [HeroVitrineComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-hero-vitrine
        data-hote
        titre="Sentiers du Nord"
        [vues]="vues"
        libelleAction="Voir l’itinéraire"
        [(actif)]="actif"
        [animations]="contexte.animations()"
        (click)="retenir($event)"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly vues: readonly VueVitrine[] = [
    { nom: 'Le fjord', texte: 'Six jours au-dessus de l’eau, de refuge en refuge.' },
    { nom: 'Le glacier', texte: 'Quatre jours encordés, avec une nuit sous la tente.' },
    { nom: 'Le canyon', texte: 'Trois jours de roche rouge et de rivières froides.' },
    { nom: 'La côte', texte: 'Une semaine le long des falaises, face au vent.' },
  ].map((vue, i) => ({
    ...vue,
    href: '#itineraire',
    image: imagesDemo('hero-vitrine')[i]?.src ?? '',
  }));
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(2300);
    effect(() => this.actif.set(battement() % this.vues.length));
    jouerUneFois(
      [1, 2].map((rang) => ({ apres: 1700, faire: () => this.actif.set(rang) })),
      () => undefined,
    );
  }

  /** Les liens de la démonstration ne mènent nulle part. */
  protected retenir(evenement: Event): void {
    if ((evenement.target as HTMLElement).closest('a')) evenement.preventDefault();
  }
}
