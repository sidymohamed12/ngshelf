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
  viewChildren,
} from '@angular/core';

export interface TirageGalerie {
  readonly image: string;
  /** Ce que montre la photo, pour les lecteurs d'écran. */
  readonly description: string;
  readonly legende: string;
}

let compteur = 0;

const PAS_S = 1 / 120;
const RETARD_MAX_S = 0.05;
const RAIDEUR = 85;
const AMORTI = 13;
const FROTTEMENT = 3.6;
const REPOS = 0.4;
/** Tour donné par une prise loin du centre, en degrés par pixel carré. */
const COUPLE = 0.0011;
const ANGLE_OR = 2.39996;
const ANGLE_MAX = 14;

/** Un tirage : décalage par rapport à sa place dans la planche, inclinaison, et leurs vitesses. */
interface Tirage {
  x: number;
  y: number;
  angle: number;
  vx: number;
  vy: number;
  va: number;
  /** Où le ressort l'emmène ; absent quand il glisse librement. */
  but: { x: number; y: number; angle: number } | null;
}

interface Prise {
  readonly rang: number;
  readonly pointeur: number;
  x: number;
  y: number;
  t: number;
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Tirages éparpillés que l'on attrape et lance, ou que l'on range en planche. Un bouton fait la même chose que
 * la souris : ranger les tirages les montre tous en entier. Sans script, ou mouvement coupé ou réduit : la
 * planche est rangée et immobile.
 */
@Component({
  selector: 'ngs-galerie-polaroids',
  templateUrl: './galerie-polaroids.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GaleriePolaroidsComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly photos = input.required<readonly TirageGalerie[]>();
  /** Vrai : tirages alignés, à liaison bidirectionnelle `[(rangees)]`. */
  readonly rangees = model(false);
  /** Étalement et inclinaison du vrac, en pourcentage. */
  readonly desordre = input(100, { transform: numberAttribute });
  readonly libelleRanger = input('Ranger les tirages');
  readonly libelleEparpiller = input('Tout remettre en vrac');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-galerie-polaroids-' + compteur++;
  /** Vrai quand les tirages se manipulent. */
  protected readonly actif = signal(false);

  private readonly table = viewChild.required<ElementRef<HTMLElement>>('table');
  private readonly tirages = viewChildren<ElementRef<HTMLElement>>('tirage');
  #etats: Tirage[] = [];
  #prise: Prise | null = null;
  #dessus = 1;
  #image = 0;
  #dernier = 0;
  #reste = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const vue = signal(false);
    const largeur = signal(0);
    afterNextRender(() => {
      const table = this.table().nativeElement;
      if (typeof ResizeObserver === 'function') {
        const taille = new ResizeObserver(() => largeur.set(table.clientWidth));
        taille.observe(table);
        destroyRef.onDestroy(() => taille.disconnect());
      }
      if (typeof IntersectionObserver !== 'function') {
        vue.set(true);
        return;
      }
      const observateur = new IntersectionObserver(
        (entrees) => {
          if (!entrees.some((entree) => entree.isIntersecting)) return;
          observateur.disconnect();
          vue.set(true);
        },
        { threshold: 0.15 },
      );
      observateur.observe(table);
      destroyRef.onDestroy(() => observateur.disconnect());
    });
    destroyRef.onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) cancelAnimationFrame(this.#image);
    });
    effect(() => {
      const nombre = this.tirages().length;
      const rangees = this.rangees();
      this.desordre();
      largeur();
      const animations = this.animations();
      if (!vue()) return;
      const permis = mouvementPermis(this.table().nativeElement, animations);
      this.actif.set(permis);
      untracked(() => this.#placer(nombre, permis && !rangees, permis));
    });
  }

