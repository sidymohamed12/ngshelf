import { Component, computed, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { ChiffreLiquide, ChiffresLiquidesComponent } from '../chiffres-liquides.component';

const CHIFFRES: readonly ChiffreLiquide[] = [
  { valeur: '87 %', niveau: 87, libelle: 'de l’eau de lavage filtrée, puis remise dans les cuves' },
  { valeur: '42 L', niveau: 42, libelle: 'par lessive, contre cent dans une laverie classique' },
  { valeur: '64 h', niveau: 64, libelle: 'entre deux vidanges complètes du bassin' },
];
const NIVEAU_BAS = 6;

/** Scène de l'aperçu : une laverie fictive. Dans une case, le liquide se vide et remonte (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ChiffresLiquidesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-chiffres-liquides
        data-hote
        titre="La même eau, presque toute l’année."
        texte="Notre laverie de quartier tourne en circuit fermé. Passez la main dans les chiffres."
        [chiffres]="chiffres()"
        [remous]="contexte.nombre('remous', 100)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  readonly #battement = creerBattement(3000);
  protected readonly chiffres = computed(() =>
    this.#battement() % 2
      ? CHIFFRES.map((chiffre) => ({ ...chiffre, niveau: NIVEAU_BAS }))
      : CHIFFRES,
  );
}
