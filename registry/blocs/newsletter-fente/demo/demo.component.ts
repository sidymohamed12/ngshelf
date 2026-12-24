import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { NewsletterFenteComponent } from '../newsletter-fente.component';

/** Scène de l'aperçu : la lettre d'une librairie fictive. Dans une case, la fente s'ouvre et se ferme seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NewsletterFenteComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-newsletter-fente
        data-hote
        titre="Une lettre par mois"
        texte="Trois livres, une recette et l’humeur du quartier. Rien d’autre."
        merci="À très vite"
        libelleOuvrir="Je m’inscris"
        [(ouverte)]="ouverte"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly ouverte = signal(false);

  constructor() {
    const battement = creerBattement(1900);
    effect(() => this.ouverte.set(battement() % 2 === 1));
    jouerUneFois(
      [true, false].map((ouverte) => ({ apres: 1500, faire: () => this.ouverte.set(ouverte) })),
      () => undefined,
    );
  }
}
