import { Component, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { NavbarMasqueeComponent, LienNav } from '../navbar-masquee.component';

/** Scène de l'aperçu : la barre seule, avec de quoi défiler (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NavbarMasqueeComponent],
  template: `
    <div class="piece" style="--largeur-scene: 64rem">
      <div class="scene">
        <ngs-navbar-masquee
          data-hote
          marque="Atelier"
          action="Commencer"
          [liens]="liens"
          [(actif)]="actif"
          [animations]="contexte.animations()"
        />
        <div class="remplissage" aria-hidden="true">
          @for (bloc of blocs; track bloc) {
            <div class="bloc"></div>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    .scene {
      width: 100%;
      min-height: 18rem;
    }
    .remplissage {
      display: grid;
      gap: 1rem;
      padding: 1.5rem clamp(1rem, 4vw, 2rem);
    }
    .bloc {
      height: 11rem;
      border-radius: 0.75rem;
      background: var(--ngs-color-surface-alt, #f1f1f3);
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(0);
  protected readonly liens: readonly LienNav[] = [
    { libelle: 'Produits' },
    { libelle: 'Solutions' },
    { libelle: 'Tarifs' },
    { libelle: 'Ressources' },
    { libelle: 'Contact' },
  ];
  protected readonly blocs = [1, 2, 3, 4, 5, 6];
}
