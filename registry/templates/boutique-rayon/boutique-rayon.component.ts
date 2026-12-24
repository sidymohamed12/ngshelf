import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';

export interface ProduitRayon {
  readonly id: string;
  readonly nom: string;
  readonly detail: string;
  readonly prix: number;
  readonly rayon: string;
  readonly image: string;
}

const TOUT = 'Tout';
const SORTIE_MS = 220;
const VOL_MS = 720;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Page de boutique : filtres, produits et panier. Le paiement est à vous. Mouvement coupé ou réduit : les
 * produits changent de place d'un coup et rien ne vole.
 */
@Component({
  selector: 'ngs-boutique-rayon',
  templateUrl: './boutique-rayon.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoutiqueRayonComponent {
  readonly marque = input.required<string>();
  readonly titre = input.required<string>();
  readonly produits = input.required<readonly ProduitRayon[]>();
  readonly devise = input('EUR');
  /** Quantité par `id` de produit, à liaison bidirectionnelle `[(panier)]`. */
  readonly panier = model<Readonly<Record<string, number>>>({});
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  readonly commander = output<Readonly<Record<string, number>>>();

  protected readonly rayon = signal(TOUT);
  /** Rayon des produits montrés : il suit le filtre une fois la sortie jouée. */
  protected readonly montre = signal(TOUT);
  protected readonly rayons = computed(() => [
    TOUT,
    ...new Set(this.produits().map(({ rayon }) => rayon)),
  ]);
  protected readonly visibles = computed(() =>
    this.produits().filter(({ rayon }) => this.montre() === TOUT || rayon === this.montre()),
  );
  protected readonly nombre = computed(() =>
    Object.values(this.panier()).reduce((somme, n) => somme + n, 0),
  );
  protected readonly total = computed(() =>
    this.produits().reduce((somme, { id, prix }) => somme + prix * (this.panier()[id] ?? 0), 0),
  );
  readonly #format = computed(
    () => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: this.devise() }),
  );
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #injecteur = inject(Injector);
  private readonly sac = viewChild.required<ElementRef<HTMLElement>>('sac');
  #minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#minuterie));
  }

  protected prix(montant: number): string {
    return this.#format().format(montant);
  }

  protected part({ rayon }: ProduitRayon): boolean {
    return this.rayon() !== TOUT && rayon !== this.rayon();
  }

  protected filtrer(rayon: string): void {
    if (rayon === this.rayon()) return;
    this.rayon.set(rayon);
    clearTimeout(this.#minuterie);
    if (!this.#permis()) return this.montre.set(rayon);
    const sort = this.visibles().some((produit) => this.part(produit));
    this.#minuterie = setTimeout(() => this.#ranger(rayon), sort ? SORTIE_MS : 0);
  }

  protected ajouter({ id }: ProduitRayon, evenement: Event): void {
    this.panier.update((panier) => ({ ...panier, [id]: (panier[id] ?? 0) + 1 }));
    const image = (evenement.currentTarget as HTMLElement).closest('li')?.querySelector('img');
    if (image && this.#permis()) this.#voler(image);
  }

  protected retirer({ id }: ProduitRayon): void {
    this.panier.update(({ [id]: quantite = 0, ...reste }) =>
      quantite > 1 ? { ...reste, [id]: quantite - 1 } : reste,
    );
  }

  #permis(): boolean {
    return mouvementPermis(this.#hote, this.animations());
  }

  /** Mesure, change la liste, puis fait glisser chaque produit de son ancienne place à la nouvelle. */
  #ranger(rayon: string): void {
    const places = (): Map<string, { element: HTMLElement; place: DOMRect }> =>
      new Map(
        [...this.#hote.querySelectorAll<HTMLElement>('[data-produit]')].map((element) => [
          element.dataset['produit'] ?? '',
          { element, place: element.getBoundingClientRect() },
        ]),
      );
    const avant = places();
    this.montre.set(rayon);
    const glisser = (): void => {
      let rang = 0;
      for (const [id, { element, place }] of places()) {
        const ancienne = avant.get(id)?.place;
        const depart = ancienne
          ? { translate: `${ancienne.left - place.left}px ${ancienne.top - place.top}px` }
          : { opacity: 0, scale: '0.7', translate: '0 3rem' };
        element.animate?.([depart, { opacity: 1, scale: '1', translate: '0 0' }], {
          duration: 620,
          delay: ancienne ? 0 : 60 * rang++,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        });
      }
    };
    afterNextRender(glisser, { injector: this.#injecteur });
  }

  /** Une copie de la photo s'envole vers le panier, en cloche. */
  #voler(image: HTMLImageElement): void {
    const depart = image.getBoundingClientRect();
    const arrivee = this.sac().nativeElement.getBoundingClientRect();
    const copie = image.cloneNode() as HTMLImageElement;
    if (!copie.animate) return;
    copie.alt = '';
    Object.assign(copie.style, {
      position: 'fixed',
      inset: 'auto',
      left: `${depart.left}px`,
      top: `${depart.top}px`,
      width: `${depart.width}px`,
      height: `${depart.height}px`,
      zIndex: '1000',
      pointerEvents: 'none',
      transition: 'none',
    });
    image.after(copie);
    const x = arrivee.left + arrivee.width / 2 - depart.left - depart.width / 2;
    const y = arrivee.top + arrivee.height / 2 - depart.top - depart.height / 2;
    const vol = copie.animate(
      [
        { transform: 'none', borderRadius: '10px' },
        {
          transform: `translate(${x * 0.45}px, ${Math.min(y, 0) * 0.75 - 60}px) scale(0.5) rotate(-10deg)`,
          offset: 0.5,
        },
        { transform: `translate(${x}px, ${y}px) scale(0.06) rotate(8deg)`, borderRadius: '50%' },
      ],
      { duration: VOL_MS, easing: 'cubic-bezier(0.5, 0, 0.4, 1)', fill: 'forwards' },
    );
    const finir = (): void => {
      copie.remove();
      this.sac().nativeElement.animate?.(
        [{ scale: '1' }, { scale: '1.28' }, { scale: '0.94' }, { scale: '1' }],
        { duration: 420, easing: 'ease-out' },
      );
    };
    vol.finished.then(finir, finir);
  }
}
