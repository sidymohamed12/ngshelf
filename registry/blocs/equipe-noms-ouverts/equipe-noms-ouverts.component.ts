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
} from '@angular/core';

let compteur = 0;

const PART_VISIBLE = 0.2;

export interface MembreEquipe {
  readonly prenom: string;
  readonly nom: string;
  readonly role: string;
  /** Adresse du portrait ; format vertical, visage centré. */
  readonly photo: string;
  /** Une ou deux phrases, montrées à côté du nom ouvert. */
  readonly presentation?: string;
  /** Lien montré sous la présentation. */
  readonly lien?: { readonly libelle: string; readonly url: string };
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Équipe en noms géants : le nom visé s'ouvre entre le prénom et le nom de famille, et le portrait apparaît
 * dans la brèche pendant que ses lettres roulent. Au survol, au clavier ou au doigt. La taille des lettres est
 * calculée sur le nom le plus long : aucun nom ne déborde. À l'entrée dans l'écran, les lignes montent une à
 * une. Si les membres ont une présentation, elle glisse le long de la liste jusqu'à la hauteur du nom ouvert
 * (sous la liste quand la place manque). Uniquement des transitions CSS (transform, clip-path) ; mouvement coupé ou réduit : ouverture immédiate.
 */
@Component({
  selector: 'ngs-equipe-noms-ouverts',
  templateUrl: './equipe-noms-ouverts.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipeNomsOuvertsComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly membres = input.required<readonly MembreEquipe[]>();
  /** Rang du membre ouvert, -1 pour aucun. Liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** Taille des noms, en pourcentage de la taille calculée (au-delà de 100, un nom long peut déborder). */
  readonly taille = input(100, { transform: numberAttribute });
  /** Inclinaison du portrait, en degrés. */
  readonly inclinaison = input(-4, { transform: numberAttribute });
  /** false : ouverture immédiate, sans mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-equipe-noms-ouverts-' + compteur++;
  /** Vrai tant que la liste attend d'entrer dans l'écran ; faux avant le premier rendu : lisible sans script. */
  protected readonly attend = signal(false);
  protected readonly lignes = computed(() =>
    this.membres().map((membre) => ({
      ...membre,
      complet: `${membre.prenom} ${membre.nom}`,
      mots: [[...membre.prenom], [...membre.nom]] as const,
    })),
  );
  /** Vrai si au moins un membre a une présentation ou un lien : la colonne de côté apparaît. */
  protected readonly detaille = computed(() =>
    this.membres().some((membre) => membre.presentation || membre.lien),
  );
  /** Place du nom ouvert dans la liste, de 0 (premier) à 1 (dernier). */
  protected readonly part = computed(
    () => Math.max(0, this.actif()) / Math.max(1, this.membres().length - 1),
  );
  /** Longueur du nom le plus long : elle fixe la taille des lettres. */
  protected readonly longueur = computed(() =>
    Math.max(1, ...this.lignes().map((ligne) => ligne.complet.length)),
  );

  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      const hote = this.#hote.nativeElement;
      if (!mouvementPermis(hote, this.animations())) return;
      this.attend.set(true);
      const observateur = new IntersectionObserver(
        (entrees) => {
          if (!entrees.some((entree) => entree.isIntersecting)) return;
          this.attend.set(false);
          observateur.disconnect();
        },
        { threshold: PART_VISIBLE },
      );
      // Une image plus tard : la position de départ est peinte avant la montée des lignes.
      const image = requestAnimationFrame(() => observateur.observe(hote));
      destroyRef.onDestroy(() => {
        cancelAnimationFrame(image);
        observateur.disconnect();
      });
    });
  }

  /** Le survol n'ouvre qu'avec un vrai pointeur : au doigt, c'est l'appui qui ouvre. */
  protected survoler(evenement: PointerEvent, rang: number): void {
    if (evenement.pointerType !== 'touch') this.actif.set(rang);
  }
}
