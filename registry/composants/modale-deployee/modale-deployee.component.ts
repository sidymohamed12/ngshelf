import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

let compteur = 0;

const SORTIE = 0.7;
const MONTEE_PX = 18;
const RETARD_MS = 45;
const COURBE = 'cubic-bezier(.3, 1.12, .4, 1)';

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Boîte de dialogue qui se déploie depuis son bouton d'ouverture, et y retourne. C'est un `<dialog>` natif :
 * le focus y reste, Échap et le clic à côté la ferment, puis le focus revient au bouton. Mouvement coupé ou
 * réduit : elle s'ouvre et se ferme d'un coup.
 */
@Component({
  selector: 'ngs-modale-deployee',
  templateUrl: './modale-deployee.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModaleDeployeeComponent {
  /** Texte du bouton d'ouverture. */
  readonly libelle = input.required<string>();
  readonly titre = input.required<string>();
  /** Nom du bouton de fermeture pour les lecteurs d'écran. */
  readonly libelleFermer = input('Fermer');
  /** Durée du déploiement, en millisecondes. */
  readonly duree = input(480, { transform: numberAttribute });
  /** Vrai quand la fenêtre est ouverte, à liaison bidirectionnelle `[(ouverte)]`. */
  readonly ouverte = model(false);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-modale-deployee-' + compteur++;
  private readonly bouton = viewChild.required<ElementRef<HTMLButtonElement>>('bouton');
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');
  private readonly fond = viewChild.required<ElementRef<HTMLElement>>('fond');
  private readonly contenu = viewChild.required<ElementRef<HTMLElement>>('contenu');
  #animations: Animation[] = [];

  constructor() {
    const demarre = signal(false);
    afterNextRender(() => demarre.set(true));
    effect(() => {
      const ouverte = this.ouverte();
      if (demarre()) untracked(() => (ouverte ? this.#ouvrir() : this.#fermer()));
    });
    inject(DestroyRef).onDestroy(() => this.#annuler());
  }

  /** Échap : la fermeture passe par le retour au bouton. */
  protected annuler(evenement: Event): void {
    evenement.preventDefault();
    this.ouverte.set(false);
  }

  protected cliquer(evenement: MouseEvent): void {
    // Le voile appartient au dialogue : un clic dessus le vise lui, pas son contenu.
    if (evenement.target === this.fenetre().nativeElement) this.ouverte.set(false);
  }

  #ouvrir(): void {
    const fenetre = this.fenetre().nativeElement;
    this.#annuler();
    if (!fenetre.open) fenetre.showModal();
    this.#jouer(false);
  }

  #fermer(): void {
    const fenetre = this.fenetre().nativeElement;
    if (!fenetre.open) return;
    this.#annuler();
    const finir = (): void => {
      this.#annuler();
      fenetre.close();
    };
    const deploiement = this.#jouer(true);
    if (deploiement) deploiement.onfinish = finir;
    else finir();
  }

  #annuler(): void {
    for (const animation of this.#animations) animation.cancel();
    this.#animations = [];
  }

  /** Joue le déploiement, ou son retour. Rend l'animation du fond, la plus longue. */
  #jouer(retour: boolean): Animation | null {
    const fenetre = this.fenetre().nativeElement;
    const fond = this.fond().nativeElement;
    if (typeof fond.animate !== 'function' || !mouvementPermis(fenetre, this.animations())) {
      return null;
    }
    const bouton = this.bouton().nativeElement;
    const depart = bouton.getBoundingClientRect();
    const cadre = fenetre.getBoundingClientRect();
    const duration = this.duree() * (retour ? SORTIE : 1);
    const direction = retour ? 'reverse' : 'normal';
    const fill = 'both';
    // Le fond bouge par ses bords, pas en échelle : l'arrondi des coins ne se déforme pas.
    const deploiement = fond.animate(
      [
        {
          inset: `${depart.top - cadre.top}px ${cadre.right - depart.right}px ${cadre.bottom - depart.bottom}px ${depart.left - cadre.left}px`,
          backgroundColor: getComputedStyle(bouton).backgroundColor,
        },
        { backgroundColor: getComputedStyle(fond).backgroundColor, offset: 0.6 },
        { inset: '0px', backgroundColor: getComputedStyle(fond).backgroundColor },
      ],
      { duration, direction, fill, easing: retour ? 'ease-in-out' : COURBE },
    );
    const voile = fenetre.animate(
      { opacity: [0, 1] },
      { duration, direction, fill, pseudoElement: '::backdrop' },
    );
    const lignes = [...this.contenu().nativeElement.children].map((ligne, i) =>
      ligne.animate(
        { opacity: [0, 1], transform: [`translateY(${MONTEE_PX}px)`, 'none'] },
        retour
          ? { duration: duration * 0.35, direction, fill }
          : { duration: 320, delay: duration * 0.4 + i * RETARD_MS, fill, easing: 'ease-out' },
      ),
    );
    this.#animations = [deploiement, voile, ...lignes];
    return deploiement;
  }
}
