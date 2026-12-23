import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { AvantApresElastiqueComponent } from '../avant-apres-elastique.component';

const VALEURS = [50, 22, 78, 40, 64] as const;
const VIDE = { src: '', alt: '' };

/** Scène de l'aperçu : un atelier de restauration de photos fictif. Dans une case, le bord bouge seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [AvantApresElastiqueComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-avant-apres-elastique
        data-hote
        titre="Rendre ses couleurs au passé."
        texte="Nous restaurons vos tirages abîmés, à partir d’un simple scan. Tirez le bord pour comparer."
        [avant]="avant"
        [apres]="apres"
        libelleAvant="Tirage reçu"
        libelleApres="Restauré"
        [(valeur)]="valeur"
        [elasticite]="contexte.nombre('elasticite', 100)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly valeur = signal<number>(VALEURS[0]);
  protected readonly avant = {
    src: imagesDemo('avant-apres-elastique')[0]?.src ?? VIDE.src,
    alt: 'Cascade dans une vallée boisée, tirage passé en noir et blanc',
  };
  protected readonly apres = {
    src: imagesDemo('avant-apres-elastique')[1]?.src ?? VIDE.src,
    alt: 'La même cascade, en couleurs',
  };

  constructor() {
    const battement = creerBattement(1500);
    effect(() => this.valeur.set(VALEURS[battement() % VALEURS.length] ?? VALEURS[0]));
    jouerUneFois(
      [26, 72, 50].map((valeur) => ({ apres: 900, faire: () => this.valeur.set(valeur) })),
      () => undefined,
    );
  }
}
