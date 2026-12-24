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
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

export interface LienMarche {
  readonly libelle: string;
  readonly href: string;
  /** Photo décorative montrée quand le lien est visé. */
  readonly image: string;
}

/** Temps laissé à la sortie avant de fermer le dialogue. */
const SORTIE_MS = 950;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Barre de navigation dont le menu couvre l'écran. C'est un `<dialog>` natif : le focus y reste, Échap le
 * ferme et rend le focus au bouton. Mouvement coupé ou réduit : le menu s'ouvre et se ferme d'un coup.
 */
@Component({
  selector: 'ngs-navbar-marches',
  templateUrl: './navbar-marches.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarMarchesComponent {
  readonly marque = input.required<string>();
  readonly accueil = input('/');
  readonly liens = input.required<readonly LienMarche[]>();
  readonly note = input('');
  readonly marches = input(5, { transform: numberAttribute });
  /** Vrai quand le menu est ouvert, à liaison bidirectionnelle `[(ouvert)]`. */
  readonly ouvert = model(false);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly rangs = computed(() => Array.from({ length: this.marches() }, (_, i) => i));
  protected readonly etat = signal<'attente' | 'ici' | 'sorti'>('attente');
  /** Lien visé, et celui qu'il remplace. */
  protected readonly vise = signal({ ici: 0, sorti: -1 });
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly panneau = viewChild.required<ElementRef<HTMLDialogElement>>('panneau');
  #minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect(() => {
      const ouvert = this.ouvert();
      if (pret()) untracked(() => (ouvert ? this.#ouvrir() : this.#fermer()));
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#minuterie));
  }

  /** Échap : la fermeture joue sa sortie avant de rendre la page. */
  protected annuler(evenement: Event): void {
    evenement.preventDefault();
    this.ouvert.set(false);
  }

  protected viser(ici: number): void {
    this.vise.update((vise) => (vise.ici === ici ? vise : { ici, sorti: vise.ici }));
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    const { ici, sorti } = this.vise();
    if (rang === ici) return 'ici';
    return rang === sorti ? 'sorti' : 'attente';
  }

  #ouvrir(): void {
    clearTimeout(this.#minuterie);
    const panneau = this.panneau().nativeElement;
    if (!panneau.open) {
      panneau.showModal();
      // Lecture forcée : les colonnes partent bien d'en haut.
      panneau.getBoundingClientRect();
    }
    this.etat.set('ici');
  }

  #fermer(): void {
    const panneau = this.panneau().nativeElement;
    if (!panneau.open) return;
    const finir = (): void => {
      panneau.close();
      this.etat.set('attente');
      this.vise.set({ ici: 0, sorti: -1 });
    };
    if (!mouvementPermis(this.#hote, this.animations())) return finir();
    this.etat.set('sorti');
    this.#minuterie = setTimeout(finir, SORTIE_MS);
  }
}
