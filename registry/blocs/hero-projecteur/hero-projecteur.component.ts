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

export interface ActionProjecteur {
  readonly libelle: string;
  readonly href: string;
}

let compteur = 0;

const PAS_S = 1 / 120;
const RETARD_MAX_S = 0.05;
const RAIDEUR = 70;
const AMORTI = 13;
const REPOS = 0.0006;
/** Rayon qui couvre l'image depuis n'importe quel point, en largeurs. */
const PLEIN = 1.9;
const BALAYAGE_MS = 2400;
/** Où se pose le faisceau après son balayage. */
const POSE = { x: 0.72, y: 0.42 };

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Hero plongé dans le noir, qu'un faisceau éclaire sous le pointeur ou le doigt. Le texte reste lisible dans
 * l'ombre comme dans la lumière, et un bouton éclaire toute la photo. Le balayage d'arrivée dure moins de
 * trois secondes. Mouvement coupé ou réduit : la photo est éclairée en entier.
 */
@Component({
  selector: 'ngs-hero-projecteur',
  templateUrl: './hero-projecteur.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroProjecteurComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Photo du fond, décorative. */
  readonly image = input.required<string>();
  readonly action = input<ActionProjecteur | null>(null);
  /** Rayon du faisceau, en pourcentage de la largeur. */
  readonly rayon = input(21, { transform: numberAttribute });
  /** Vrai quand toute la photo est éclairée, à liaison bidirectionnelle `[(allume)]`. */
  readonly allume = model(false);
  readonly libelleAllumer = input('Allumer la lumière');
  readonly libelleEteindre = input('Éteindre la lumière');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-hero-projecteur-' + compteur++;
  /** Vrai quand le faisceau est actif ; sinon, la photo est éclairée en entier. */
  protected readonly faisceau = signal(false);

  private readonly racine = viewChild.required<ElementRef<HTMLElement>>('racine');
  readonly #cible = { x: POSE.x, y: POSE.y };
  /** Place et rayon du faisceau, avec leur vitesse. */
  readonly #etat = [0.1, 0.3, 0].map((place) => ({ place, vitesse: 0 }));
  #balayage = -1;
  #image = 0;
  #dernier = 0;
  #reste = 0;

  constructor() {
    const demarre = signal(false);
    afterNextRender(() => demarre.set(true));
    inject(DestroyRef).onDestroy(() => this.#arreter());
    effect(() => {
      this.allume();
      this.rayon();
      const animations = this.animations();
      if (!demarre()) return;
      const permis = mouvementPermis(this.racine().nativeElement, animations);
      this.faisceau.set(permis);
      if (permis) untracked(() => this.#lancer());
      else this.#arreter();
    });
  }

  protected viser(evenement: PointerEvent): void {
    const { left, top, width, height } = this.racine().nativeElement.getBoundingClientRect();
    if (!width || !height || !this.faisceau()) return;
    this.#balayage = BALAYAGE_MS;
    this.#cible.x = (evenement.clientX - left) / width;
    this.#cible.y = (evenement.clientY - top) / height;
    this.#lancer();
  }

  #lancer(): void {
    if (this.#image) return;
    this.#dernier = 0;
    this.#image = requestAnimationFrame((t) => this.#pas(t));
  }

  #arreter(): void {
    // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
    if (this.#image) cancelAnimationFrame(this.#image);
    this.#image = 0;
  }

  #pas(t: number): void {
    this.#image = 0;
    const ecoule = this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : 1 / 60;
    this.#dernier = t;
    this.#balayer(ecoule * 1000);
    const cibles = [
      this.#cible.x,
      this.#cible.y,
      this.allume() ? PLEIN : Math.max(0, this.rayon()) / 100,
    ];
    this.#reste += ecoule;
    while (this.#reste >= PAS_S) {
      this.#reste -= PAS_S;
      this.#etat.forEach((valeur, i) => {
        const ecart = (cibles[i] ?? 0) - valeur.place;
        // Le rayon grandit plus lentement que le faisceau ne bouge.
        const force = i === 2 ? 0.35 : 1;
        valeur.vitesse += (ecart * RAIDEUR * force - valeur.vitesse * AMORTI * force) * PAS_S;
        valeur.place += valeur.vitesse * PAS_S;
      });
    }
    const calme =
      this.#balayage >= BALAYAGE_MS &&
      this.#etat.every(
        ({ place, vitesse }, i) =>
          Math.abs((cibles[i] ?? 0) - place) < REPOS && Math.abs(vitesse) < REPOS * 10,
      );
    const [x, y, r] = this.#etat.map(({ place }) => (place * 100).toFixed(2));
    const { style } = this.racine().nativeElement;
    style.setProperty('--x', `${x}%`);
    style.setProperty('--y', `${y}%`);
    style.setProperty('--r', `${Math.max(0, Number(r))}cqi`);
    if (!calme) this.#image = requestAnimationFrame((suivant) => this.#pas(suivant));
  }

  /** À l'arrivée, le faisceau traverse la photo avant de se poser. */
  #balayer(ecoule: number): void {
    if (this.#balayage >= BALAYAGE_MS) return;
    this.#balayage = Math.min(BALAYAGE_MS, Math.max(0, this.#balayage) + ecoule);
    const part = this.#balayage / BALAYAGE_MS;
    const course = part < 0.55 ? part / 0.55 : 1 - ((part - 0.55) / 0.45) * 0.26;
    this.#cible.x = 0.06 + course * 0.89;
    this.#cible.y = part < 1 ? 0.55 - Math.sin(part * Math.PI) * 0.25 : POSE.y;
  }
}
