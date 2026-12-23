import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { LogoEncre, LogosEncreComponent } from '../logos-encre.component';

/** Dessins fictifs, tracés pour l'aperçu. */
function dessin(trace: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${trace}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
const LOGOS: readonly LogoEncre[] = [
  {
    nom: 'Marée',
    phrase: 'Poissonnerie en ligne',
    image: dessin(
      'M2 6c3.5 0 3.5 3 7 3s3.5-3 7-3 3.5 3 6 3v4c-2.5 0-2.5-3-6-3s-3.5 3-7 3-3.5-3-7-3zM2 14c3.5 0 3.5 3 7 3s3.5-3 7-3 3.5 3 6 3v3H2z',
    ),
  },
  {
    nom: 'Halo',
    phrase: 'Lampes réparables',
    image: dessin('M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z'),
  },
  { nom: 'Tangente', phrase: 'Bureau d’études', image: dessin('M2 22 14 2h8L10 22z') },
  {
    nom: 'Quartier',
    phrase: 'Livraison à vélo',
    image: dessin('M2 2h9v9H2zM13 2h9a9 9 0 0 1-9 9zM2 13h9v9a9 9 0 0 1-9-9zM13 13h9v9h-9z'),
  },
  {
    nom: 'Pivot',
    phrase: 'Mobilier de bureau',
    image: dessin('M12 2v10h10A10 10 0 0 1 12 22V12H2A10 10 0 0 1 12 2z'),
  },
  {
    nom: 'Semis',
    phrase: 'Graines paysannes',
    image: dessin('M11 22v-8C5 14 2 10 2 4c6 0 9 3 10 7 1-3 4-5 10-5 0 6-3 9-9 9v7z'),
  },
  {
    nom: 'Cadence',
    phrase: 'École de batterie',
    image: dessin('M2 10h4v12H2zM8 4h4v18H8zM14 13h4v9h-4zM20 7h2v15h-2z'),
  },
  { nom: 'Bivouac', phrase: 'Tentes en location', image: dessin('M12 3 23 21H1zm0 8-4 10h8z') },
];
const TOUR = [0, 1, 5, 6, 2, 3, 7, 4] as const;

/** Scène de l'aperçu : huit clients fictifs. Dans une case, le pointeur est simulé (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [LogosEncreComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-logos-encre
        #grille
        data-hote
        titre="Ils travaillent avec nous"
        texte="Huit maisons, huit métiers, le même atelier derrière."
        [logos]="logos"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly logos = LOGOS;
  private readonly grille = viewChild.required<unknown, ElementRef<HTMLElement>>('grille', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(800);
    effect(() => {
      const temps = battement();
      if (temps) this.#passer(TOUR[(temps - 1) % TOUR.length] ?? 0, TOUR[temps % TOUR.length] ?? 0);
    });
  }

  /** Passe d'une case à sa voisine, comme un pointeur qui franchit leur bord commun. */
  #passer(depart: number, arrivee: number): void {
    const cases = this.grille().nativeElement.querySelectorAll('li > div');
    const milieu = (rang: number): DOMPoint => {
      const { left, top, width, height } = cases[rang]?.getBoundingClientRect() ?? new DOMRect();
      return new DOMPoint(left + width / 2, top + height / 2);
    };
    const [de, vers] = [milieu(depart), milieu(arrivee)];
    const place = { clientX: (de.x + vers.x) / 2, clientY: (de.y + vers.y) / 2 };
    cases[depart]?.dispatchEvent(new PointerEvent('pointerleave', place));
    cases[arrivee]?.dispatchEvent(new PointerEvent('pointerenter', place));
  }
}
