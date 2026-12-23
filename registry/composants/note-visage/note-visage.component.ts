import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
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

let compteur = 0;

const PAS_S = 1 / 240;
const RETARD_MAX_S = 0.05;
const RAIDEUR = 210;
/** Humeur sans note : ni triste ni content. */
const NEUTRE = 0.5;
/** Le ressort dépasse un peu ; au-delà, les traits se croiseraient. */
const MARGE = 0.14;
const REGARD_PX = 4;
const SUIVI = 10;
const REPOS = 0.002;

interface Etat {
  readonly humeur: number;
  readonly vitesse: number;
  readonly x: number;
  readonly y: number;
}

function borner(valeur: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valeur));
}

/** Traits du visage pour une humeur de 0 (très déçu) à 1 (ravi). */
function dessiner(humeur: number): Record<'bouche' | 'gauche' | 'droit' | 'sourcils', string> {
  const n = (valeur: number): string => valeur.toFixed(2);
  const courbure = (humeur - NEUTRE) * 2;
  const ouverture = Math.max(0, (humeur - 0.6) / 0.4) * 16;
  const demi = 14 + 6 * humeur;
  const coin = 69 - 5 * courbure;
  const levre = coin + 14 * courbure - ouverture * 0.7;
  const haut = 4 + borner(humeur * 2, 0, 1) * 3.5;
  const bas = 7 - Math.max(0, (humeur - 0.7) / 0.3) * 11;
  const peine = Math.max(0, 1 - humeur * 2);
  const base = 30 - 3 * humeur;
  const oeil = (x: number): string =>
    `M${x - 5} 44C${x - 5} ${n(44 - haut)} ${x + 5} ${n(44 - haut)} ${x + 5} 44C${x + 5} ${n(44 + bas)} ${x - 5} ${n(44 + bas)} ${x - 5} 44Z`;
  return {
    bouche: `M${n(50 - demi)} ${n(coin)}Q50 ${n(levre)} ${n(50 + demi)} ${n(coin)}Q50 ${n(levre + ouverture)} ${n(50 - demi)} ${n(coin)}Z`,
    gauche: oeil(35),
    droit: oeil(65),
    sourcils: `M28 ${n(base + 3 * peine)}L41 ${n(base - 4 * peine)}M59 ${n(base - 4 * peine)}L72 ${n(base + 3 * peine)}`,
  };
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Note de satisfaction portée par un visage : il change d'expression d'une note à l'autre, avec du ressort, et suit
 * le pointeur du regard. Survoler une note montre l'expression avant de choisir. De vrais boutons radio portent
 * la valeur : flèches du clavier, formulaires et lecteurs d'écran marchent d'origine.
 */
@Component({
  selector: 'ngs-note-visage',
  templateUrl: './note-visage.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NoteVisageComponent {
  readonly label = input.required<string>();
  /** Un mot par note, de la plus basse à la plus haute ; leur nombre fixe celui des notes. */
  readonly libelles = input<readonly string[]>(['Très déçu', 'Déçu', 'Correct', 'Content', 'Ravi']);
  /** Texte tant que rien n'est choisi. */
  readonly invite = input('Choisissez une note');
  /** Note choisie, de 1 au nombre de libellés, ou null. Liaison `[(note)]`. */
  readonly note = model<number | null>(null);
  /** Rebond de l'expression, de 0 (aucun) à 100. */
  readonly elasticite = input(60, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-note-visage-' + compteur++;
  protected readonly survol = signal<number | null>(null);
  protected readonly montree = computed(() => this.survol() ?? this.note());
  protected readonly mot = computed(() => {
    const montree = this.montree();
    return (montree !== null && this.libelles()[montree - 1]) || this.invite();
  });
  readonly #cible = computed(() => {
    const montree = this.montree();
    return montree === null ? NEUTRE : (montree - 1) / Math.max(1, this.libelles().length - 1);
  });
  readonly #etat = signal<Etat>({ humeur: NEUTRE, vitesse: 0, x: 0, y: 0 });
  protected readonly traits = computed(() => dessiner(this.#etat().humeur));
  protected readonly regard = computed(() => {
    const { x, y } = this.#etat();
    return `translate(${x.toFixed(2)} ${y.toFixed(2)})`;
  });
  /** Le visage s'étire et penche avec l'élan du changement. */
  protected readonly elan = computed(() => {
    const { vitesse, x } = this.#etat();
    const etire = borner(vitesse * 0.022, -0.09, 0.09);
    return `rotate(${(x * 1.2).toFixed(2)}deg) scale(${(1 - etire).toFixed(4)}, ${(1 + etire).toFixed(4)})`;
  });

  private readonly visage = viewChild.required<ElementRef<HTMLElement>>('visage');
  private readonly texte = viewChild.required<ElementRef<HTMLElement>>('texte');
  #pret = false;
  #motAffiche = '';
  #vise = { x: 0, y: 0 };
  #image = 0;
  #dernier = 0;
  #reste = 0;

  constructor() {
    effect(() => {
      const cible = this.#cible();
      const animations = this.animations();
      untracked(() => {
        if (this.#pret && mouvementPermis(this.visage().nativeElement, animations)) {
          this.#reveiller();
        } else {
          this.#etat.set({ humeur: cible, vitesse: 0, x: 0, y: 0 });
        }
      });
    });
    afterNextRender(() => (this.#pret = true));
    afterRenderEffect(() => {
      const mot = this.mot();
      untracked(() => this.#changerMot(mot));
    });
    inject(DestroyRef).onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) this.#fenetre()?.cancelAnimationFrame(this.#image);
    });
  }

  protected regarder(evenement: PointerEvent): void {
    const visage = this.visage().nativeElement;
    if (evenement.pointerType === 'touch' || !mouvementPermis(visage, this.animations())) return;
    const cadre = visage.getBoundingClientRect();
    const dx = evenement.clientX - (cadre.left + cadre.width / 2);
    const dy = evenement.clientY - (cadre.top + cadre.height / 2);
    const portee = Math.max(1, cadre.width);
    this.#vise = {
      x: REGARD_PX * Math.tanh(dx / portee),
      y: REGARD_PX * Math.tanh(dy / portee),
    };
    this.#reveiller();
  }

  protected quitter(): void {
    this.survol.set(null);
    this.#vise = { x: 0, y: 0 };
    this.#reveiller();
  }

  #fenetre(): Window | null {
    return this.visage().nativeElement.ownerDocument.defaultView;
  }

  #changerMot(mot: string): void {
    const avant = this.#motAffiche;
    this.#motAffiche = mot;
    const texte = this.texte().nativeElement;
    if (!avant || avant === mot || typeof texte.animate !== 'function') return;
    if (!mouvementPermis(texte, this.animations())) return;
    texte.animate(
      [
        { opacity: 0, transform: 'translateY(45%)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)' },
    );
  }

  #reveiller(): void {
    const fenetre = this.#fenetre();
    if (this.#image || !fenetre) return;
    this.#dernier = 0;
    this.#image = fenetre.requestAnimationFrame((t) => this.#pas(t));
  }

  #pas(t: number): void {
    this.#image = 0;
    const ecoule = this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : PAS_S;
    this.#dernier = t;
    this.#reste += ecoule;
    const cible = this.#cible();
    const amorti = 2 * Math.sqrt(RAIDEUR) * (1 - borner(this.elasticite(), 0, 100) * 0.0085);
    let { humeur, vitesse, x, y } = this.#etat();
    while (this.#reste >= PAS_S) {
      this.#reste -= PAS_S;
      vitesse += ((cible - humeur) * RAIDEUR - vitesse * amorti) * PAS_S;
      humeur = borner(humeur + vitesse * PAS_S, -MARGE, 1 + MARGE);
    }
    const suivi = 1 - Math.exp(-SUIVI * ecoule);
    x += (this.#vise.x - x) * suivi;
    y += (this.#vise.y - y) * suivi;
    const calme =
      Math.abs(cible - humeur) < REPOS &&
      Math.abs(vitesse) < REPOS * 10 &&
      Math.abs(this.#vise.x - x) + Math.abs(this.#vise.y - y) < REPOS * 10;
    if (calme) {
      this.#etat.set({ humeur: cible, vitesse: 0, ...this.#vise });
      return;
    }
    this.#etat.set({ humeur, vitesse, x, y });
    this.#image = this.#fenetre()?.requestAnimationFrame((suivant) => this.#pas(suivant)) ?? 0;
  }
}
