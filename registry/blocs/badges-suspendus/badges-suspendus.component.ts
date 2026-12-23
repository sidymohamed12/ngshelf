import { NgTemplateOutlet } from '@angular/common';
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
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';

let compteur = 0;

const PAS_S = 1 / 120;
/** Au-delà, le temps perdu (onglet en arrière-plan) n'est pas rattrapé. */
const RETARD_MAX_S = 0.05;
/** Pulsation des pendules, en radians par seconde : le grand badge oscille plus lentement. */
const PULSATION_RANGEE = 5;
const PULSATION_FICHE = 3.6;
const PULSATION_TENUE = 20;
const AMORTI = 0.12;
/** Le badge sous le pointeur se calme vite : il ne fuit pas au moment du clic. */
const AMORTI_SURVOL = 0.4;
/** La carte pend au bout du cordon : plus raide, elle le suit avec un léger retard. */
const RAIDEUR_CARTE = 2;
/** Degrés d'inclinaison par pixel par seconde de défilement. */
const PRISE_AU_VENT = 0.011;
const PENCHE_MAX = 15;
/** Vitesse angulaire donnée par un pixel de pointeur qui traverse le badge. */
const POUSSEE = 0.45;
const VITESSE_MAX = 260;
const ELAN_ENTREE = 46;
const REPOS_ANGLE = 0.06;
const REPOS_VITESSE = 0.4;
/** Angle, ou vitesse angulaire, au-delà duquel un badge lâché part au lieu de revenir. */
const ANGLE_LANCER = 24;
const VITESSE_LANCER = 170;
/** Sur un écran étroit, le doigt a moins de place : l'angle à atteindre baisse avec la largeur. */
const LARGEUR_PAR_DEGRE = 30;
const LISSAGE_S = 0.09;
/** Sous cette hauteur d'écran (téléphone couché), la rangée n'est pas épinglée : elle défile au doigt. */
const HAUTEUR_MIN = 540;
const PART_VISIBLE = 0.2;
/** Suite d'angle d'or : une dispersion régulière et toujours la même, sans hasard. */
const DISPERSION = 0.618034;
/** Écarts de longueur entre cordons voisins, en rem. */
const DECALAGES = [0, 1.5, -0.5, 0.75, 2, 0.25, 1.25, -0.25] as const;
const COURBE_VOL = 'cubic-bezier(0.22, 1, 0.36, 1)';
const COURBE_CERCLE = 'cubic-bezier(0.65, 0, 0.35, 1)';

export interface BadgeSuspendu {
  readonly nom: string;
  readonly role: string;
  /** Sujet : au bas du badge, et titre de la fiche ouverte. */
  readonly sujet: string;
  /** Présentation montrée dans la fiche ouverte. */
  readonly texte: string;
  /** Horaire, salle : dernière ligne de la fiche. */
  readonly precision?: string;
  /** Petite ligne au-dessus du nom, par exemple « Atelier ». */
  readonly etiquette?: string;
  /** Pictogramme en points, une chaîne par ligne : `#` point plein, `@` point de la couleur du cordon. */
  readonly motif?: readonly string[];
  /** Adresse de la photo ; format portrait, visage dans la moitié haute. */
  readonly photo?: string;
}

interface Point {
  readonly x: number;
  readonly y: number;
  readonly vif: boolean;
}

interface Pendule {
  readonly fil: HTMLElement;
  readonly carte: HTMLElement;
  readonly pulsation: number;
  /** Angle et vitesse du cordon, puis de la carte, en degrés. */
  angle: number;
  vitesse: number;
  angleCarte: number;
  vitesseCarte: number;
}

interface Prise {
  readonly pointeur: number;
  readonly pivotX: number;
  readonly pivotY: number;
  readonly ecart: number;
  cible: number;
}

