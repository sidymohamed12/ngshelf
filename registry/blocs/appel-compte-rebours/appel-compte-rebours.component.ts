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
  signal,
  untracked,
} from '@angular/core';

let compteur = 0;

const CHIFFRES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const SECONDE_MS = 1000;
const UNITES = [
  { nom: 'jours', secondes: 86_400, base: Infinity },
  { nom: 'heures', secondes: 3600, base: 24 },
  { nom: 'minutes', secondes: 60, base: 60 },
  { nom: 'secondes', secondes: 1, base: 60 },
];

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Compte à rebours vers une date. Le décompte n'est pas annoncé chaque seconde aux lecteurs d'écran. Mouvement
 * coupé ou réduit : les chiffres changent d'un coup.
 */
@Component({
  selector: 'ngs-appel-compte-rebours',
  templateUrl: './appel-compte-rebours.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppelCompteReboursComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly date = input.required<string | number | Date>();
  readonly fini = input('C’est ouvert');
  readonly action = input.required<string>();
  readonly lien = input('/');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-appel-compte-rebours-' + compteur++;
  protected readonly chiffres = CHIFFRES;
  /** Secondes restantes ; `null` avant le navigateur, pour ne pas figer l'heure du serveur. */
  readonly #reste = signal<number | null>(null);
  /** Rendu précédent de chaque case, pour faire tomber l'ancien chiffre. */
  readonly #avant = signal<readonly string[]>([]);
  protected readonly passe = computed(() => this.#reste() === 0);
  protected readonly annonce = computed(() =>
    new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'UTC',
    }).format(new Date(this.date())),
  );
  protected readonly blocs = computed(() => {
    const reste = this.#reste() ?? 0;
    const avant = this.#avant();
    return UNITES.map(({ nom, secondes, base }, rang) => {
      const texte = this.#ecrire(Math.floor(reste / secondes) % base);
      const ancien = (avant[rang] ?? texte).padStart(texte.length, '0');
      return {
        nom,
        cases: [...texte].map((chiffre, i) => ({
          chiffre: Number(chiffre),
          ancien: Number(ancien[i] ?? chiffre),
        })),
      };
    });
  });
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const pret = signal(false);
    const visible = signal(true);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      pret.set(true);
      if (typeof IntersectionObserver === 'undefined') return;
      const observateur = new IntersectionObserver((entrees) =>
        visible.set(entrees.at(-1)?.isIntersecting ?? true),
      );
      observateur.observe(this.#hote);
      destroyRef.onDestroy(() => observateur.disconnect());
    });
    effect((nettoyer) => {
      const cible = new Date(this.date()).getTime();
      if (!pret() || !visible()) return;
      const compter = (): void =>
        untracked(() => this.#poser(Math.max(0, Math.ceil((cible - Date.now()) / SECONDE_MS))));
      compter();
      const minuterie = setInterval(compter, SECONDE_MS);
      nettoyer(() => clearInterval(minuterie));
    });
  }

  protected etatDe(
    chiffre: number,
    { chiffre: ici, ancien }: { chiffre: number; ancien: number },
  ): 'ici' | 'sorti' | 'attente' {
    if (chiffre === ici) return 'ici';
    return chiffre === ancien ? 'sorti' : 'attente';
  }

  #ecrire(nombre: number): string {
    return String(nombre).padStart(2, '0');
  }

  #poser(reste: number): void {
    const avant = this.#reste();
    if (avant === reste) return;
    this.#avant.set(
      UNITES.map(({ secondes, base }) =>
        this.#ecrire(Math.floor((avant ?? reste) / secondes) % base),
      ),
    );
    this.#reste.set(reste);
  }
}
