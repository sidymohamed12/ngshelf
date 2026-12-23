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
  numberAttribute,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';

let compteur = 0;

const PAS_S = 1 / 120;
/** Au-delà, le temps perdu (onglet en arrière-plan) n'est pas rattrapé. */
const RETARD_MAX_S = 0.05;
const RESOLUTIONS = 4;
const FROTTEMENT_AIR = 0.999;
const FROTTEMENT_SOL = 0.985;
const GRAVITE = 2600;
const RAYON_MIN = 30;
const RAYON_MAX = 130;
/** Trois calibres : le tas paraît naturel et les petites pastilles remplissent les creux. */
const CALIBRES = [1, 0.78, 1.22, 0.9, 1.08] as const;
/** Vitesse (px par pas) sous laquelle une pastille est au repos. */
const SEUIL_REPOS = 0.06;
const PAS_REPOS = 40;
/** Part de l'angle rendue à chaque pas : lestées comme des culbutos, les pastilles se redressent. */
const REDRESSEMENT = 0.012;
/** Inclinaison tolérée au repos, en radians. */
const ANGLE_REPOS = 0.2;
const ELAN_MAX = 26;
const SECOUSSE = 13;
/** Suite d'angle d'or : une dispersion régulière et toujours la même, sans hasard. */
const DISPERSION = 0.618034;

export interface LogoGravite {
  readonly nom: string;
  /** Adresse du logo ; absent : le nom est écrit dans la pastille. */
  readonly src?: string;
}

interface Pastille {
  readonly element: HTMLElement;
  r: number;
  x: number;
  y: number;
  /** Position au pas précédent : la vitesse est l'écart entre les deux. */
  px: number;
  py: number;
  angle: number;
}

interface Prise {
  readonly pastille: Pastille;
  readonly pointeur: number;
  readonly dx: number;
  readonly dy: number;
  x: number;
  y: number;
}