function borner(valeur: number, min: number, max: number): number {
  return Math.min(Math.max(valeur, min), max);
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

function lirePoints(motif: readonly string[]): readonly Point[] {
  return motif.flatMap((ligne, y) =>
    [...ligne].flatMap((c, x) => (c === '#' || c === '@' ? [{ x, y, vif: c === '@' }] : [])),
  );
}

function cadrer(motif: readonly string[]): string {
  const largeur = Math.max(1, ...motif.map((ligne) => ligne.length));
  return `-0.5 -0.5 ${largeur} ${Math.max(1, motif.length)}`;
}

function creerPendule(fil: HTMLElement, carte: HTMLElement, pulsation: number): Pendule {
  return { fil, carte, pulsation, angle: 0, vitesse: 0, angleCarte: 0, vitesseCarte: 0 };
}

/**
 * Badges d'événement suspendus à leur cordon : la rangée avance avec le défilement et chaque badge se balance,
 * le pointeur les pousse au passage. Un badge choisi se décroche et s'ouvre en plein écran ; on l'attrape, et
 * lancé d'un côté il laisse la place au suivant. Pendules doubles amortis (cordon puis carte), calculés en
 * requestAnimationFrame et arrêtés au repos. Sans script, mouvement coupé ou réduit : la même rangée, droite,
 * qui défile à l'horizontale, et la même fiche, ouverte sans mouvement.
 */
@Component({
  selector: 'ngs-badges-suspendus',
  imports: [NgTemplateOutlet],
  templateUrl: './badges-suspendus.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgesSuspendusComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Nom de l'événement, imprimé sur les cordons et en tête des badges. */
  readonly evenement = input.required<string>();
  readonly badges = input.required<readonly BadgeSuspendu[]>();
  /** Image des badges : `motif` ou `photo`. Un badge qui n'a pas l'image demandée montre l'autre. */
  readonly visuel = input<'motif' | 'photo'>('motif');
  /** Rang du badge ouvert en grand, -1 pour aucun. Liaison bidirectionnelle `[(ouvert)]`. */
  readonly ouvert = model(-1);
  /** Couleur du cordon et des points `@` ; vide : couleur d'action du design. */
  readonly couleur = input('');
  /** Couleur du texte imprimé sur le cordon ; vide : texte sur la couleur d'action. */
  readonly couleurTexte = input('');
  /** Longueur des cordons, en pourcentage. */
  readonly cordon = input(100, { transform: numberAttribute });
  /** Ampleur du balancement, en pourcentage. */
  readonly balancement = input(100, { transform: numberAttribute });
  /** `defilement` : section épinglée, la page fait avancer la rangée ; `libre` : défilement horizontal ; `manuel` : position `progression`. */
  readonly pilotage = input<'defilement' | 'libre' | 'manuel'>('defilement');
  /** Position de la rangée, de 0 à 1, quand le pilotage est manuel. */
  readonly progression = input(0, { transform: numberAttribute });
  readonly libellePrecedent = input('Badge précédent');
  readonly libelleSuivant = input('Badge suivant');
  readonly libelleFermer = input('Fermer');
  /** false : rangée droite et fiche immédiate (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-badges-suspendus-' + compteur++;
  /** Vrai quand la section est épinglée et que le moteur place la rangée ; faux : défilement horizontal natif. */
  protected readonly epingle = signal(false);
  protected readonly attend = signal(false);
  /** Rang affiché par la fiche : il ne change qu'une fois l'ancien badge parti. */
  protected readonly montre = signal(-1);
  protected readonly fiches = computed(() =>
    this.badges().map((badge, rang) => ({
      ...badge,
      image: (this.visuel() === 'photo' || !badge.motif?.length) && badge.photo,
      rang,
      numero: String(rang + 1).padStart(2, '0'),
      decalage: DECALAGES[rang % DECALAGES.length] ?? 0,
      points: lirePoints(badge.motif ?? []),
      cadre: cadrer(badge.motif ?? []),
    })),
  );
  /** Zéro ou une fiche : une boucle, pour que chaque badge ouvert ait ses propres éléments. */
  protected readonly courantes = computed(() =>
    this.fiches().slice(Math.max(0, this.montre()), this.montre() + 1),
  );
  protected readonly bande = computed(() => Array.from({ length: 6 }, () => this.evenement()));

  private readonly racine = viewChild.required<ElementRef<HTMLElement>>('racine');
  private readonly scene = viewChild.required<ElementRef<HTMLElement>>('scene');
  private readonly cadre = viewChild.required<ElementRef<HTMLElement>>('cadre');
  private readonly piste = viewChild.required<ElementRef<HTMLElement>>('piste');
  private readonly fils = viewChildren<ElementRef<HTMLElement>>('fil');
  private readonly cartes = viewChildren<ElementRef<HTMLButtonElement>>('carte');
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');
  private readonly fermeture = viewChild.required<ElementRef<HTMLElement>>('fermeture');
  private readonly fond = viewChild.required<ElementRef<HTMLElement>>('fond');
  private readonly vol = viewChild.required<ElementRef<HTMLElement>>('vol');
  private readonly grandFil = viewChild.required<ElementRef<HTMLElement>>('grandFil');
  private readonly grandCordon = viewChild.required<ElementRef<HTMLElement>>('grandCordon');
  private readonly grandeCarte = viewChild.required<ElementRef<HTMLElement>>('grandeCarte');

  readonly #injecteur = inject(Injector);
  readonly #demarre = signal(false);
  #permis = false;
  #rangee: Pendule[] = [];
  #grand: Pendule | null = null;
  #prise: Prise | null = null;
  #survole: Pendule | null = null;
  #image = 0;
  #dernier = 0;
  #reste = 0;
  #course = 0;
  #position = 0;
  #cible = 0;
  /** Vitesse de la rangée, en pixels par seconde, lissée. */
  #vent = 0;
  #sens = 0;
  /** Change à chaque ouverture, passage ou fermeture : une suite interrompue s'arrête d'elle-même. */
  #jeton = 0;
  #mouvements: Animation[] = [];
  #debordement: string | null = null;
  #nettoyer: (() => void) | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.#demarre.set(true);
      destroyRef.onDestroy(() => {
        this.#jeton++;
        this.#couper();
        this.#nettoyer?.();
        this.#rendreDefilement();
      });
    });
    effect(() => {
      this.animations();
      this.pilotage();
      this.cartes();
      if (this.#demarre()) untracked(() => this.#installer());
    });
    effect(() => {
      const progression = this.progression();
      if (this.pilotage() !== 'manuel' || !this.#demarre()) return;
      this.#cible = borner(progression, 0, 1) * this.#course;
      untracked(() => this.#reveiller());
    });
    effect(() => {
      const total = this.badges().length;
      const rang = this.ouvert();
      if (this.#demarre()) untracked(() => this.#synchroniser(rang < total ? rang : -1));
    });
  }

  protected pousser(evenement: PointerEvent, rang: number): void {
    const pendule = this.#rangee[rang];
    if (!pendule || evenement.pointerType === 'touch') return;
    const force = (evenement.movementX || 0) * POUSSEE * this.#ampleur();
    pendule.vitesse = borner(pendule.vitesse - force, -VITESSE_MAX, VITESSE_MAX);
    this.#reveiller();
  }

  /** Au survol, les points du pictogramme se dispersent et se rassemblent. */
  protected survoler(evenement: PointerEvent, rang: number): void {
    if (evenement.pointerType === 'touch') return;
    this.#survole = this.#rangee[rang] ?? null;
    this.#rassembler(this.cartes()[rang]?.nativeElement, 0.45);
  }

  protected quitter(): void {
    this.#survole = null;
  }

  /** Au clavier et à la fermeture, la rangée avance jusqu'au badge concerné s'il est hors de l'écran. */
  protected amenerSiCache(rang: number): void {
    const carte = this.cartes()[rang]?.nativeElement.getBoundingClientRect();
    const cadre = this.cadre().nativeElement.getBoundingClientRect();
    if (carte && (carte.left < cadre.left || carte.right > cadre.right)) this.#amener(rang);
  }

  protected passer(sens: 1 | -1): void {
    const total = this.badges().length;
    if (this.ouvert() < 0 || total < 2) return;
    this.#sens = sens;
    this.ouvert.set((this.ouvert() + sens + total) % total);
  }

  protected annuler(evenement: Event): void {
    evenement.preventDefault();
    this.ouvert.set(-1);
  }

  /** Fermeture décidée par le navigateur (seconde touche Échap) : l'état suit. */
  protected fermee(): void {
    if (this.montre() < 0) return;
    this.#jeton++;
    this.#terminer(this.montre());
    this.ouvert.set(-1);
  }

  protected attraper(evenement: PointerEvent): void {
    const grand = this.#grand;
    if (!grand || evenement.button !== 0 || this.#mouvements.length) return;
    // Le pivot est le haut du cordon : la rotation du cordon ne le déplace pas.
    const parent = this.vol().nativeElement.getBoundingClientRect();
    const pivotX = parent.left + parent.width / 2;
    const pivotY = parent.top;
    const angle = this.#viser(evenement, pivotX, pivotY);
    grand.carte.setPointerCapture?.(evenement.pointerId);
    this.#prise = {
      pointeur: evenement.pointerId,
      pivotX,
      pivotY,
      ecart: grand.angle - angle,
      cible: grand.angle,
    };
    this.#reveiller();
  }

  protected deplacer(evenement: PointerEvent): void {
    const prise = this.#prise;
    if (prise?.pointeur !== evenement.pointerId) return;
    prise.cible = this.#viser(evenement, prise.pivotX, prise.pivotY) + prise.ecart;
    this.#reveiller();
  }

  protected lacher(evenement: PointerEvent): void {
    const grand = this.#grand;
    if (this.#prise?.pointeur !== evenement.pointerId || !grand) return;
    this.#prise = null;
    this.#reveiller();
    if (evenement.type === 'pointercancel') return;
    const { angle, vitesse } = grand;
    const largeur = this.#fenetreWeb()?.innerWidth ?? 0;
    const seuil = Math.min(ANGLE_LANCER, largeur / LARGEUR_PAR_DEGRE);
    const part =
      Math.abs(angle) > seuil || (Math.abs(vitesse) > VITESSE_LANCER && angle * vitesse > 0);
    // Lancé vers la gauche (angle positif) : badge suivant ; vers la droite : précédent.
    if (part) this.passer(angle > 0 ? 1 : -1);
  }

  #viser(evenement: PointerEvent, pivotX: number, pivotY: number): number {
    const angle = Math.atan2(evenement.clientX - pivotX, evenement.clientY - pivotY);
    return (-angle * 180) / Math.PI;
  }

  #ampleur(): number {
    return this.balancement() / 100;
  }

  #fenetreWeb(): Window | null {
    return this.racine().nativeElement.ownerDocument.defaultView;
  }

  // --- Rangée ---

  #installer(): void {
    this.#nettoyer?.();
    const racine = this.racine().nativeElement;
    const cadre = this.cadre().nativeElement;
    const web = this.#fenetreWeb();
    if (!web) return;
    this.#permis = mouvementPermis(racine, this.animations());
    if (!this.#permis || typeof ResizeObserver === 'undefined') {
      this.epingle.set(false);
      return;
    }
    const cartes = this.cartes();
    this.#rangee = this.fils().flatMap(({ nativeElement }, i) => {
      const carte = cartes[i]?.nativeElement;
      return carte ? [creerPendule(nativeElement, carte, PULSATION_RANGEE - (i % 3) * 0.35)] : [];
    });
    this.#grand = creerPendule(
      this.grandFil().nativeElement,
      this.grandeCarte().nativeElement,
      PULSATION_FICHE,
    );
    const surDefilement = (): void => {
      this.#cible = this.#lire();
      this.#reveiller();
    };
    const taille = new ResizeObserver(() => this.#mesurer());
    taille.observe(cadre);
    taille.observe(this.piste().nativeElement);
    web.addEventListener('scroll', surDefilement, { passive: true });
    cadre.addEventListener('scroll', surDefilement, { passive: true });
    web.addEventListener('resize', surDefilement, { passive: true });
    const arreterEntree = this.#preparerEntree(web);
    this.#nettoyer = () => {
      taille.disconnect();
      arreterEntree();
      web.removeEventListener('scroll', surDefilement);
      cadre.removeEventListener('scroll', surDefilement);
      web.removeEventListener('resize', surDefilement);
      if (this.#image) web.cancelAnimationFrame(this.#image);
      this.#image = 0;
      for (const { fil, carte } of [...this.#rangee, ...(this.#grand ? [this.#grand] : [])]) {
        fil.style.transform = carte.style.transform = '';
      }
      this.piste().nativeElement.style.transform = '';
      racine.style.removeProperty('--ngs-course');
      this.#rangee = [];
      this.#grand = this.#prise = this.#survole = null;
      this.#nettoyer = null;
    };
    this.#mesurer();
  }

  /** Les badges tombent au bout de leur cordon la première fois que la section entre dans l'écran. */
  #preparerEntree(web: Window): () => void {
    if (typeof IntersectionObserver === 'undefined') return () => undefined;
    this.attend.set(true);
    const observateur = new IntersectionObserver(
      (entrees) => {
        if (!entrees.some((entree) => entree.isIntersecting)) return;
        observateur.disconnect();
        this.attend.set(false);
        this.#rangee.forEach((pendule, i) => {
          pendule.vitesse += (i % 2 ? -1 : 1) * ELAN_ENTREE * this.#ampleur();
          this.#rassembler(pendule.carte, 0.9, 250 + i * 70);
        });
        this.#reveiller();
      },
      { threshold: PART_VISIBLE },
    );
    // Une image plus tard : la position de départ est peinte avant la chute.
    const image = web.requestAnimationFrame(() => observateur.observe(this.scene().nativeElement));
    return () => {
      web.cancelAnimationFrame(image);
      observateur.disconnect();
      this.attend.set(false);
    };
  }

  /** Longueur de la rangée hors de l'écran : c'est aussi la longueur de page que la section épinglée consomme. */
  #mesurer(): void {
    const web = this.#fenetreWeb();
    if (!web || !this.#rangee.length) return;
    const pilotage = this.pilotage();
    this.epingle.set(
      pilotage === 'manuel' || (pilotage === 'defilement' && web.innerHeight >= HAUTEUR_MIN),
    );
    const cadre = this.cadre().nativeElement;
    this.#course = Math.max(0, this.piste().nativeElement.offsetWidth - cadre.clientWidth);
    const course = pilotage === 'defilement' ? this.#course : 0;
    this.racine().nativeElement.style.setProperty('--ngs-course', `${course}px`);
    this.#cible = this.#position = this.#lire();
    this.#vent = 0;
    this.#dessiner();
  }

  /** Position voulue de la rangée, en pixels. */
  #lire(): number {
    if (this.pilotage() === 'manuel') return borner(this.progression(), 0, 1) * this.#course;
    if (!this.epingle()) return this.cadre().nativeElement.scrollLeft;
    return borner(-this.racine().nativeElement.getBoundingClientRect().top, 0, this.#course);
  }

  #amener(rang: number): void {
    const fil = this.fils()[rang]?.nativeElement.parentElement;
    const cadre = this.cadre().nativeElement;
    if (!fil) return;
    const voulue = fil.offsetLeft + fil.offsetWidth / 2 - cadre.clientWidth / 2;
    if (!this.epingle()) {
      cadre.scrollLeft = voulue;
      return;
    }
    if (this.pilotage() === 'manuel') return;
    const position = borner(voulue, 0, this.#course);
    const top = position + this.racine().nativeElement.getBoundingClientRect().top;
    this.#fenetreWeb()?.scrollBy({ top, behavior: 'instant' });
  }

  // --- Moteur ---

  #reveiller(): void {
    const web = this.#fenetreWeb();
    if (this.#image || !web || !this.#rangee.length) return;
    this.#dernier = 0;
    this.#image = web.requestAnimationFrame((t) => this.#pas(t));
  }

  #pas(t: number): void {
    this.#image = 0;
    const ecoule = this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : PAS_S;
    this.#dernier = t;
    this.#reste += ecoule;
    let agite = false;
    while (this.#reste >= PAS_S) {
      this.#reste -= PAS_S;
      agite = this.#avancer();
    }
    this.#dessiner();
    const web = this.#fenetreWeb();
    // Moins d'un pas écoulé (écran rapide) : on ne sait pas encore si tout est au repos.
    if (web && (agite || ecoule < PAS_S || this.#prise)) {
      this.#image = web.requestAnimationFrame((suivant) => this.#pas(suivant));
    }
  }

  /** Un pas de temps fixe : le mouvement est le même à 60 et à 120 images par seconde. */
  #avancer(): boolean {
    const avant = this.#position;
    const reste = this.#cible - avant;
    this.#position = Math.abs(reste) < 0.1 ? this.#cible : avant + reste * (PAS_S / LISSAGE_S);
    this.#vent += ((avant - this.#position) / PAS_S - this.#vent) * 0.08;
    const penche = borner(this.#vent * PRISE_AU_VENT * this.#ampleur(), -PENCHE_MAX, PENCHE_MAX);
    let agite = this.#position !== this.#cible || Math.abs(this.#vent) > 1;
    for (const pendule of this.#rangee) agite = this.#balancer(pendule, penche) || agite;
    if (this.#grand && this.montre() >= 0) agite = this.#balancer(this.#grand, 0) || agite;
    return agite;
  }

  #balancer(p: Pendule, penche: number): boolean {
    const prise = p === this.#grand ? this.#prise : null;
    const w = prise ? PULSATION_TENUE : p.pulsation;
    const libre = p === this.#survole ? AMORTI_SURVOL : AMORTI;
    const amorti = prise ? 1 : libre;
    p.vitesse +=
      (-w * w * (p.angle - (prise?.cible ?? penche)) - 2 * amorti * w * p.vitesse) * PAS_S;
    p.angle += p.vitesse * PAS_S;
    const k = w * RAIDEUR_CARTE;
    p.vitesseCarte +=
      (-k * k * (p.angleCarte - p.angle) - 0.5 * k * (p.vitesseCarte - p.vitesse)) * PAS_S;
    p.angleCarte += p.vitesseCarte * PAS_S;
    const calme =
      Math.abs(p.angle) < REPOS_ANGLE &&
      Math.abs(p.vitesse) < REPOS_VITESSE &&
      Math.abs(p.angleCarte) < REPOS_ANGLE &&
      Math.abs(p.vitesseCarte) < REPOS_VITESSE;
    if (calme && !prise && Math.abs(penche) < REPOS_ANGLE) {
      p.angle = p.vitesse = p.angleCarte = p.vitesseCarte = 0;
      return false;
    }
    return true;
  }

  #dessiner(): void {
    this.piste().nativeElement.style.transform = this.epingle()
      ? `translate3d(${(-this.#position).toFixed(2)}px, 0, 0)`
      : '';
    for (const pendule of this.#rangee) this.#incliner(pendule);
    if (this.#grand) this.#incliner(this.#grand);
  }

  #incliner({ fil, carte, angle, angleCarte }: Pendule): void {
    fil.style.transform = `rotate(${angle.toFixed(3)}deg)`;
    carte.style.transform = `rotate(${(angleCarte - angle).toFixed(3)}deg)`;
  }

  // --- Fiche ouverte ---

  #synchroniser(rang: number): void {
    const montre = this.montre();
    if (rang < 0 && montre < 0) return;
    this.#couper();
    this.#prise = null;
    const jeton = ++this.#jeton;
    if (rang < 0) void this.#fermer(montre, jeton);
    else if (montre < 0) this.#ouvrir(rang, jeton);
    else if (rang !== montre) void this.#changer(rang, jeton);
  }

  #ouvrir(rang: number, jeton: number): void {
    this.montre.set(rang);
    this.#apresRendu(jeton, () => {
      const dialogue = this.fenetre().nativeElement;
      const html = dialogue.ownerDocument.documentElement;
      this.#debordement ??= html.style.overflow;
      html.style.overflow = 'hidden';
      if (!dialogue.open) dialogue.showModal();
      this.fermeture().nativeElement.focus({ preventScroll: true });
      if (!this.#permis) return;
      const depart = this.#rangee[rang];
      if (this.#grand && depart) {
        this.#grand.angle = this.#grand.angleCarte = depart.angleCarte;
        this.#grand.vitesse = this.#grand.vitesseCarte = depart.vitesse;
      }
      const { cercle, vol } = this.#trajet(rang, depart?.angleCarte);
      void this.#animer(
        this.fond().nativeElement,
        [{ clipPath: `circle(0px ${cercle})` }, { clipPath: `circle(150vmax ${cercle})` }],
        { duration: 900, easing: COURBE_CERCLE },
      );
      void this.#animer(this.vol().nativeElement, [{ transform: vol }, { transform: 'none' }], {
        duration: 900,
        easing: COURBE_VOL,
      });
      void this.#animer(this.grandCordon().nativeElement, [{ opacity: 0 }, { opacity: 1 }], {
        duration: 260,
        delay: 300,
        fill: 'backwards',
      });
      this.#devoiler(380);
      this.#reveiller();
    });
  }

  async #changer(rang: number, jeton: number): Promise<void> {
    const sens = this.#sens || (rang > this.montre() ? 1 : -1);
    this.#sens = 0;
    const vol = this.vol().nativeElement;
    if (this.#permis) {
      const textes = this.fond().nativeElement.querySelectorAll('[data-ligne]');
      for (const ligne of textes) {
        void this.#animer(ligne, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'both' });
      }
      await this.#animer(
        vol,
        [
          { transform: 'none' },
          { transform: `translate(${sens * -115}vw, -12vh) rotate(${sens * 28}deg)` },
        ],
        { duration: 420, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)', fill: 'both' },
      );
      if (jeton !== this.#jeton) return;
    }
    this.montre.set(rang);
    this.#apresRendu(jeton, () => {
      this.#couper();
      if (!this.#permis) return;
      if (this.#grand) {
        this.#grand.angle = this.#grand.angleCarte = sens * -9 * this.#ampleur();
        this.#grand.vitesse = this.#grand.vitesseCarte = 0;
      }
      void this.#animer(vol, [{ transform: 'translateY(-130vh)' }, { transform: 'none' }], {
        duration: 800,
        easing: COURBE_VOL,
      });
      this.#rassembler(this.grandeCarte().nativeElement, 1, 260);
      this.#devoiler(120);
      this.#reveiller();
    });
  }

  async #fermer(rang: number, jeton: number): Promise<void> {
    this.amenerSiCache(rang);
    if (this.#permis) {
      this.#cible = this.#position = this.#lire();
      this.#vent = 0;
      this.#dessiner();
      const { cercle, vol } = this.#trajet(rang);
      const options = { duration: 620, easing: COURBE_CERCLE, fill: 'both' } as const;
      void this.#animer(this.grandCordon().nativeElement, [{ opacity: 1 }, { opacity: 0 }], {
        duration: 160,
        fill: 'both',
      });
      await Promise.all([
        this.#animer(
          this.fond().nativeElement,
          [{ clipPath: `circle(120vmax ${cercle})` }, { clipPath: `circle(0px ${cercle})` }],
          options,
        ),
        this.#animer(
          this.vol().nativeElement,
          [{ transform: 'none' }, { transform: vol }],
          options,
        ),
      ]);
      if (jeton !== this.#jeton) return;
    }
    this.#terminer(rang);
  }

  #terminer(rang: number): void {
    const dialogue = this.fenetre().nativeElement;
    this.montre.set(-1);
    this.#prise = null;
    if (dialogue.open) dialogue.close();
    this.#couper();
    this.#rendreDefilement();
    const pendule = this.#rangee[rang];
    if (pendule && this.#grand) {
      pendule.angle = this.#grand.angle;
      pendule.angleCarte = this.#grand.angleCarte;
      pendule.vitesse = this.#grand.vitesse;
    }
    // Le badge est encore masqué : il ne reçoit le focus qu'une fois réaffiché.
    this.#apresRendu(this.#jeton, () =>
      this.cartes()[rang]?.nativeElement.focus({ preventScroll: true }),
    );
    this.#reveiller();
  }

  /** De la fiche au badge de la rangée : centre du cercle, et transformation qui superpose les deux cartes. */
  #trajet(rang: number, angle = 0): { cercle: string; vol: string } {
    const vol = this.vol().nativeElement;
    const base = vol.getBoundingClientRect();
    const grande = this.grandeCarte().nativeElement;
    const petite = this.cartes()[rang]?.nativeElement;
    const cadre = petite?.getBoundingClientRect() ?? base;
    const x = cadre.left + cadre.width / 2;
    const y = cadre.top + cadre.height / 2;
    const echelle = (petite?.offsetWidth ?? 1) / Math.max(1, grande.offsetWidth);
    // L'origine de la transformation est le haut du cordon, au milieu.
    const centre = (grande.offsetTop + grande.offsetHeight / 2) * echelle;
    const penche = (angle * Math.PI) / 180;
    const dx = x - (base.left + base.width / 2) + Math.sin(penche) * centre;
    const dy = y - (base.top + Math.cos(penche) * centre);
    return { cercle: `at ${x}px ${y}px`, vol: `translate(${dx}px, ${dy}px) scale(${echelle})` };
  }

  /** Le texte monte ligne à ligne et les grands points poussent depuis le centre. */
  #devoiler(delai: number): void {
    const fond = this.fond().nativeElement;
    fond.querySelectorAll('[data-ligne]').forEach((ligne, i) => {
      void this.#animer(
        ligne,
        [
          { opacity: 0, transform: 'translateY(1.5rem)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 600, delay: delai + i * 70, easing: COURBE_VOL, fill: 'backwards' },
        false,
      );
    });
    fond.querySelectorAll('[data-photo]').forEach((photo) => {
      void this.#animer(
        photo,
        [{ opacity: 0, scale: 1.25 }, { scale: 1 }],
        { duration: 900, delay: delai, easing: COURBE_VOL, fill: 'backwards' },
        false,
      );
    });
    fond.querySelectorAll('circle').forEach((point, i) => {
      void this.#animer(
        point,
        [{ transform: 'scale(0)' }, { transform: 'scale(1)' }],
        {
          duration: 560,
          delay: delai + ((i * DISPERSION) % 1) * 380,
          easing: COURBE_VOL,
          fill: 'backwards',
        },
        false,
      );
    });
  }

  /** Points du pictogramme : dispersés autour de leur place, ils y reviennent chacun à son heure ; photo : elle recule. */
  #rassembler(carte: HTMLElement | undefined, force: number, delai = 0): void {
    if (!this.#permis) return;
    const photo = carte?.querySelector('[data-photo]');
    if (photo) {
      void this.#animer(
        photo,
        [{ transform: `scale(${1 + force * 0.4})` }, { transform: 'none' }],
        { duration: 900, delay: delai, easing: COURBE_VOL, fill: 'backwards' },
        false,
      );
    }
    carte?.querySelectorAll('circle').forEach((point, i) => {
      const angle = i * DISPERSION * Math.PI * 2;
      const rayon = (2 + ((i * DISPERSION * 7) % 1) * 4) * force;
      const depart = `translate(${(Math.cos(angle) * rayon).toFixed(2)}px, ${(Math.sin(angle) * rayon).toFixed(2)}px) scale(0.2)`;
      void this.#animer(
        point,
        [
          { transform: depart, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 620,
          delay: delai + ((i * DISPERSION * 3) % 1) * 220,
          easing: COURBE_VOL,
          fill: 'backwards',
        },
        false,
      );
    });
  }

  /** Joue une animation ; résolue tout de suite là où l'API manque. `suivie` : elle bloque la prise du badge. */
  async #animer(
    element: Element,
    images: Keyframe[],
    options: KeyframeAnimationOptions,
    suivie = true,
  ): Promise<void> {
    if (typeof element.animate !== 'function') return;
    const animation = element.animate(images, options);
    if (suivie) this.#mouvements.push(animation);
    try {
      await animation.finished;
    } catch {
      return; // Annulée : la suite est abandonnée par le jeton.
    }
    if (options.fill !== 'both') {
      this.#mouvements = this.#mouvements.filter((autre) => autre !== animation);
    }
  }

  #couper(): void {
    const mouvements = this.#mouvements;
    this.#mouvements = [];
    for (const mouvement of mouvements) mouvement.cancel();
  }

  #apresRendu(jeton: number, suite: () => void): void {
    afterNextRender(
      () => {
        if (jeton === this.#jeton) suite();
      },
      { injector: this.#injecteur },
    );
  }

  #rendreDefilement(): void {
    if (this.#debordement === null) return;
    this.racine().nativeElement.ownerDocument.documentElement.style.overflow = this.#debordement;
    this.#debordement = null;
  }
}
