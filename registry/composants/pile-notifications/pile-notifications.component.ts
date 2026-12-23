import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

export interface NotificationPile {
  readonly id: string | number;
  readonly titre: string;
  readonly texte?: string;
  /** Moment affiché à côté du titre, par exemple « 2 min ». */
  readonly heure?: string;
  readonly ton?: 'neutre' | 'danger';
  /** Tracé SVG au trait, dans une grille de 24 × 24 ; absent : une cloche. */
  readonly trace?: string;
}

const CLOCHE = 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4';
/** Écart entre deux cartes dépliées, puis entre deux bords de cartes repliées, en pixels. */
const ECART = 10;
const DEBORD = 12;
const RETRAIT = 0.055;
const SEUIL_GLISSE = 6;
/** Part de la largeur, ou vitesse en px/ms, à partir de laquelle la carte s'en va. */
const PART_SORTIE = 0.35;
const VITESSE_SORTIE = 0.5;
const RESSORT = 'cubic-bezier(.22, 1.25, .36, 1)';

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Notifications empilées : la plus récente devant, les autres dépassent derrière. La pile se déplie au survol,
 * au focus ou d'un toucher, par-dessus la page et sans la pousser. Une carte se retire en la glissant de côté
 * ou avec son bouton. La première notification de la liste est la plus récente ; elle est annoncée aux
 * lecteurs d'écran. Mouvement coupé ou réduit : mêmes places, sans transition.
 */