function borner(valeur: number, min: number, max: number): number {
  return Math.min(Math.max(valeur, min), max);
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Logos soumis à la gravité : les pastilles tombent dans la section, rebondissent, roulent et s'entassent. On
 * les attrape, on les lance, un bouton secoue le tas. Petit moteur physique intégré (positions de Verlet,
 * contacts entre cercles) : lestées, elles se redressent et restent lisibles. Il s'arrête dès que tout est au repos ou
 * hors de l'écran. Sans script, mouvement coupé
 * ou réduit : les mêmes pastilles, rangées en lignes.
 */
@Component({
  selector: 'ngs-logos-gravite',
  templateUrl: './logos-gravite.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogosGraviteComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Huit à vingt logos. */
  readonly logos = input.required<readonly LogoGravite[]>();
  /** Bouton qui secoue le tas ; vide pour le masquer. */
  readonly libelleSecouer = input('Secouer');
  /** Force de la gravité, en pourcentage. */
  readonly gravite = input(100, { transform: numberAttribute });
  /** Rebond des pastilles, de 0 à 100. */
  readonly rebond = input(45, { transform: numberAttribute });
  /** Part de la section occupée par les pastilles, en pourcentage. */
  readonly remplissage = input(34, { transform: numberAttribute });
  /** false : pastilles rangées en lignes, immobiles (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-logos-gravite-' + compteur++;
  /** Vrai quand le moteur place les pastilles ; faux : elles sont rangées en lignes par le CSS. */
  protected readonly actif = signal(false);
  protected readonly pastilles = computed(() =>
    this.logos().map((logo) => ({ ...logo, longueur: Math.max(4, logo.nom.length) })),
  );

  private readonly arene = viewChild.required<ElementRef<HTMLElement>>('arene');
  private readonly elements = viewChildren<ElementRef<HTMLElement>>('pastille');
  readonly #demarre = signal(false);

  #corps: Pastille[] = [];
  #prise: Prise | null = null;
  #largeur = 0;
  #hauteur = 0;
  #image = 0;
  #dernier = 0;
  #reste = 0;
  #calme = 0;
  #visible = false;
  #nettoyer: (() => void) | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.#demarre.set(true);
      destroyRef.onDestroy(() => this.#nettoyer?.());
    });
    effect(() => {
      this.animations();
      this.remplissage();
      this.elements();
      if (this.#demarre()) untracked(() => this.#installer());
    });
    effect(() => {
      this.gravite();
      this.rebond();
      untracked(() => this.#reveiller());
    });
  }

  /** Secoue le tas : appelé par le bouton, ou par votre code. */
  secouer(): void {
    this.#corps.forEach((c, i) => {
      const cote = ((i * DISPERSION) % 1) - 0.5;
      c.px = c.x - cote * SECOUSSE * 1.4;
      c.py = c.y + SECOUSSE * (0.75 + ((i * DISPERSION * 3) % 1) * 0.5);
    });
    this.#reveiller();
  }

  protected attraper(evenement: PointerEvent, rang: number): void {
    const pastille = this.#corps[rang];
    if (!pastille || evenement.button !== 0) return;
    const { x, y } = this.#position(evenement);
    pastille.element.setPointerCapture?.(evenement.pointerId);
    this.#prise = {
      pastille,
      pointeur: evenement.pointerId,
      dx: pastille.x - x,
      dy: pastille.y - y,
      x: pastille.x,
      y: pastille.y,
    };
    this.#reveiller();
  }

  protected deplacer(evenement: PointerEvent): void {
    const prise = this.#prise;
    if (prise?.pointeur !== evenement.pointerId) return;
    const { x, y } = this.#position(evenement);
    prise.x = x + prise.dx;
    prise.y = y + prise.dy;
    this.#reveiller();
  }

  protected lacher(evenement: PointerEvent): void {
    if (this.#prise?.pointeur === evenement.pointerId) this.#prise = null;
    this.#reveiller();
  }

  #position(evenement: PointerEvent): { x: number; y: number } {
    const rect = this.arene().nativeElement.getBoundingClientRect();
    return { x: evenement.clientX - rect.left, y: evenement.clientY - rect.top };
  }

  #installer(): void {
    this.#nettoyer?.();
    const arene = this.arene().nativeElement;
    const permis = mouvementPermis(arene, this.animations());
    const possible = typeof ResizeObserver !== 'undefined';
    this.actif.set(permis && possible);
    if (!permis || !possible) return;
    this.#corps = this.elements().map(({ nativeElement }) => ({
      element: nativeElement,
      r: 0,
      x: 0,
      y: 0,
      px: 0,
      py: 0,
      angle: 0,
    }));
    this.#largeur = 0;
    const taille = new ResizeObserver(() => this.#mesurer());
    taille.observe(arene);
    let vue: IntersectionObserver | null = null;
    this.#visible = typeof IntersectionObserver === 'undefined';
    if (!this.#visible) {
      vue = new IntersectionObserver(
        (entrees) => {
          this.#visible = entrees.at(-1)?.isIntersecting ?? false;
          this.#reveiller();
        },
        { threshold: 0.15 },
      );
      vue.observe(arene);
    }
    this.#nettoyer = () => {
      taille.disconnect();
      vue?.disconnect();
      if (this.#image) arene.ownerDocument.defaultView?.cancelAnimationFrame(this.#image);
      this.#image = 0;
      this.#prise = null;
      for (const { element } of this.#corps) element.removeAttribute('style');
      this.#corps = [];
      this.#nettoyer = null;
    };
  }

  /** Fixe le rayon des pastilles d'après la surface ; au premier passage, les aligne au-dessus de la section. */
  #mesurer(): void {
    const { clientWidth, clientHeight } = this.arene().nativeElement;
    if (!clientWidth || !clientHeight) return;
    const premier = this.#largeur === 0;
    const facteur = premier ? 1 : clientWidth / this.#largeur;
    const decalage = premier ? 0 : clientHeight - this.#hauteur;
    this.#largeur = clientWidth;
    this.#hauteur = clientHeight;
    const calibre = (i: number): number => CALIBRES[i % CALIBRES.length] ?? 1;
    const somme = this.#corps.reduce((total, _, i) => total + calibre(i) ** 2, 0);
    const surface = (clientWidth * clientHeight * this.remplissage()) / 100;
    const base = Math.sqrt(surface / (Math.PI * Math.max(1, somme)));
    this.#corps.forEach((c, i) => {
      c.r = borner(base * calibre(i), RAYON_MIN, Math.min(RAYON_MAX, clientWidth / 4));
      c.element.style.setProperty('--r', `${c.r.toFixed(1)}px`);
      if (premier) {
        c.x = c.px = c.r + ((0.5 + i * DISPERSION) % 1) * Math.max(0, clientWidth - 2 * c.r);
        c.y = c.py = -c.r - i * c.r * 0.9;
        c.angle = (((i * DISPERSION) % 1) - 0.5) * 2.4;
      } else {
        c.x = c.px = c.x * facteur;
        c.y = c.py = c.y + decalage;
      }
    });
    this.#dessiner();
    this.#reveiller();
  }

  #reveiller(): void {
    this.#calme = 0;
    const fenetre = this.#demarre() ? this.arene().nativeElement.ownerDocument.defaultView : null;
    if (this.#image || !this.#visible || !fenetre || !this.#corps.length || !this.#largeur) return;
    this.#dernier = 0;
    this.#image = fenetre.requestAnimationFrame((t) => this.#pas(t));
  }

  #pas(t: number): void {
    this.#image = 0;
    const ecoule = this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : PAS_S;
    this.#dernier = t;
    this.#reste += ecoule;
    while (this.#reste >= PAS_S) {
      this.#reste -= PAS_S;
      this.#avancer();
    }
    this.#dessiner();
    const fenetre = this.arene().nativeElement.ownerDocument.defaultView;
    if (!this.#visible || !fenetre || this.#calme > PAS_REPOS) return;
    this.#image = fenetre.requestAnimationFrame((suivant) => this.#pas(suivant));
  }

  /** Un pas de temps fixe : le mouvement est le même à 60 et à 120 images par seconde. */
  #avancer(): void {
    const chute = GRAVITE * (this.gravite() / 100) * PAS_S * PAS_S;
    const departs = this.#corps.map(({ x, y }) => ({ x, y }));
    for (const c of this.#corps) {
      const vx = borner(c.x - c.px, -ELAN_MAX, ELAN_MAX) * FROTTEMENT_AIR;
      const vy = borner(c.y - c.py, -ELAN_MAX, ELAN_MAX) * FROTTEMENT_AIR;
      c.px = c.x;
      c.py = c.y;
      c.x += vx;
      c.y += vy + chute;
    }
    this.#tirer();
    for (let i = 0; i < RESOLUTIONS; i++) {
      this.#separer();
      for (const c of this.#corps) this.#contenir(c);
    }
    let agite = this.#prise !== null;
    this.#corps.forEach((c, i) => {
      const depart = departs[i] ?? c;
      const dx = c.x - depart.x;
      c.angle += dx / Math.max(1, c.r) - Math.sin(c.angle) * REDRESSEMENT;
      const bouge = Math.hypot(dx, c.y - depart.y) > SEUIL_REPOS;
      if (bouge || Math.abs(Math.sin(c.angle / 2)) > ANGLE_REPOS / 2) agite = true;
    });
    this.#calme = agite ? 0 : this.#calme + 1;
  }

  /** La pastille tenue suit le pointeur sans se téléporter : elle pousse les autres sur son passage. */
  #tirer(): void {
    const prise = this.#prise;
    if (!prise) return;
    const c = prise.pastille;
    c.x = c.px + borner((prise.x - c.px) * 0.35, -ELAN_MAX, ELAN_MAX);
    c.y = c.py + borner((prise.y - c.py) * 0.35, -ELAN_MAX, ELAN_MAX);
  }

  #separer(): void {
    const corps = this.#corps;
    const tenue = this.#prise?.pastille;
    corps.forEach((a, i) => {
      for (const b of corps.slice(i + 1)) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const mini = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= mini * mini) continue;
        const d = Math.sqrt(d2) || 1;
        const exces = (mini - d) / d;
        // Une grande pastille bouge moins qu'une petite ; celle qu'on tient ne cède presque pas.
        const ma = a === tenue ? 20 : 1;
        const mb = b === tenue ? 20 : 1;
        const pa = b.r * b.r * mb;
        const pb = a.r * a.r * ma;
        const part = pa / (pa + pb);
        a.x -= dx * exces * part;
        a.y -= dy * exces * part;
        b.x += dx * exces * (1 - part);
        b.y += dy * exces * (1 - part);
      }
    });
  }

  /** Murs et sol : la vitesse repart en sens inverse, amortie par le rebond. */
  #contenir(c: Pastille): void {
    const rebond = this.rebond() / 100;
    const droite = this.#largeur - c.r;
    const sol = this.#hauteur - c.r;
    if (c.x < c.r || c.x > droite) {
      const vx = c.x - c.px;
      c.x = borner(c.x, c.r, droite);
      c.px = c.x + vx * rebond;
    }
    if (c.y > sol) {
      const vy = c.y - c.py;
      c.y = sol;
      c.py = c.y + (vy > 1 ? vy * rebond : 0);
      c.px = c.x - (c.x - c.px) * FROTTEMENT_SOL;
    }
  }

  #dessiner(): void {
    for (const c of this.#corps) {
      c.element.style.transform = `translate(${(c.x - c.r).toFixed(2)}px, ${(c.y - c.r).toFixed(2)}px) rotate(${c.angle.toFixed(3)}rad)`;
    }
  }
}
