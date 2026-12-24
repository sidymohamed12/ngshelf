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
  numberAttribute,
  signal,
} from '@angular/core';

export interface LienIle {
  readonly libelle: string;
  readonly href: string;
}

let compteur = 0;

/** Défilement avant que la barre se resserre, puis remontée qui la rouvre, en pixels. */
const SEUIL = 90;
const REMONTEE = 24;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Barre de navigation qui se resserre en île quand on descend la page. Les liens resserrés restent
 * accessibles au clavier : en atteindre un rouvre la barre. Sous 48 rem, un bouton déplie le menu dans l'île.
 * Posez-la en premier enfant de la page : elle colle en haut (`position: sticky`). Mouvement coupé ou réduit :
 * la barre reste ouverte.
 */
@Component({
  selector: 'ngs-navbar-ile',
  templateUrl: './navbar-ile.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarIleComponent {
  /** Nom du site, lien vers l'accueil. */
  readonly marque = input.required<string>();
  readonly accueil = input('/');
  readonly liens = input.required<readonly LienIle[]>();
  /** Lien mis en avant, toujours visible. */
  readonly action = input<LienIle | null>(null);
  /** Rang de la page en cours, montrée dans l'île. */
  readonly actif = input(0, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-navbar-ile-' + compteur++;
  protected readonly menu = signal(false);
  protected readonly visee = signal(false);
  protected readonly lecture = signal(0);
  protected readonly ile = computed(() => this.#descendu() && !this.visee() && !this.menu());
  /** Détachée du bord dès que la page a bougé, même ouverte. */
  protected readonly detachee = computed(() => this.lecture() > 0);

  readonly #descendu = signal(false);
  #haut = 0;

  constructor() {
    const hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const document = hote.ownerDocument;
      const defiler = (evenement: Event): void => {
        const page = evenement.target === document;
        const cadre = page ? document.documentElement : (evenement.target as HTMLElement);
        if (!cadre.contains(hote)) return;
        this.#suivre(cadre, mouvementPermis(hote, this.animations()));
      };
      // En capture : la barre suit aussi un conteneur défilant, pas seulement la page.
      document.addEventListener('scroll', defiler, { capture: true, passive: true });
      destroyRef.onDestroy(() =>
        document.removeEventListener('scroll', defiler, { capture: true }),
      );
    });
  }

  protected quitter(evenement: FocusEvent): void {
    const vers = evenement.relatedTarget as Node | null;
    if (!(evenement.currentTarget as HTMLElement).contains(vers)) this.visee.set(false);
  }

  #suivre(cadre: HTMLElement, permis: boolean): void {
    const y = cadre.scrollTop;
    const course = cadre.scrollHeight - cadre.clientHeight;
    this.lecture.set(course > 0 ? Math.min(1, Math.max(0, y / course)) : 0);
    if (!permis || y < SEUIL) {
      this.#descendu.set(false);
      this.#haut = y;
      return;
    }
    // Repère : le point le plus bas en descendant, le plus haut en remontant.
    if (this.#descendu()) {
      this.#haut = Math.max(this.#haut, y);
      if (y < this.#haut - REMONTEE) this.#descendu.set(false);
    } else {
      this.#haut = Math.min(this.#haut, y);
      if (y > this.#haut + REMONTEE) this.#descendu.set(true);
    }
    if (this.#descendu()) this.menu.set(false);
  }
}
