import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  numberAttribute,
} from '@angular/core';

/** Graduations rendues de part et d'autre de la page : assez pour remplir la réglette. */
const PORTEE = 16;
const VAGUE = 4;

/**
 * Pagination en réglette : les chiffres de la page roulent, la réglette glisse. Les graduations se cliquent
 * pour un saut direct ; au clavier et pour les lecteurs d'écran, ce sont les deux boutons qui servent, et la
 * page est annoncée. Seules les graduations visibles sont dans la page, même pour des centaines de pages.
 * Mouvement coupé ou réduit : tout se place d'un coup.
 */
@Component({
  selector: 'ngs-pagination-reglette',
  templateUrl: './pagination-reglette.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationRegletteComponent {
  readonly total = input.required({ transform: numberAttribute });
  /** Page montrée, à partir de 1, à liaison bidirectionnelle `[(page)]`. */
  readonly page = model(1);
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Pagination');
  readonly libellePrecedent = input('Page précédente');
  readonly libelleSuivant = input('Page suivante');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly rouleau = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  protected readonly courante = computed(() => Math.max(1, Math.min(this.total(), this.page())));
  /** Chiffres de la page, sur autant de colonnes que le total. */
  protected readonly chiffres = computed(() => {
    const colonnes = String(this.total()).length;
    return [...String(this.courante()).padStart(colonnes, '0')].map(Number);
  });
  protected readonly graduations = computed(() => {
    const debut = Math.max(1, this.courante() - PORTEE);
    const fin = Math.min(this.total(), this.courante() + PORTEE);
    return Array.from({ length: fin - debut + 1 }, (_, i) => {
      const page = debut + i;
      const distance = Math.abs(page - this.courante());
      const dresse = Math.max(0, 1 - distance / VAGUE);
      return { page, hauteur: 0.3 + 0.7 * dresse * dresse, longue: page % 5 === 0 };
    });
  });

  protected aller(page: number): void {
    this.page.set(Math.max(1, Math.min(this.total(), page)));
  }
}
