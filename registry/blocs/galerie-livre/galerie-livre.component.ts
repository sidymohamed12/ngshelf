import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
} from '@angular/core';

export interface PageLivre {
  readonly src: string;
  readonly alt: string;
  readonly legende?: string;
}

let compteur = 0;

/**
 * Album à feuilleter, au clic sur une page ou avec les boutons. Mouvement coupé ou réduit : les pages changent
 * d'un coup.
 */
@Component({
  selector: 'ngs-galerie-livre',
  templateUrl: './galerie-livre.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GalerieLivreComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly pages = input.required<readonly PageLivre[]>();
  /** Nombre de feuilles tournées, à liaison bidirectionnelle `[(tournees)]`. */
  readonly tournees = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-galerie-livre-' + compteur++;
  /** Une feuille porte deux pages : son recto, puis son verso. */
  protected readonly feuilles = computed(() => {
    const pages = this.pages();
    const total = Math.ceil(pages.length / 2);
    return Array.from({ length: total }, (_, rang) => {
      const tournee = rang < this.tournees();
      return {
        rang,
        tournee,
        niveau: tournee ? rang : total - rang,
        faces: [
          { page: pages[rang * 2], visible: rang === this.tournees() },
          { page: pages[rang * 2 + 1], visible: rang === this.tournees() - 1 },
        ],
      };
    });
  });
  protected readonly place = computed(() => {
    if (this.tournees() === 0) return -1;
    return this.tournees() === this.feuilles().length ? 1 : 0;
  });
  protected readonly annonce = computed(() => {
    const vues = this.feuilles().flatMap(({ faces }) => faces.filter(({ visible }) => visible));
    return vues.map(({ page }) => page?.legende ?? page?.alt ?? '').join(', ');
  });

  protected tourner(pas: number): void {
    const total = this.feuilles().length;
    this.tournees.update((tournees) => Math.min(Math.max(tournees + pas, 0), total));
  }
}
