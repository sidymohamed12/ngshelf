import { Component, ElementRef, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { BoutiqueRayonComponent, ProduitRayon } from '../boutique-rayon.component';

/** Scène de l'aperçu : l'étal d'une épicerie fictive. Dans une case, on filtre et on achète tout seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [BoutiqueRayonComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div class="cadre-page">
        <ngs-boutique-rayon
          #page
          data-hote
          marque="Halle"
          titre="Ce matin sur l’étal"
          [produits]="produits"
          [(panier)]="panier"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .cadre-page {
      width: 100%;
      overflow: clip;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly produits: readonly ProduitRayon[] = [
    { id: 'framboises', nom: 'Framboises', detail: 'La barquette', prix: 4.5, rayon: 'Fruits' },
    { id: 'miel', nom: 'Miel de bruyère', detail: 'Le pot de 500 g', prix: 11, rayon: 'Placard' },
    { id: 'raisin', nom: 'Raisin noir', detail: 'La grappe', prix: 3.2, rayon: 'Fruits' },
    {
      id: 'cafe',
      nom: 'Café en grains',
      detail: 'Le sachet de 250 g',
      prix: 8.9,
      rayon: 'Placard',
    },
    { id: 'fraises', nom: 'Fraises', detail: 'La barquette', prix: 5, rayon: 'Fruits' },
    { id: 'the', nom: 'Thé vert', detail: 'La boîte de 80 g', prix: 7.4, rayon: 'Placard' },
  ].map((produit, rang) => ({ ...produit, image: imagesDemo('boutique-rayon')[rang]?.src ?? '' }));
  protected readonly panier = signal<Readonly<Record<string, number>>>({});
  private readonly page = viewChild.required<unknown, ElementRef<HTMLElement>>('page', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(1300);
    effect(() => {
      const tour = battement() % 7;
      untracked(() => this.#jouer(tour));
    });
    jouerUneFois(
      [2, 4].map((tour) => ({ apres: 1500, faire: () => this.#jouer(tour) })),
      () => undefined,
    );
  }

  /** Remet à zéro, achète, filtre, puis montre tout. */
  #jouer(tour: number): void {
    const hote = this.page().nativeElement;
    const toucher = (selecteur: string, rang: number): void =>
      hote.querySelectorAll<HTMLElement>(selecteur)[rang]?.click();
    if (tour === 0) this.panier.set({});
    if (tour === 1 || tour === 2) toucher('li button:first-child', tour);
    if (tour === 3 || tour === 4) toucher('[role="group"] button', tour - 2);
    if (tour === 5) toucher('[role="group"] button', 0);
  }
}
