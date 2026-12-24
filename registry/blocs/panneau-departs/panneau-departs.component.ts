import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
} from '@angular/core';

export interface LignePanneau {
  readonly heure: string;
  readonly lieu: string;
  readonly titre: string;
}

export interface JourPanneau {
  readonly nom: string;
  readonly lignes: readonly LignePanneau[];
}

let compteur = 0;

const LETTRES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const VOLET_MS = 70;
/** Volets passés avant la bonne lettre, plus le retard de chaque colonne. */
const VOLETS = 4;
const RETARD = 0.45;
const COLONNES = ['heure', 'lieu', 'titre'] as const;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Programme en lettres à volets ; le texte lu est le vrai, pas les volets. Mouvement coupé ou réduit : il change
 * d'un coup.
 */
@Component({
  selector: 'ngs-panneau-departs',
  templateUrl: './panneau-departs.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanneauDepartsComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly jours = input.required<readonly JourPanneau[]>();
  /** Rang du jour affiché, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-panneau-departs-' + compteur++;
  protected readonly lignes = computed(() => this.jours()[this.actif()]?.lignes ?? []);
  /** Largeur de chaque colonne, en lettres, sur tous les jours. */
  protected readonly largeurs = computed(() => {
    const toutes = this.jours().flatMap(({ lignes }) => lignes);
    const [heure = 1, lieu = 1, titre = 1] = COLONNES.map((colonne) =>
      Math.max(...toutes.map((ligne) => ligne[colonne].length), 1),
    );
    return { heure, lieu, titre };
  });
  readonly #cible = computed(() => {
    const nombre = Math.max(...this.jours().map(({ lignes }) => lignes.length), 1);
    const largeurs = this.largeurs();
    return Array.from({ length: nombre }, (_, rang) =>
      COLONNES.map((colonne) => [
        ...(this.lignes()[rang]?.[colonne] ?? '').toUpperCase().padEnd(largeurs[colonne], ' '),
      ]),
    );
  });
  /** Pas en cours, ou -1 quand tout est arrivé. */
  readonly #pas = signal(-1);
  #avant: readonly (readonly (readonly string[])[])[] = [];
  protected readonly rangees = computed(() => {
    const pas = this.#pas();
    const cible = this.#cible();
    if (pas < 0) return cible;
    return cible.map((colonnes, rang) => {
      let place = 0;
      return colonnes.map((lettres, colonne) =>
        lettres.map((lettre, i) => {
          const avant = this.#avant[rang]?.[colonne]?.[i] ?? ' ';
          const depuis = pas - (place++ * RETARD + rang);
          if (depuis >= VOLETS || avant === lettre) return lettre;
          return depuis <= 0
            ? avant
            : (LETTRES[(rang * 7 + place * 11 + Math.floor(depuis) * 5) % LETTRES.length] ??
                lettre);
        }),
      );
    });
  });
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  #minuterie: ReturnType<typeof setInterval> | undefined;

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    let precedente: readonly (readonly (readonly string[])[])[] | undefined;
    effect(() => {
      const cible = this.#cible();
      if (!pret()) return;
      const avant = precedente;
      precedente = cible;
      if (avant) untracked(() => this.#claquer(avant));
    });
    inject(DestroyRef).onDestroy(() => clearInterval(this.#minuterie));
  }

  #claquer(avant: readonly (readonly (readonly string[])[])[]): void {
    clearInterval(this.#minuterie);
    this.#pas.set(-1);
    if (!mouvementPermis(this.#hote, this.animations())) return;
    this.#avant = avant;
    this.#pas.set(0);
    const { heure, lieu, titre } = this.largeurs();
    const total = Math.ceil((heure + lieu + titre) * RETARD + avant.length + VOLETS);
    this.#hote.querySelectorAll<HTMLElement>('[data-rangee]').forEach((rangee, rang) =>
      rangee.querySelectorAll('[data-lettre]').forEach((lettre, place) => {
        const [ancien, nouveau] = [avant, this.#cible()].map((texte) => texte[rang]?.flat()[place]);
        if (ancien === nouveau) return;
        lettre.animate?.([{ transform: 'rotateX(-88deg)' }, { transform: 'none' }], {
          duration: VOLET_MS,
          iterations: VOLETS,
          delay: (place * RETARD + rang) * VOLET_MS,
        });
      }),
    );
    this.#minuterie = setInterval(() => {
      if (this.#pas() < total) return this.#pas.update((pas) => pas + 1);
      clearInterval(this.#minuterie);
      this.#pas.set(-1);
    }, VOLET_MS);
  }
}