@Component({
  selector: 'ngs-pile-notifications',
  templateUrl: './pile-notifications.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PileNotificationsComponent {
  /** De la plus récente à la plus ancienne, à liaison bidirectionnelle `[(notifications)]`. */
  readonly notifications = model.required<readonly NotificationPile[]>();
  /** Nom de la zone pour les lecteurs d'écran. */
  readonly libelle = input('Notifications');
  /** Nombre de cartes visibles quand la pile est repliée. */
  readonly visibles = input(3, { transform: numberAttribute });
  /** true : pile toujours dépliée. */
  readonly depliee = input(false, { transform: booleanAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Émis avec la notification retirée par le visiteur. */
  readonly retiree = output<NotificationPile>();

  protected readonly cloche = CLOCHE;
  readonly #survol = signal(false);
  readonly #focus = signal(false);
  readonly #touchee = signal(false);
  protected readonly ouverte = computed(
    () =>
      this.notifications().length > 1 &&
      (this.depliee() || this.#survol() || this.#focus() || this.#touchee()),
  );
  protected readonly annonce = computed(() => {
    const [derniere] = this.notifications();
    return derniere ? `${derniere.titre}. ${derniere.texte ?? ''}`.trim() : '';
  });

  private readonly liste = viewChild.required<ElementRef<HTMLElement>>('liste');
  private readonly zone = viewChild.required<ElementRef<HTMLElement>>('zone');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #injector = inject(Injector);

  #connues: ReadonlySet<string | number> | null = null;
  #glisse: { carte: HTMLElement; x: number; dx: number; t: number; v: number } | null = null;

  constructor() {
    const demarre = signal(false);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      demarre.set(true);
      const document = this.#hote.ownerDocument;
      const dehors = (evenement: Event): void => {
        if (!this.#hote.contains(evenement.target as Node)) this.#touchee.set(false);
      };
      document.addEventListener('pointerdown', dehors);
      destroyRef.onDestroy(() => document.removeEventListener('pointerdown', dehors));
      if (typeof ResizeObserver === 'undefined') return;
      const taille = new ResizeObserver(() => this.#ranger());
      taille.observe(this.liste().nativeElement);
      destroyRef.onDestroy(() => taille.disconnect());
    });
    effect(() => {
      this.notifications();
      this.ouverte();
      this.visibles();
      if (!demarre()) return;
      // Les hauteurs se mesurent une fois les cartes ajoutées ou retirées du document.
      untracked(() => afterNextRender(() => this.#ranger(), { injector: this.#injector }));
    });
  }

  protected survoler(evenement: PointerEvent, dedans: boolean): void {
    if (evenement.pointerType === 'mouse') this.#survol.set(dedans);
  }

  protected entrerFocus(evenement: FocusEvent): void {
    if ((evenement.target as HTMLElement).matches(':focus-visible')) this.#focus.set(true);
  }

  protected sortirFocus(evenement: FocusEvent): void {
    const vers = evenement.relatedTarget as Node | null;
    if (!vers || !this.#hote.contains(vers)) this.#focus.set(false);
  }

  protected saisir(evenement: PointerEvent): void {
    if (evenement.button !== 0 || (evenement.target as HTMLElement).closest('button')) return;
    const carte = evenement.currentTarget as HTMLElement;
    this.#glisse = { carte, x: evenement.clientX, dx: 0, t: evenement.timeStamp, v: 0 };
  }

  protected glisser(evenement: PointerEvent): void {
    const glisse = this.#glisse;
    if (!glisse) return;
    const dx = evenement.clientX - glisse.x;
    if (glisse.dx === 0) {
      if (Math.abs(dx) < SEUIL_GLISSE) return;
      glisse.carte.setPointerCapture?.(evenement.pointerId);
    }
    const duree = Math.max(1, evenement.timeStamp - glisse.t);
    glisse.v = glisse.v * 0.5 + ((dx - glisse.dx) / duree) * 0.5;
    glisse.dx = dx;
    glisse.t = evenement.timeStamp;
    const largeur = glisse.carte.offsetWidth || 1;
    glisse.carte.style.transform = `translateX(${dx}px) rotate(${((dx / largeur) * 5).toFixed(2)}deg)`;
    glisse.carte.style.opacity = Math.max(0.2, 1 - Math.abs(dx) / largeur).toFixed(3);
  }

  protected lacher(evenement: PointerEvent, notification: NotificationPile): void {
    const glisse = this.#glisse;
    this.#glisse = null;
    if (!glisse) return;
    if (glisse.dx === 0) {
      if (evenement.type === 'pointerup' && evenement.pointerType !== 'mouse') {
        this.#touchee.update((touchee) => !touchee);
      }
      return;
    }
    const { carte, dx, v } = glisse;
    const partie = Math.abs(dx) > (carte.offsetWidth || 1) * PART_SORTIE;
    const lancee = Math.abs(v) > VITESSE_SORTIE && Math.sign(v) === Math.sign(dx);
    if (evenement.type === 'pointerup' && (partie || lancee)) {
      this.#sortir(carte, notification, Math.sign(dx));
      return;
    }
    const { transform, opacity } = carte.style;
    carte.style.transform = carte.style.opacity = '';
    if (!this.#anime(carte)) return;
    carte.animate(
      { transform: [transform, 'none'], opacity: [opacity, '1'] },
      { duration: 420, easing: RESSORT },
    );
  }

  protected fermer(evenement: MouseEvent, notification: NotificationPile): void {
    const bouton = evenement.currentTarget as HTMLElement;
    const carte = bouton.closest<HTMLElement>('[data-carte]');
    // Un clic sans pointeur vient du clavier : le focus passe à la carte qui prend la place.
    const rang = evenement.detail === 0 ? this.notifications().indexOf(notification) : -1;
    if (carte) this.#sortir(carte, notification, 1, rang);
  }

  #anime(carte: HTMLElement): boolean {
    return typeof carte.animate === 'function' && mouvementPermis(carte, this.animations());
  }

  #sortir(carte: HTMLElement, notification: NotificationPile, sens: number, rang = -1): void {
    if (carte.dataset['sortie'] !== undefined) return;
    carte.dataset['sortie'] = '';
    const retirer = (): void => {
      const restantes = this.notifications().filter((n) => n.id !== notification.id);
      if (restantes.length === this.notifications().length) return;
      this.notifications.set(restantes);
      this.retiree.emit(notification);
      if (rang >= 0) {
        afterNextRender(() => this.#focaliser(rang), { injector: this.#injector });
      }
    };
    if (!this.#anime(carte)) {
      retirer();
      return;
    }
    const sortie = carte.animate(
      {
        transform: [
          carte.style.transform || 'none',
          `translateX(${sens * 115}%) rotate(${sens * 7}deg)`,
        ],
        opacity: [carte.style.opacity || '1', '0'],
      },
      { duration: 240, easing: 'cubic-bezier(.4, 0, .9, .6)', fill: 'forwards' },
    );
    sortie.onfinish = retirer;
  }

  #focaliser(rang: number): void {
    const boutons = this.liste().nativeElement.querySelectorAll('button');
    boutons[Math.min(rang, boutons.length - 1)]?.focus();
  }

  /** Place chaque carte : à la suite des autres, ou rangée derrière la première. */
  #ranger(): void {
    const places = [...this.liste().nativeElement.children] as HTMLElement[];
    const ouverte = this.ouverte();
    const visibles = Math.max(1, this.visibles());
    const premiere = places[0]?.offsetHeight ?? 0;
    let y = 0;
    places.forEach((place, i) => {
      const hauteur = place.offsetHeight;
      if (ouverte) {
        place.style.transform = `translateY(${y}px)`;
        place.style.clipPath = '';
        y += hauteur + ECART;
        return;
      }
      const rang = Math.min(i, visibles - 1);
      // Bas de carte aligné sur la première, plus un débord ; une carte plus haute est coupée en haut.
      place.style.transform = `translateY(${premiere - hauteur + rang * DEBORD}px) scale(${(1 - rang * RETRAIT).toFixed(3)})`;
      place.style.clipPath =
        hauteur > premiere ? `inset(${hauteur - premiere}px -2rem -3rem -2rem)` : '';
    });
    this.zone().nativeElement.style.height = ouverte ? `${Math.max(0, y - ECART)}px` : '';
    this.#accueillir(places);
  }

  /** Une notification arrivée après l'affichage tombe sur la pile. */
  #accueillir(places: readonly HTMLElement[]): void {
    const connues = this.#connues;
    const notifications = this.notifications();
    this.#connues = new Set(notifications.map((n) => n.id));
    if (!connues) return;
    notifications.forEach((notification, i) => {
      const carte = places[i]?.querySelector<HTMLElement>('[data-carte]');
      if (connues.has(notification.id) || !carte || !this.#anime(carte)) return;
      carte.animate(
        {
          transform: ['translateY(-70%) scale(.92)', 'none'],
          opacity: [0, 1, 1],
        },
        { duration: 560, easing: RESSORT },
      );
    });
  }
}
