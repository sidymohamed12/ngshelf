import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';

let compteur = 0;

const CHIFFRES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const MOTIF_CHIFFRE = /\d/;
/** Part d'une carte qui doit être à l'écran pour qu'elle soit distribuée. */
const PART_VISIBLE = 0.25;

export interface FormuleTarif {
  readonly nom: string;
  readonly description?: string;
  /** Prix affiché quand on paie au mois. */
  readonly prixMensuel: number;
  /** Prix affiché quand on paie à l'année ; absent : le prix mensuel. */
  readonly prixAnnuel?: number;
  readonly avantages: readonly string[];
  readonly action: string;
  readonly route: string;
  /** Carte mise en avant : couleur d'action et mention `mention`. */
  readonly vedette?: boolean;
  readonly mention?: string;
}

interface Caractere {
  /** Rang depuis la droite : un chiffre garde sa roue quand le nombre change de longueur. */
  readonly rang: number;
  readonly texte: string;
  /** Position de la roue, `null` pour une espace ou une virgule. */
  readonly chiffre: number | null;
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Tarifs en éventail : les formules arrivent en paquet, dos visible, puis sont distribuées comme des cartes
 * à jouer. Elles s'écartent en éventail, se retournent en 3D, et la carte visée se redresse. Au changement
 * de période, les chiffres des prix roulent comme un compteur. Sous 56 rem, les cartes s'empilent et se
 * retournent une à une en entrant dans l'écran. Uniquement des transitions CSS ; mouvement coupé ou réduit :
 * cartes en place, prix changés d'un coup.
 */
@Component({
  selector: 'ngs-tarifs-eventail',
  imports: [RouterLink],
  templateUrl: './tarifs-eventail.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TarifsEventailComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Deux à quatre formules, dans l'ordre d'affichage. */
  readonly formules = input.required<readonly FormuleTarif[]>();
  readonly devise = input('€');
  /** Vrai : prix à l'année. Liaison bidirectionnelle `[(annuel)]`. */
  readonly annuel = model(false);
  readonly libelleMensuel = input('Au mois');
  readonly libelleAnnuel = input('À l’année');
  /** Ligne sous le prix, selon la période. */
  readonly noteMensuel = input('par mois, sans engagement');
  readonly noteAnnuel = input('par mois, payé à l’année');
  /** Inclinaison des cartes de l'éventail, en degrés. */
  readonly inclinaison = input(4, { transform: numberAttribute });
  /** false : cartes en place et prix changés d'un coup (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-tarifs-eventail-' + compteur++;
  protected readonly chiffres = CHIFFRES;
  /** Rangs des cartes encore dans le paquet ; vide avant le premier rendu : tout est lisible sans script. */
  protected readonly enPaquet = signal<ReadonlySet<number>>(new Set());
  protected readonly cartes = computed(() => {
    const formules = this.formules();
    return formules.map((formule, i) => {
      const prix = this.annuel()
        ? (formule.prixAnnuel ?? formule.prixMensuel)
        : formule.prixMensuel;
      const texte = prix.toLocaleString('fr-FR');
      return {
        ...formule,
        centre: i - (formules.length - 1) / 2,
        prix: texte,
        caracteres: this.#decouper(texte),
      };
    });
  });

  private readonly elements = viewChildren<ElementRef<HTMLElement>>('carte');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      if (!mouvementPermis(this.#hote.nativeElement, this.animations())) return;
      const cartes = this.elements().map((e) => e.nativeElement);
      this.enPaquet.set(new Set(cartes.keys()));
      const observateur = new IntersectionObserver(
        (entrees) => {
          for (const entree of entrees) {
            if (!entree.isIntersecting) continue;
            observateur.unobserve(entree.target);
            this.#distribuer(cartes.indexOf(entree.target as HTMLElement));
          }
        },
        { threshold: PART_VISIBLE },
      );
      // Une image plus tard : le paquet est peint avant d'être distribué.
      const image = requestAnimationFrame(() => {
        for (const carte of cartes) observateur.observe(carte);
      });
      destroyRef.onDestroy(() => {
        cancelAnimationFrame(image);
        observateur.disconnect();
      });
    });
  }

  #distribuer(rang: number): void {
    this.enPaquet.update((rangs) => new Set([...rangs].filter((r) => r !== rang)));
  }

  #decouper(prix: string): readonly Caractere[] {
    return [...prix].map((texte, i, tous) => ({
      rang: tous.length - i,
      texte,
      chiffre: MOTIF_CHIFFRE.test(texte) ? Number(texte) : null,
    }));
  }
}
