import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';

export interface LienErreur {
  readonly libelle: string;
  readonly href: string;
}

const COLONNES = 48;
const RAPPEL = 0.012;
const PARTAGE = 0.22;
const AMORTI = 0.975;
const GRAVITE = 0.9;
const CALME = 0.06;
const PAS_MAX = 3;
const IMAGE_MS = 1000 / 60;

interface Flotteur {
  y: number;
  vitesse: number;
  /** Une fois à l'eau, il flotte : il n'éclabousse qu'à sa chute. */
  mouille: boolean;
  readonly depart: number;
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Page d'erreur entière. Les chiffres qui flottent sont décoratifs ; le titre dit l'erreur. Mouvement coupé ou
 * réduit : l'eau est plate et les chiffres y sont posés.
 */
@Component({
  selector: 'ngs-erreur-maree',
  templateUrl: './erreur-maree.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErreurMareeComponent {
  readonly code = input('404');
  readonly marque = input('');
  readonly accueil = input('/');
  readonly titre = input.required<string>();
  readonly texte = input('');
  readonly liens = input<readonly LienErreur[]>([]);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly chiffres = computed(() => [...this.code()]);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #fenetre = inject(DOCUMENT).defaultView;
  private readonly bassin = viewChild.required<ElementRef<HTMLElement>>('bassin');
  private readonly eau = viewChild.required<ElementRef<SVGPathElement>>('eau');
  private readonly bouees = viewChildren<ElementRef<HTMLElement>>('bouee');
  readonly #hauteurs = new Float32Array(COLONNES);
  readonly #vitesses = new Float32Array(COLONNES);
  #flotteurs: Flotteur[] = [];
  #image = 0;
  #avant = 0;
  #temps = 0;
  #permis = false;
  #pointeur: { x: number; y: number } | undefined;

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect(() => {
      const animations = this.animations();
      const bouees = this.bouees();
      if (!pret()) return;
      this.#permis = mouvementPermis(this.#hote, animations);
      this.#hauteurs.fill(0);
      this.#vitesses.fill(0);
      this.#temps = 0;
      this.#flotteurs = bouees.map((_, rang) => ({
        y: this.#permis ? -620 : 0,
        vitesse: 0,
        mouille: !this.#permis,
        depart: 12 + rang * 13,
      }));
      this.#dessiner();
      if (this.#permis) this.#suivre();
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.#image) this.#fenetre?.cancelAnimationFrame(this.#image);
    });
  }

  /** Le pointeur pousse l'eau d'autant plus fort qu'il va vite et qu'il est près de la surface. */
  protected remuer(evenement: PointerEvent): void {
    if (!this.#permis) return;
    const { left, top, width, height } = this.bassin().nativeElement.getBoundingClientRect();
    const [x, y] = [evenement.clientX - left, evenement.clientY - top];
    const avant = this.#pointeur ?? { x, y };
    this.#pointeur = { x, y };
    const proche = Math.max(0, 1 - Math.abs(y - height / 2) / (height * 0.6));
    const force = Math.min(Math.hypot(x - avant.x, y - avant.y), 60) * 0.16 * proche;
    if (force > 0.2) this.#pousser(x / width, force * (y >= avant.y ? 1 : -1));
  }

  protected quitter(): void {
    this.#pointeur = undefined;
  }

  #pousser(part: number, force: number): void {
    const centre = Math.round(part * (COLONNES - 1));
    for (let i = -3; i <= 3; i++) {
      const rang = centre + i;
      if (rang >= 0 && rang < COLONNES)
        this.#vitesses[rang] = (this.#vitesses[rang] ?? 0) + force * (1 - Math.abs(i) / 4);
    }
    this.#suivre();
  }

  #suivre(): void {
    this.#image ||= this.#fenetre?.requestAnimationFrame((t) => this.#avancer(t)) ?? 0;
  }

  #avancer(temps: number): void {
    this.#image = 0;
    const ecoule = this.#avant ? temps - this.#avant : IMAGE_MS;
    const pas = Math.min(Math.max(Math.round(ecoule / IMAGE_MS), 1), PAS_MAX);
    this.#avant = temps;
    let energie = 0;
    for (let i = 0; i < pas; i++) energie = this.#simuler();
    this.#dessiner();
    if (energie > CALME) this.#suivre();
    else this.#avant = 0;
  }

  /** Un pas de la surface et des chiffres ; renvoie l'agitation restante. */
  #simuler(): number {
    const [h, v] = [this.#hauteurs, this.#vitesses];
    let energie = 0;
    this.#temps++;
    for (let i = 0; i < COLONNES; i++) {
      const ici = h[i] ?? 0;
      const voisines = (h[i - 1] ?? ici) + (h[i + 1] ?? ici) - 2 * ici;
      v[i] = ((v[i] ?? 0) + voisines * PARTAGE - ici * RAPPEL) * AMORTI;
    }
    for (let i = 0; i < COLONNES; i++) {
      h[i] = (h[i] ?? 0) + (v[i] ?? 0);
      energie = Math.max(energie, Math.abs(h[i] ?? 0) * 0.2, Math.abs(v[i] ?? 0));
    }
    this.#flotteurs.forEach((flotteur, rang) => {
      if (this.#temps < flotteur.depart) return void (energie = 1);
      const niveau = this.#niveau(this.#part(rang));
      const avant = flotteur.vitesse;
      flotteur.vitesse = flotteur.mouille
        ? (avant + (niveau - flotteur.y) * 0.035) * 0.9
        : avant + GRAVITE;
      flotteur.y += flotteur.vitesse;
      if (!flotteur.mouille && flotteur.y >= niveau) {
        flotteur.mouille = true;
        this.#eclabousser(this.#part(rang), flotteur.vitesse);
      }
      energie = Math.max(energie, Math.abs(flotteur.vitesse));
    });
    return energie;
  }

  #eclabousser(part: number, vitesse: number): void {
    this.#pousser(part, Math.min(vitesse, 30) * 0.5);
  }

  /** Place d'un chiffre dans la largeur, de 0 à 1. */
  #part(rang: number): number {
    return (rang + 1) / (this.#flotteurs.length + 1);
  }

  #niveau(part: number): number {
    return this.#hauteurs[Math.round(part * (COLONNES - 1))] ?? 0;
  }

  #dessiner(): void {
    const points = Array.from(
      this.#hauteurs,
      (y, i) => `${((i * 1000) / (COLONNES - 1)).toFixed(1)} ${y.toFixed(1)}`,
    );
    this.eau().nativeElement.setAttribute('d', `M${points.join('L')}V1000H0Z`);
    this.bouees().forEach(({ nativeElement }, rang) => {
      const part = this.#part(rang);
      const pente = this.#niveau(part + 0.05) - this.#niveau(part - 0.05);
      const y = this.#flotteurs[rang]?.y ?? 0;
      nativeElement.style.transform = `translate(-50%, ${y.toFixed(1)}px) rotate(${(pente * 0.5).toFixed(2)}deg)`;
    });
  }
}
