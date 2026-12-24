import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { LienMarche, NavbarMarchesComponent } from '../navbar-marches.component';

/** Scène de l'aperçu : une maison de bord de mer fictive. Dans une case, le menu s'ouvre et se ferme seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NavbarMarchesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div class="page" (click)="retenir($event)">
        <ngs-navbar-marches
          #barre
          data-hote
          marque="Grève"
          accueil="#accueil"
          [liens]="liens"
          note="Route de la dune, ouvert d’avril à novembre."
          [marches]="contexte.nombre('marches', 5)"
          [(ouvert)]="ouvert"
          [animations]="contexte.animations()"
        />
        <p class="accroche">La mer au bout du couloir.</p>
      </div>
    </div>
  `,
  styles: `
    .page {
      width: 100%;
      min-height: 100svh;
    }
    .accroche {
      max-width: 10ch;
      margin: 0;
      padding: 12svh max(1.25rem, 5vw);
      font-size: clamp(3.5rem, 11vw, 12rem);
      font-weight: 720;
      line-height: 0.95;
      letter-spacing: -0.05em;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly liens: readonly LienMarche[] = [
    'Séjours',
    'La maison',
    'Autour',
    'Écrire',
  ].map((libelle, i) => ({
    libelle,
    href: '#' + i,
    image: imagesDemo('navbar-marches')[i]?.src ?? '',
  }));
  protected readonly ouvert = signal(false);

  constructor() {
    const battement = creerBattement(2100);
    effect(() => this.ouvert.set(battement() % 2 === 1));
    jouerUneFois(
      [
        { apres: 1200, faire: () => this.ouvert.set(true) },
        { apres: 2400, faire: () => this.ouvert.set(false) },
      ],
      () => undefined,
    );
  }

  /** Les liens de la démonstration ne mènent nulle part. */
  protected retenir(evenement: Event): void {
    if ((evenement.target as HTMLElement).closest('a')) evenement.preventDefault();
  }
}
