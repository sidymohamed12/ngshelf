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

let compteur = 0;

/** Ordre des palettes sur le tambour, comme sur un vrai tableau de gare. */
const TAMBOUR = ' ABCDEFGHIJKLMNOPQRSTUVWXYZÀÂÇÉÈÊËÎÏÔÙÛ0123456789.,:%€+-/’';
const VIDE = ' ';
/** Palettes qui défilent avant la bonne : assez pour le spectacle, assez peu pour ne pas faire attendre. */
const TOURS_MIN = 4;
const TOURS_VARIATION = 6;
const PAS_VARIATION = 7;
/** Part de la durée d'une palette séparant deux colonnes, puis deux lignes : le tableau bascule en vague. */
const RETARD_COLONNE = 0.45;
const RETARD_LIGNE = 1.6;
const PART_VISIBLE = 0.3;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/** Palettes à montrer pour aller à `cible` : les dernières du tambour avant elle, puis elle. */
function palettesVers(cible: string, tours: number): string[] {
  const fin = TAMBOUR.indexOf(cible);
  if (fin < 0) return [cible];
  const debut = fin - tours + TAMBOUR.length;
  return Array.from(
    { length: tours },
    (_, i) => TAMBOUR[(debut + i + 1) % TAMBOUR.length] ?? cible,
  );
}

export interface LignePalettes {
  readonly libelle: string;
  /** Chiffre déjà mis en forme : « 12 480 », « 98,6 % ». */
  readonly valeur: string;
}

export interface PagePalettes {
  /** Nom de la page, écrit sur son bouton : « Ce mois », « Depuis 2019 ». */
  readonly nom: string;
  readonly lignes: readonly LignePalettes[];
}

interface Cellule {
  readonly haut: HTMLElement;
  readonly bas: HTMLElement;
  readonly voletHaut: HTMLElement;
  readonly voletBas: HTMLElement;
  courant: string;
  file: string[];
  prochain: number;
  animations: Animation[];
}

/**
 * Tableau à palettes : des chiffres clés affichés comme sur un tableau de départs. Chaque lettre bascule en
 * 3D, palette après palette, jusqu'à la bonne ; le tableau se remplit en vague à son entrée dans l'écran, et
 * se recompose quand on change de page. Les palettes sont décoratives : les lecteurs d'écran lisent une
 * liste de définitions équivalente. Sous 48 rem, chaque valeur passe sous son libellé.
 */
