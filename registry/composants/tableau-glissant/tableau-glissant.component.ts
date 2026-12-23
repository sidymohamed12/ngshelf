import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';

export interface ColonneTableau {
  readonly cle: string;
  readonly libelle: string;
  /** Vrai : valeurs numériques, alignées à droite et mises en forme. */
  readonly nombre?: boolean;
  readonly unite?: string;
}
export type LigneTableau = Readonly<Record<string, string | number>>;
export interface TriTableau {
  readonly cle: string;
  readonly sens: 'croissant' | 'decroissant';
}

const DUREE_MS = 520;
const RETARD_MS = 22;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Tableau triable dont les lignes glissent jusqu'à leur nouvelle place. Les en-têtes sont des boutons, et le
 * sens du tri est annoncé (`aria-sort`). Trop large pour l'écran, il défile dans son cadre. Un nombre se trie
 * d'abord du plus grand au plus petit. Mouvement coupé ou réduit : les lignes changent de place d'un coup.
 */
@Component({
  selector: 'ngs-tableau-glissant',
  templateUrl: './tableau-glissant.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableauGlissantComponent {
  /** Titre du tableau, affiché. */
  readonly legende = input.required<string>();
  readonly colonnes = input.required<readonly ColonneTableau[]>();
  readonly lignes = input.required<readonly LigneTableau[]>();
  /** Langue du tri et des nombres. */
  readonly langue = input('fr');
  /** Colonne et sens du tri, à liaison bidirectionnelle `[(tri)]`. */
  readonly tri = model<TriTableau | null>(null);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly triees = computed(() => {
    const tri = this.tri();
    const rangees = this.lignes().map((ligne, cle) => ({ ligne, cle }));
    if (!tri) return rangees;
    const sens = tri.sens === 'croissant' ? 1 : -1;
    const ordre = new Intl.Collator(this.langue(), { numeric: true, sensitivity: 'base' });
    return rangees.sort((a, b) => {
      const [un = '', deux = ''] = [a.ligne[tri.cle], b.ligne[tri.cle]];
      const nombres = typeof un === 'number' && typeof deux === 'number';
      return sens * (nombres ? un - deux : ordre.compare(String(un), String(deux)));
    });
  });
  readonly #format = computed(() => new Intl.NumberFormat(this.langue()));

  private readonly rangs = viewChildren<ElementRef<HTMLElement>>('rang');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  #places = new Map<HTMLElement, number>();

  constructor() {
    const demarre = signal(false);
    afterNextRender(() => demarre.set(true));
    // Les requêtes de vue sont à jour quand l'effet passe : les lignes ont déjà leur nouvelle place.
    effect(() => {
      const rangs = this.rangs().map((rang) => rang.nativeElement);
      this.triees();
      if (demarre()) untracked(() => this.#glisser(rangs));
    });
  }

  protected trier({ cle, nombre }: ColonneTableau): void {
    const premier = nombre ? 'decroissant' : 'croissant';
    const second = nombre ? 'croissant' : 'decroissant';
    this.tri.update((tri) => ({
      cle,
      sens: tri?.cle === cle && tri.sens === premier ? second : premier,
    }));
  }

  protected sens(cle: string): string | null {
    const tri = this.tri();
    if (tri?.cle !== cle) return null;
    return tri.sens === 'croissant' ? 'ascending' : 'descending';
  }

  protected ecrire(ligne: LigneTableau, { cle, unite }: ColonneTableau): string {
    const valeur = ligne[cle] ?? '';
    const texte = typeof valeur === 'number' ? this.#format().format(valeur) : valeur;
    return unite ? `${texte}\u00a0${unite}` : texte;
  }

  #glisser(rangs: readonly HTMLElement[]): void {
    const permis = mouvementPermis(this.#hote, this.animations());
    const places = new Map(rangs.map((rang) => [rang, rang.offsetTop]));
    rangs.forEach((rang, i) => {
      const ecart = (this.#places.get(rang) ?? rang.offsetTop) - rang.offsetTop;
      if (!ecart || !permis || typeof rang.animate !== 'function') return;
      rang.animate(
        { transform: [`translateY(${ecart}px)`, 'none'] },
        {
          duration: DUREE_MS,
          delay: i * RETARD_MS,
          easing: 'cubic-bezier(.3, 1.15, .4, 1)',
          fill: 'backwards',
        },
      );
    });
    this.#places = places;
  }
}
