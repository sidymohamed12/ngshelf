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

let compteur = 0;

const MOTIF_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EFFACEMENT_MS = 180;
const RABATS_MS = 420;
const PLIAGE_MS = 460;
const OUVERTURE_MS = 320;
const FLOTTEMENT_MS = 1600;
const VOL_MS = 1900;
/** Part du vol après laquelle le message de confirmation arrive. */
const PART_MESSAGE = 0.45;
const ECHANTILLONS = 48;
/** Largeur de lettre pour laquelle la trajectoire est dessinée ; plus étroit, elle rétrécit. */
const LARGEUR_REFERENCE = 760;
const ECHELLE_PLIEE = 0.4;
/** Dos du papier : un ton plus soutenu que sa face. */
const ENVERS =
  'color-mix(in srgb, var(--ngs-color-surface, #fff) 82%, var(--ngs-color-text, #0b0b0c))';
const DEUX_PI = 2 * Math.PI;
const GLISSE = 'cubic-bezier(.65, 0, .35, 1)';
const RESSORT = 'cubic-bezier(.22, 1, .36, 1)';

/** `repos` : à remplir ; `envoi` : requête en cours ; `envoye` : inscrit ; `erreur` : la requête a échoué. */
export type EtatNewsletter = 'repos' | 'envoi' | 'envoye' | 'erreur';
type Phase = 'lettre' | 'avion' | 'parti';

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Newsletter en avion de papier : le formulaire est une feuille. À l'envoi, ses coins se rabattent, elle se
 * plie en deux et devient un avion qui plane tant que la requête est en cours ; il s'envole quand le parent
 * passe `etat` à `envoye`, ou se déplie en lettre s'il passe à `erreur`. Pliage en 3D et vol en Web
 * Animations. Mouvement coupé ou réduit : la lettre laisse place au message, sans pliage.
 */