@Component({
  selector: 'ngs-tableau-palettes',
  templateUrl: './tableau-palettes.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableauPalettesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  /** Une page par période ou par thème ; une seule page n'affiche aucun bouton. */
  readonly pages = input.required<readonly PagePalettes[]>();
  /** Page montrée, à liaison bidirectionnelle : `[(page)]`. */
  readonly page = model(0);
  /** Thème du tableau : `sombre` (noir de gare) ou `clair` (couleurs du design). */
  readonly fond = input<'sombre' | 'clair'>('sombre');
  /** Couleur des valeurs ; vide : celle des libellés. */
  readonly couleurAccent = input('');
  /** Durée d'une palette, en millisecondes : plus c'est grand, plus le tableau est lent. */
  readonly vitesse = input(85, { transform: numberAttribute });
  /** false : les lettres changent sans basculer (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-tableau-palettes-' + compteur++;
  protected readonly courante = computed(() => this.pages()[this.page()] ?? this.pages()[0]);

  readonly #lignes = computed(() => this.pages().flatMap((page) => page.lignes));
  protected readonly largeurLibelle = computed(() =>
    Math.max(1, ...this.#lignes().map((ligne) => ligne.libelle.length)),
  );
  protected readonly largeurValeur = computed(() =>
    Math.max(1, ...this.#lignes().map((ligne) => ligne.valeur.length)),
  );
  readonly #hauteur = computed(() => Math.max(0, ...this.pages().map((p) => p.lignes.length)));
  /** Lettres de la première page : c'est ce que contient le HTML rendu au serveur. */
  protected readonly depart = computed(() => this.#lettres(this.pages()[0]));

  private readonly tableau = viewChild.required<ElementRef<HTMLElement>>('tableau');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #destroyRef = inject(DestroyRef);
  /** Vrai une fois le tableau entré dans l'écran : rien ne bascule sans témoin. */
  readonly #visible = signal(false);
  #cellules: Cellule[] = [];
  #image = 0;

  constructor() {
    afterNextRender(() => {
      this.#observer();
      this.#destroyRef.onDestroy(() => this.#arreter());
    });
    effect(() => {
      const page = this.courante();
      this.depart();
      if (this.#visible()) untracked(() => this.#afficher(page));
    });
  }

  protected choisir(indice: number): void {
    this.page.set(indice);
  }

  #lettres(page: PagePalettes | undefined): { libelle: string[]; valeur: string[] }[] {
    return Array.from({ length: this.#hauteur() }, (_, i) => {
      const ligne = page?.lignes[i];
      return {
        libelle: [...(ligne?.libelle ?? '').toUpperCase().padEnd(this.largeurLibelle(), VIDE)],
        valeur: [...(ligne?.valeur ?? '').toUpperCase().padStart(this.largeurValeur(), VIDE)],
      };
    });
  }

  #observer(): void {
    const hote = this.#hote.nativeElement;
    if (typeof IntersectionObserver === 'undefined' || !mouvementPermis(hote, this.animations())) {
      this.#visible.set(true);
      return;
    }
    // Tableau éteint tant qu'il n'est pas vu : il s'allume sous les yeux du visiteur.
    this.#cellules = this.#lireCellules();
    for (const cellule of this.#cellules) this.#fixer(cellule, VIDE);
    const observateur = new IntersectionObserver(
      (entrees) => {
        if (!entrees.some((entree) => entree.isIntersecting)) return;
        observateur.disconnect();
        this.#visible.set(true);
      },
      { threshold: PART_VISIBLE },
    );
    observateur.observe(this.tableau().nativeElement);
    this.#destroyRef.onDestroy(() => observateur.disconnect());
  }

  /** Relit les cellules du gabarit en gardant la lettre que chacune montre. */
  #lireCellules(): Cellule[] {
    const elements = this.tableau().nativeElement.querySelectorAll<HTMLElement>('[data-cellule]');
    return [...elements].map((element, i) => {
      const connue = this.#cellules[i];
      const [haut, bas, voletHaut, voletBas] = [...element.children] as HTMLElement[];
      if (connue && connue.haut === haut) return connue;
      return {
        haut: haut as HTMLElement,
        bas: bas as HTMLElement,
        voletHaut: voletHaut as HTMLElement,
        voletBas: voletBas as HTMLElement,
        courant: haut?.textContent || VIDE,
        file: [],
        prochain: 0,
        animations: [],
      };
    });
  }

  #afficher(page: PagePalettes | undefined): void {
    const fenetre = this.#hote.nativeElement.ownerDocument.defaultView;
    if (!fenetre) return;
    this.#cellules = this.#lireCellules();
    const lignes = this.#lettres(page);
    const cibles = lignes.flatMap((ligne) => [...ligne.libelle, ...ligne.valeur]);
    const colonnes = this.largeurLibelle() + this.largeurValeur();
    const permis = mouvementPermis(this.#hote.nativeElement, this.animations());
    const maintenant = fenetre.performance.now();
    this.#cellules.forEach((cellule, i) => {
      const cible = cibles[i] ?? VIDE;
      if (!permis || cible === cellule.courant) {
        this.#fixer(cellule, cible);
        return;
      }
      const vague = (i % colonnes) * RETARD_COLONNE + Math.floor(i / colonnes) * RETARD_LIGNE;
      const tours = cible === VIDE ? 1 : TOURS_MIN + ((i * PAS_VARIATION) % TOURS_VARIATION);
      cellule.file = palettesVers(cible, tours);
      cellule.prochain = maintenant + vague * this.vitesse();
    });
    if (permis) this.#lancer(fenetre);
  }

  #lancer(fenetre: Window): void {
    if (this.#image) return;
    const pas = (t: number): void => {
      let reste = false;
      for (const cellule of this.#cellules) {
        if (cellule.prochain === 0) continue;
        reste = true;
        if (t < cellule.prochain) continue;
        const suivante = cellule.file.shift();
        if (suivante === undefined) {
          this.#fixer(cellule, cellule.courant);
          continue;
        }
        this.#basculer(cellule, suivante);
        cellule.prochain = t + this.vitesse();
      }
      this.#image = reste ? fenetre.requestAnimationFrame(pas) : 0;
    };
    this.#image = fenetre.requestAnimationFrame(pas);
  }

  /** Le volet du haut tombe avec l'ancienne lettre, celui du bas se rabat avec la nouvelle. */
  #basculer(cellule: Cellule, lettre: string): void {
    for (const animation of cellule.animations) animation.cancel();
    cellule.haut.textContent = lettre;
    cellule.voletBas.textContent = lettre;
    cellule.bas.textContent = cellule.courant;
    cellule.voletHaut.textContent = cellule.courant;
    cellule.courant = lettre;
    if (typeof cellule.voletHaut.animate !== 'function') return;
    const duration = this.vitesse() / 2;
    cellule.animations = [
      cellule.voletHaut.animate(
        [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }],
        { duration, easing: 'ease-in', fill: 'forwards' },
      ),
      cellule.voletBas.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0deg)' }], {
        duration,
        delay: duration,
        easing: 'ease-out',
        fill: 'both',
      }),
    ];
  }

  /** Pose une lettre sans mouvement : les quatre moitiés la montrent. */
  #fixer(cellule: Cellule, lettre: string): void {
    for (const animation of cellule.animations) animation.cancel();
    cellule.animations = [];
    cellule.file = [];
    cellule.prochain = 0;
    cellule.courant = lettre;
    for (const moitie of [cellule.haut, cellule.bas, cellule.voletHaut, cellule.voletBas]) {
      moitie.textContent = lettre;
    }
  }

  #arreter(): void {
    if (this.#image)
      this.#hote.nativeElement.ownerDocument.defaultView?.cancelAnimationFrame(this.#image);
    this.#image = 0;
    for (const cellule of this.#cellules) {
      for (const animation of cellule.animations) animation.cancel();
    }
  }
}
