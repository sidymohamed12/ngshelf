import { Component, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { LogoGravite, LogosGraviteComponent } from '../logos-gravite.component';

const LOGOS: readonly LogoGravite[] = [
  'Atlas',
  'Boréa',
  'Kora',
  'Delta',
  'Éclat',
  'Fjord',
  'Gaïa',
  'Horizon',
  'Ibis',
  'Jalon',
  'Lagune',
  'Mistral',
  'Néré',
  'Opale',
].map((nom) => ({ nom }));

/** Scène de l'aperçu : des partenaires fictifs. Dans une case, le tas est secoué de temps en temps. */
@Component({
  selector: 'ngs-demo',
  imports: [LogosGraviteComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-logos-gravite
        data-hote
        titre="Ils nous confient leur pain."
        texte="Restaurants, écoles et épiceries : quatorze maisons livrées chaque matin avant sept heures."
        [logos]="logos"
        [gravite]="contexte.nombre('gravite', 100)"
        [rebond]="contexte.nombre('rebond', 45)"
        [remplissage]="contexte.nombre('remplissage', 34)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly logos = LOGOS;
  protected readonly contexte = inject(ApercuService);
  private readonly bloc = viewChild.required(LogosGraviteComponent);

  constructor() {
    const battement = creerBattement(5000);
    effect(() => {
      if (battement() > 0) this.bloc().secouer();
    });
  }
}
