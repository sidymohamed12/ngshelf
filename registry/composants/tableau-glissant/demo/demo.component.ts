import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import {
  ColonneTableau,
  LigneTableau,
  TableauGlissantComponent,
  TriTableau,
} from '../tableau-glissant.component';

const COLONNES: readonly ColonneTableau[] = [
  { cle: 'nom', libelle: 'Produit' },
  { cle: 'ventes', libelle: 'Ventes', nombre: true },
  { cle: 'marge', libelle: 'Marge', nombre: true, unite: '%' },
  { cle: 'stock', libelle: 'Stock', nombre: true },
];
const LIGNES: readonly LigneTableau[] = [
  { nom: 'Pain complet', ventes: 412, marge: 38, stock: 24 },
  { nom: 'Baguette', ventes: 1860, marge: 22, stock: 140 },
  { nom: 'Éclair café', ventes: 275, marge: 54, stock: 18 },
  { nom: 'Croissant', ventes: 1124, marge: 41, stock: 65 },
  { nom: 'Tarte citron', ventes: 96, marge: 61, stock: 7 },
];
const TRIS: readonly TriTableau[] = [
  { cle: 'ventes', sens: 'decroissant' },
  { cle: 'marge', sens: 'decroissant' },
  { cle: 'nom', sens: 'croissant' },
  { cle: 'stock', sens: 'croissant' },
];

/** Scène de l'aperçu : les ventes d'une boulangerie fictive. */
@Component({
  selector: 'ngs-demo',
  imports: [TableauGlissantComponent],
  template: `
    <div class="piece">
      <ngs-tableau-glissant
        data-hote
        legende="Ventes de la semaine"
        [colonnes]="colonnes"
        [lignes]="lignes"
        [(tri)]="tri"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly colonnes = COLONNES;
  protected readonly lignes = LIGNES;
  protected readonly tri = signal<TriTableau | null>(null);

  constructor() {
    const battement = creerBattement(1700);
    effect(() => {
      if (battement()) this.tri.set(TRIS[battement() % TRIS.length] ?? null);
    });
    jouerUneFois(
      TRIS.slice(0, 2).map((tri) => ({ apres: 1000, faire: () => this.tri.set(tri) })),
      () => undefined,
    );
  }
}
