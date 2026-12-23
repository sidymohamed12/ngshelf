import { Component, DOCUMENT, DestroyRef, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { PagePalettes, TableauPalettesComponent } from '../tableau-palettes.component';

const PERIODE_MS = 5000;

const PAGES: readonly PagePalettes[] = [
  {
    nom: 'Aujourd’hui',
    lignes: [
      { libelle: 'Départs', valeur: '148' },
      { libelle: 'Voyageurs', valeur: '9 214' },
      { libelle: 'À l’heure', valeur: '97,2 %' },
      { libelle: 'Gares', valeur: '36' },
    ],
  },
  {
    nom: 'Ce mois',
    lignes: [
      { libelle: 'Départs', valeur: '4 390' },
      { libelle: 'Voyageurs', valeur: '281 076' },
      { libelle: 'À l’heure', valeur: '95,8 %' },
      { libelle: 'Gares', valeur: '36' },
    ],
  },
  {
    nom: 'Cette année',
    lignes: [
      { libelle: 'Départs', valeur: '51 702' },
      { libelle: 'Voyageurs', valeur: '3 184 550' },
      { libelle: 'À l’heure', valeur: '96,4 %' },
      { libelle: 'Gares ouvertes', valeur: '+ 5' },
    ],
  },
];

/**
 * Scène de l'aperçu : une compagnie ferroviaire fictive, chiffres inventés. Dans une case que le visiteur
 * n'a pas activée, les pages tournent d'elles-mêmes (non livré) ; ailleurs, seuls les boutons les changent.
 */
@Component({
  selector: 'ngs-demo',
  imports: [TableauPalettesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-tableau-palettes
        data-hote
        titre="Le réseau en quelques chiffres"
        [pages]="pages"
        [(page)]="page"
        [fond]="contexte.choix('fond', fonds, 'sombre')"
        [couleurAccent]="contexte.choix('couleurAccent', accents, 'gold')"
        [vitesse]="contexte.nombre('vitesse', 85)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly pages = PAGES;
  protected readonly fonds = ['sombre', 'clair'] as const;
  protected readonly contexte = inject(ApercuService);
  protected readonly page = signal(0);
  protected readonly accents = ['gold', 'tomato', 'currentcolor'] as const;

  constructor() {
    const fenetre = inject(DOCUMENT).defaultView;
    let minuterie = 0;
    const arreter = (): void => fenetre?.clearInterval(minuterie);
    effect(() => {
      arreter();
      const seule = this.contexte.vignette() && !this.contexte.manipulation();
      if (!fenetre || !seule || !this.contexte.animations()) return;
      minuterie = fenetre.setInterval(
        () => this.page.update((page) => (page + 1) % PAGES.length),
        PERIODE_MS,
      );
    });
    inject(DestroyRef).onDestroy(arreter);
  }
}