@Component({
  selector: 'ngs-newsletter-avion',
  templateUrl: './newsletter-avion.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewsletterAvionComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly libelleChamp = input('Adresse e-mail');
  readonly exemple = input('awa@exemple.sn');
  readonly action = input('S’abonner');
  readonly libelleEnvoi = input('Envoi…');
  /** Ligne sous le champ : fréquence, désinscription… */
  readonly mentions = input('');
  readonly titreMerci = input('C’est parti.');
  readonly texteMerci = input('Surveillez votre boîte : le premier numéro arrive.');
  readonly messageInvalide = input('Saisissez une adresse complète, par exemple awa@exemple.sn.');
  readonly messageErreur = input(
    'L’inscription n’est pas partie. Vérifiez la connexion, puis réessayez.',
  );
  /** État de l'envoi, à liaison bidirectionnelle `[(etat)]` : le composant pose `envoi`, le parent la suite. */
  readonly etat = model<EtatNewsletter>('repos');
  /** Durée des mouvements, en pourcentage (200 : deux fois plus lent). */
  readonly lenteur = input(100, { transform: numberAttribute });
  /** false : aucun pliage ni vol (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Adresse valide envoyée par le visiteur. */
  readonly inscription = output<string>();

  protected readonly id = 'ngs-newsletter-avion-' + compteur++;
  protected readonly phase = signal<Phase>('lettre');
  /** Vrai quand le pliage est joué : sans mouvement, la feuille reste entière. */
  protected readonly plie = signal(false);
  protected readonly invalide = signal(false);
  protected readonly alerte = computed(() => {
    if (this.invalide()) return this.messageInvalide();
    return this.etat() === 'erreur' ? this.messageErreur() : '';
  });

  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');
  private readonly lettre = viewChild.required<ElementRef<HTMLElement>>('lettre');
  private readonly contenu = viewChild.required<ElementRef<HTMLElement>>('contenu');
  private readonly feuille = viewChild.required<ElementRef<HTMLElement>>('feuille');
  private readonly avion = viewChild.required<ElementRef<HTMLElement>>('avion');
  private readonly voilure = viewChild.required<ElementRef<SVGElement>>('voilure');
  private readonly trace = viewChild.required<ElementRef<SVGPathElement>>('trace');
  private readonly merci = viewChild.required<ElementRef<HTMLElement>>('merci');

  readonly #injecteur = inject(Injector);
  /** Animations en cours : toutes annulées quand l'état change de direction. */
  #jeu: Animation[] = [];
  /** Numéro de la séquence en cours : une séquence périmée s'arrête d'elle-même. */
  #sequence = 0;
  #pliage: Promise<void> = Promise.resolve();
  #focusDansLettre = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#annuler());
    effect(() => {
      const etat = this.etat();
      untracked(() => void this.#suivre(etat));
    });
  }

  protected envoyer(evenement: Event): void {
    evenement.preventDefault();
    if (this.etat() === 'envoi') return;
    const adresse = this.champ().nativeElement.value.trim();
    const valide = MOTIF_EMAIL.test(adresse);
    this.invalide.set(!valide);
    if (!valide) {
      this.champ().nativeElement.focus();
      return;
    }
    this.#focusDansLettre = true;
    this.etat.set('envoi');
    this.inscription.emit(adresse);
  }

  async #suivre(etat: EtatNewsletter): Promise<void> {
    if (etat === 'envoi') {
      this.#pliage = this.#plier();
      return;
    }
    if (etat === 'envoye') {
      if (this.phase() === 'lettre') this.#pliage = this.#plier();
      const sequence = this.#sequence;
      await this.#pliage;
      if (sequence === this.#sequence) await this.#voler(sequence);
      return;
    }
    if (this.phase() === 'lettre') return;
    this.#annuler();
    if (etat === 'repos') this.champ().nativeElement.value = '';
    this.phase.set('lettre');
    this.#poserLettre();
  }

  #permis(): boolean {
    const lettre = this.lettre().nativeElement;
    return typeof lettre.animate === 'function' && mouvementPermis(lettre, this.animations());
  }

  #annuler(): void {
    this.#sequence++;
    for (const animation of this.#jeu) animation.cancel();
    this.#jeu = [];
  }

  #jouer(
    element: Element,
    images: Keyframe[] | PropertyIndexedKeyframes,
    options: KeyframeAnimationOptions,
  ): Promise<unknown> {
    const facteur = this.lenteur() / 100;
    const animation = element.animate(images, {
      fill: 'both',
      easing: GLISSE,
      ...options,
      duration: Number(options.duration) * facteur,
      delay: (options.delay ?? 0) * facteur,
    });
    this.#jeu.push(animation);
    // Une animation annulée rejette sa promesse : la séquence périmée s'arrête alors sans bruit.
    return animation.finished.catch(() => undefined);
  }

  /** Coins, puis pliage en deux jusqu'à la tranche, puis ouverture des ailes. */
  async #plier(): Promise<void> {
    this.#annuler();
    const sequence = this.#sequence;
    this.plie.set(this.#permis());
    if (!this.plie()) {
      this.phase.set('avion');
      return;
    }
    const lettre = this.lettre().nativeElement;
    const demi = lettre.clientHeight / 2;
    // Le rabat suit une diagonale : à 45° si la feuille est assez large, plus raide sinon.
    const retrait = Math.min(demi, lettre.clientWidth * 0.62);
    lettre.style.setProperty('--retrait', `${retrait}px`);
    lettre.style.setProperty('--demi', `${demi}px`);
    this.phase.set('avion');
    void this.#jouer(
      this.contenu().nativeElement,
      { opacity: [1, 0] },
      { duration: EFFACEMENT_MS },
    );
    const feuille = this.feuille().nativeElement;
    const axe = `${retrait}, ${demi}, 0`;
    const rabats = [...feuille.querySelectorAll('[data-rabat]')].map((rabat) =>
      this.#jouer(
        rabat,
        {
          transform: [`rotate3d(${axe}, 0deg)`, `rotate3d(${axe}, -179deg)`],
          backgroundColor: ['var(--ngs-color-surface, #fff)', ENVERS],
        },
        { duration: RABATS_MS, delay: EFFACEMENT_MS },
      ),
    );
    await Promise.all(rabats);
    if (sequence !== this.#sequence) return;
    for (const pan of feuille.querySelectorAll('[data-pan]')) {
      void this.#jouer(
        pan,
        { transform: ['rotateX(0deg)', 'rotateX(-90deg)'] },
        { duration: PLIAGE_MS },
      );
    }
    await this.#jouer(
      feuille,
      { transform: ['scale(1)', `scale(${ECHELLE_PLIEE})`] },
      { duration: PLIAGE_MS },
    );
    if (sequence !== this.#sequence) return;
    void this.#jouer(feuille, { opacity: [0, 0] }, { duration: 1 });
    void this.#jouer(this.avion().nativeElement, { opacity: [1, 1] }, { duration: 1 });
    await this.#jouer(
      this.voilure().nativeElement,
      { transform: ['scaleY(0)', 'scaleY(1)'] },
      { duration: OUVERTURE_MS, easing: RESSORT },
    );
    if (sequence !== this.#sequence) return;
    void this.#jouer(
      this.voilure().nativeElement,
      { transform: ['none', 'translateY(-10px) rotate(-3deg)', 'none'] },
      { duration: FLOTTEMENT_MS, iterations: Infinity, easing: 'ease-in-out' },
    );
  }

  /** L'avion prend de l'élan, fait une boucle et sort par le haut à droite, sa traînée derrière lui. */
  async #voler(sequence: number): Promise<void> {
    if (!this.#permis()) {
      this.#finir();
      return;
    }
    const lettre = this.lettre().nativeElement;
    const trace = this.trace().nativeElement;
    const k = Math.min(1, lettre.clientWidth / LARGEUR_REFERENCE);
    const n = (valeur: number): string => (valeur * k).toFixed(1);
    const sortieX = (lettre.ownerDocument.defaultView?.innerWidth ?? lettre.clientWidth) * 0.75;
    trace.setAttribute(
      'd',
      `M0 0c${n(-70)} ${n(26)} ${n(-120)} ${n(60)} ${n(-40)} ${n(84)}` +
        `c${n(120)} ${n(36)} ${n(300)} ${n(-10)} ${n(280)} ${n(-130)}` +
        `c${n(-16)} ${n(-96)} ${n(-150)} ${n(-86)} ${n(-140)} ${n(8)}` +
        `c${n(10)} ${n(90)} ${n(180)} ${n(70)} ${sortieX.toFixed(1)} ${(-lettre.clientHeight - 260).toFixed(1)}`,
    );
    const total = trace.getTotalLength();
    void this.#jouer(this.avion().nativeElement, this.#trajectoire(trace, total), {
      duration: VOL_MS,
      easing: 'cubic-bezier(.5, 0, .75, .6)',
    });
    trace.style.strokeDasharray = `${total}`;
    void this.#jouer(
      trace,
      [
        { strokeDashoffset: total, opacity: 0.5 },
        { strokeDashoffset: 0, opacity: 0 },
      ],
      { duration: VOL_MS, easing: 'cubic-bezier(.5, 0, .75, .6)' },
    );
    await this.#jouer(lettre, { opacity: [1, 1] }, { duration: VOL_MS * PART_MESSAGE });
    if (sequence !== this.#sequence) return;
    this.#finir();
    [...this.merci().nativeElement.children].forEach((ligne, i) => {
      void this.#jouer(
        ligne,
        { opacity: [0, 1], transform: ['translateY(60%) rotate(2deg)', 'none'] },
        { duration: 620, delay: i * 90, easing: RESSORT },
      );
    });
  }

  /** Positions le long du tracé ; l'angle suit la tangente, sans saut quand il passe par un tour complet. */
  #trajectoire(trace: SVGPathElement, total: number): Keyframe[] {
    let angle = 0;
    return Array.from({ length: ECHANTILLONS + 1 }, (_, i) => {
      const part = i / ECHANTILLONS;
      const ici = trace.getPointAtLength(part * total);
      const suivant = trace.getPointAtLength(Math.min(total, part * total + 2));
      if (i > 0 && i < ECHANTILLONS) {
        const brut = Math.atan2(suivant.y - ici.y, suivant.x - ici.x);
        const ecart = brut - angle;
        angle += ecart - Math.round(ecart / DEUX_PI) * DEUX_PI;
      }
      return {
        opacity: 1,
        transform: `translate(${ici.x.toFixed(1)}px, ${ici.y.toFixed(1)}px) rotate(${angle.toFixed(3)}rad) scale(${(1 - part * 0.35).toFixed(3)})`,
      };
    });
  }

  #finir(): void {
    this.phase.set('parti');
    if (this.#focusDansLettre) {
      // Une fois affiché seulement : un élément masqué ne reçoit pas le focus.
      afterNextRender(() => this.merci().nativeElement.focus({ preventScroll: true }), {
        injector: this.#injecteur,
      });
    }
    this.#focusDansLettre = false;
  }

  /** Retour à la lettre : elle se repose à plat. */
  #poserLettre(): void {
    if (!this.#permis()) return;
    void this.#jouer(
      this.lettre().nativeElement,
      { opacity: [0, 1], transform: ['rotateX(-70deg) scale(.6)', 'none'] },
      { duration: 560, easing: RESSORT, fill: 'backwards' },
    );
  }
}