  protected saisir(evenement: PointerEvent, rang: number): void {
    const etat = this.#etats[rang];
    if (!this.actif() || !etat || this.#prise || evenement.button) return;
    const tirage = evenement.currentTarget as HTMLElement;
    tirage.setPointerCapture?.(evenement.pointerId);
    tirage.style.zIndex = String(++this.#dessus);
    etat.but = null;
    etat.vx = etat.vy = etat.va = 0;
    this.#prise = {
      rang,
      pointeur: evenement.pointerId,
      x: evenement.clientX,
      y: evenement.clientY,
      t: evenement.timeStamp,
    };
  }

  protected tirer(evenement: PointerEvent): void {
    const prise = this.#prise;
    const etat = prise && this.#etats[prise.rang];
    if (!prise || !etat || prise.pointeur !== evenement.pointerId) return;
    const [dx, dy] = [evenement.clientX - prise.x, evenement.clientY - prise.y];
    const cadre = (evenement.currentTarget as HTMLElement).getBoundingClientRect();
    const [bx, by] = [
      evenement.clientX - cadre.left - cadre.width / 2,
      evenement.clientY - cadre.top - cadre.height / 2,
    ];
    const tour = (bx * dy - by * dx) * COUPLE;
    const dt = Math.max(0.004, (evenement.timeStamp - prise.t) / 1000);
    etat.x += dx;
    etat.y += dy;
    etat.angle += tour;
    // Moyenne glissante : une seule mesure bruitée ne décide pas du lancer.
    etat.vx = etat.vx * 0.6 + (dx / dt) * 0.4;
    etat.vy = etat.vy * 0.6 + (dy / dt) * 0.4;
    etat.va = etat.va * 0.6 + (tour / dt) * 0.4;
    Object.assign(prise, { x: evenement.clientX, y: evenement.clientY, t: evenement.timeStamp });
    this.#poser(prise.rang);
  }

  protected lacher(evenement: PointerEvent): void {
    if (this.#prise?.pointeur !== evenement.pointerId) return;
    this.#prise = null;
    this.#demander();
  }

  /** Donne à chaque tirage sa place, en vrac ou dans la planche. */
  #placer(nombre: number, vrac: boolean, permis: boolean): void {
    const table = this.table().nativeElement;
    const force = Math.max(0, this.desordre()) / 100;
    this.#prise = null;
    this.#etats = this.tirages().map(({ nativeElement: tirage }, i) => {
      const etat = this.#etats[i] ?? { x: 0, y: 0, angle: 0, vx: 0, vy: 0, va: 0, but: null };
      const rayon = Math.sqrt((i + 0.5) / nombre) * force;
      const cx = table.clientWidth * (0.5 + Math.cos(i * ANGLE_OR) * rayon * 0.36);
      const cy = table.clientHeight * (0.5 + Math.sin(i * ANGLE_OR) * rayon * 0.3);
      etat.but = vrac
        ? {
            x: cx - tirage.offsetLeft - tirage.offsetWidth / 2,
            y: cy - tirage.offsetTop - tirage.offsetHeight / 2,
            angle: (((i * 37) % 29) / 14 - 1) * ANGLE_MAX * force,
          }
        : { x: 0, y: 0, angle: 0 };
      if (!permis) Object.assign(etat, etat.but, { vx: 0, vy: 0, va: 0 });
      return etat;
    });
    this.#etats.forEach((_, i) => this.#poser(i));
    if (permis) this.#demander();
  }

  #demander(): void {
    if (this.#image) return;
    this.#dernier = 0;
    this.#image = requestAnimationFrame((t) => this.#pas(t));
  }

  #pas(t: number): void {
    this.#image = 0;
    this.#reste += this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : 1 / 60;
    this.#dernier = t;
    while (this.#reste >= PAS_S) {
      this.#reste -= PAS_S;
      this.#etats.forEach((etat, i) => {
        if (this.#prise?.rang !== i) this.#avancer(etat, i);
      });
    }
    let agite = false;
    this.#etats.forEach((etat, i) => {
      if (this.#prise?.rang === i) return;
      agite = this.#bouge(etat) || agite;
      this.#poser(i);
    });
    if (agite) this.#image = requestAnimationFrame((suivant) => this.#pas(suivant));
  }

  #avancer(etat: Tirage, rang: number): void {
    const { but } = etat;
    if (but) {
      // Chaque tirage a son poids : ils n'arrivent pas tous ensemble.
      const raideur = RAIDEUR * (1 - (rang % 4) * 0.14);
      etat.vx += ((but.x - etat.x) * raideur - etat.vx * AMORTI) * PAS_S;
      etat.vy += ((but.y - etat.y) * raideur - etat.vy * AMORTI) * PAS_S;
      etat.va += ((but.angle - etat.angle) * raideur - etat.va * AMORTI) * PAS_S;
    } else {
      const frein = Math.exp(-FROTTEMENT * PAS_S);
      etat.vx *= frein;
      etat.vy *= frein;
      etat.va *= frein;
      this.#retenir(etat, rang);
    }
    etat.x += etat.vx * PAS_S;
    etat.y += etat.vy * PAS_S;
    etat.angle += etat.va * PAS_S;
  }

  /** Le centre d'un tirage lancé reste sur la table : il rebondit au bord. */
  #retenir(etat: Tirage, rang: number): void {
    const tirage = this.tirages()[rang]?.nativeElement;
    const table = this.table().nativeElement;
    if (!tirage) return;
    const cx = tirage.offsetLeft + tirage.offsetWidth / 2 + etat.x;
    const cy = tirage.offsetTop + tirage.offsetHeight / 2 + etat.y;
    if (cx < 0) etat.vx = Math.abs(etat.vx) + 40;
    else if (cx > table.clientWidth) etat.vx = -Math.abs(etat.vx) - 40;
    if (cy < 0) etat.vy = Math.abs(etat.vy) + 40;
    else if (cy > table.clientHeight) etat.vy = -Math.abs(etat.vy) - 40;
  }

  #bouge(etat: Tirage): boolean {
    const { but } = etat;
    if (Math.abs(etat.vx) + Math.abs(etat.vy) + Math.abs(etat.va) > REPOS * 10) return true;
    if (!but) return false;
    const ecart = Math.abs(but.x - etat.x) + Math.abs(but.y - etat.y);
    if (ecart + Math.abs(but.angle - etat.angle) > REPOS) return true;
    Object.assign(etat, but, { vx: 0, vy: 0, va: 0 });
    return false;
  }

  #poser(rang: number): void {
    const [tirage, etat] = [this.tirages()[rang]?.nativeElement, this.#etats[rang]];
    if (!tirage || !etat) return;
    tirage.style.translate = `${etat.x.toFixed(1)}px ${etat.y.toFixed(1)}px`;
    tirage.style.rotate = `${etat.angle.toFixed(2)}deg`;
  }
}
