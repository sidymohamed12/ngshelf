import {
  DOCUMENT,
  DestroyRef,
  Component,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ORIGINE_APERCUS, chargerApercu } from '@core/apercu/origine-apercus';
import { VignettesService } from '@core/apercu/vignettes.service';
import { TEXTES } from '@core/i18n/textes.fr';
import { MotionService } from '@core/motion/motion.service';
import { ThemeService } from '@core/theme/theme.service';
import { lireMessageVersSite, messageReglages, vientDeLApercu } from '@shared/apercu/protocole';
import { ecrireRechercheApercu } from '@shared/apercu/reglages-url';
import { ValeursContrat } from '@shared/livraison/livraison';
import { ApercuCase } from '@shared/models/taxonomie.model';
import { IconeComponent } from '../icone/icone.component';
import { SqueletteComponent } from '../squelette/squelette.component';
import { NomIcone } from '../icone/icones';

/** Design de l'aperçu quand la ressource n'en met aucun en avant. */
const DESIGN_APERCU_PAR_DEFAUT = 'planche';

export type EtatVignette = 'veille' | 'chargement' | 'pret' | 'erreur';

/** Largeur à laquelle l'aperçu est rendu avant d'être réduit pour tenir dans la case. */
export const LARGEUR_NOMINALE_PX = 520;
/** Attente après l'entrée dans le viewport : une case survolée en plein défilement ne charge rien. */
export const DELAI_DEMARRAGE_MS = 300;
/** Sans `ngs-pret` après ce délai, la vignette abandonne et garde son icône. */
export const DELAI_VIGNETTE_MS = 10_000;
const MARGE_VIEWPORT = '120px 0px';

/** Adresse de l'aperçu d'une case : mode clair ou sombre du site, animations coupées si le système le demande. */
export function urlVignette(options: {
  readonly slug: string;
  readonly design?: string;
  readonly mode: 'clair' | 'sombre';
  readonly animations: boolean;
}): string {
  const recherche = new URLSearchParams();
  ecrireRechercheApercu(
    {
      design: options.design,
      mode: options.mode,
      animations: options.animations,
      reglages: {},
      vignette: true,
    },
    recherche,
  );
  return `/apercu/${options.slug}?${recherche.toString()}`;
}

/** Dimensions de l'iframe, échelle d'affichage et décalage (haut-gauche) de l'aperçu dans la zone. */
export interface DimensionsVignette {
  readonly largeur: number;
  readonly hauteur: number;
  readonly echelle: number;
  readonly gauche: number;
  readonly haut: number;
}

/**
 * Dimensions de l'iframe et échelle d'affichage dans la zone `largeur × hauteur` (de rapport commun à toutes
 * les cases, ADR 0026). Avec une taille de rendu déclarée (ADR 0023), l'aperçu la garde et rétrécit pour tenir
 * en entier, centré (« contain », rien n'est coupé). Sans elle, il garde sa largeur de test et remplit la zone.
 */
export function dimensionsVignette(
  largeur: number,
  hauteur: number,
  reference?: ApercuCase,
): DimensionsVignette {
  if (largeur <= 0 || hauteur <= 0)
    return { largeur: 0, hauteur: 0, echelle: 1, gauche: 0, haut: 0 };
  if (reference) {
    const echelle = Math.min(largeur / reference.largeur, hauteur / reference.hauteur);
    return {
      largeur: reference.largeur,
      hauteur: reference.hauteur,
      echelle,
      gauche: Math.round((largeur - reference.largeur * echelle) / 2),
      haut: Math.round((hauteur - reference.hauteur * echelle) / 2),
    };
  }
  const largeurIframe = Math.max(largeur, LARGEUR_NOMINALE_PX);
  const echelle = largeur / largeurIframe;
  return { largeur: largeurIframe, hauteur: hauteur / echelle, echelle, gauche: 0, haut: 0 };
}

interface NavigatorAvecConnexion extends Navigator {
  readonly connection?: { readonly saveData?: boolean };
}

let compteur = 0;

/**
 * Aperçu vivant d'une case de la planche (ADR 0015) : une iframe `sandbox="allow-scripts"` vers
 * `/apercu/<slug>?vignette=1`, comme celle de la fiche, calée sur la case. Elle n'existe que quand la case
 * est visible (300 ms, jamais pendant un défilement rapide), dans la limite de places de `VignettesService`,
 * et reste en réserve quand la case sort du viewport une fois prête (ADR 0030). Pendant l'attente, un squelette ; avec « économie de données »
 * ou après un échec, l'icône de la ressource (repli).
 *
 * `interactif` (planche, ADR 0017) : l'aperçu est manipulable (clic, glisser, saisie, survol) ; la molette et le
 * clavier restent à la page jusqu'à ce que le visiteur prenne la main (clic dans l'aperçu ou bouton « Manipuler
 * l'aperçu », seul arrêt de tabulation ajouté). Échap, un clic ailleurs ou un Tab hors de l'aperçu la rendent.
 * Sans `interactif` (vitrines d'accueil), l'aperçu reste décoratif, sans pointeur ni focus.
 */
@Component({
  selector: 'app-apercu-vignette',
  imports: [IconeComponent, SqueletteComponent],
  templateUrl: './apercu-vignette.component.html',
  host: {
    class: 'ngs-vignette',
    '[class]': 'classeDesign()',
    '[style.--apercu-fond]': "reglages()?.['--ngs-color-surface']",
    '[class.ngs-vignette--interactif]': 'interactif()',
    '[class.ngs-vignette--actif]': 'manipule()',
    '[attr.data-etat]': 'etat()',
  },
})
export class ApercuVignetteComponent {
  readonly slug = input.required<string>();
  readonly titre = input.required<string>();
  readonly icone = input.required<NomIcone>();
  /** Design mis en avant par la ressource ; absent = Planche. */
  readonly design = input<string>();
  /**
   * Valeurs des 12 tokens poussées à l'aperçu prêt par `ngs-reglages` (ADR 0010), sans recharger l'iframe :
   * l'habillage de l'accueil et les témoins du contrat. Absentes, l'aperçu garde le design de l'adresse.
   */
  readonly reglages = input<ValeursContrat>();
  /** Taille de rendu de la ressource (meta.json) : l'aperçu la garde et rétrécit pour tenir en entier, centré dans la zone de la case. */
  readonly apercuCase = input<ApercuCase>();
  /** Faux : les animations de la ressource sont coupées (interrupteur « Animations » de À propos). Le mouvement réduit les coupe toujours. */
  readonly animations = input(true);
  /** Vrai : aperçu manipulable avec son bouton « Manipuler l'aperçu » ; faux : décor sans interaction. */
  readonly interactif = input(false);

  protected readonly etat = signal<EtatVignette>('veille');
  protected readonly textes = TEXTES.vignette;
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #document = inject(DOCUMENT);
  readonly #vignettes = inject(VignettesService);
  readonly #origine = inject(ORIGINE_APERCUS);
  readonly #mode = inject(ThemeService).mode;
  readonly #mouvementReduit = inject(MotionService).mouvementReduit;
  readonly #destroyRef = inject(DestroyRef);
  readonly #id = `vignette-${compteur++}`;
  /** Vrai quand l'aperçu a la main (annoncé par l'aperçu lui-même : le focus est dans l'iframe). */
  protected readonly manipule = signal(false);
  private readonly iframe = viewChild<ElementRef<HTMLIFrameElement>>('cadre');
  private readonly declencheur = viewChild<ElementRef<HTMLButtonElement>>('declencheur');

  readonly #visible = signal(false);
  readonly #economie = signal(false);
  readonly #disponible = signal({ largeur: 0, hauteur: 0 });
  /** Place accordée et délai de démarrage écoulé : l'iframe peut exister. */
  protected readonly actif = signal(false);
  #minuteurDemarrage: ReturnType<typeof setTimeout> | undefined;
  #minuteurEchec: ReturnType<typeof setTimeout> | undefined;
  #urlChargee = '';

  /**
   * Repli : l'icône de la ressource ne s'affiche que si l'aperçu ne viendra pas (échec, délai dépassé,
   * « économie de données »). Tant qu'il est attendu (case hors écran, démarrage, chargement), un squelette.
   */
  protected readonly repli = computed(() => this.etat() === 'erreur' || this.#economie());
  protected readonly dimensions = computed(() =>
    dimensionsVignette(this.#disponible().largeur, this.#disponible().hauteur, this.apercuCase()),
  );
  /** Design de l'aperçu : fixe, derrière l'aperçu mis à l'échelle, le fond de sa page (ADR 0026). */
  protected readonly classeDesign = computed(
    () => `ngs-vignette--${this.design() ?? DESIGN_APERCU_PAR_DEFAUT}`,
  );
  protected readonly url = computed(() =>
    urlVignette({
      slug: this.slug(),
      design: this.design(),
      mode: this.#mode(),
      animations: this.animations() && !this.#mouvementReduit(),
    }),
  );
  protected readonly titreIframe = computed(() =>
    this.interactif()
      ? this.textes.iframeInteractif(this.titre())
      : this.textes.iframe(this.titre()),
  );
  protected readonly nomBouton = computed(() => this.textes.manipulerPour(this.titre()));
  protected readonly annonce = computed(() => (this.manipule() ? this.textes.actifAnnonce : ''));

  constructor() {
    afterNextRender(() => {
      const fenetre = this.#document.defaultView;
      this.#economie.set(
        (fenetre?.navigator as NavigatorAvecConnexion | undefined)?.connection?.saveData === true,
      );
      this.#observerVisibilite();
      this.#observerTaille();
      this.#ecouter();
    });
    // Visibilité, économie de données et places libérées : décident de l'existence de l'iframe.
    effect(() => {
      this.#vignettes.liberations();
      const voulue = this.#visible() && !this.#economie();
      untracked(() => this.#arbitrer(voulue));
    });
    // L'adresse change (mode du site) : l'iframe se recharge.
    afterRenderEffect(() => this.#charger());
    // L'aperçu est prêt, ou les réglages changent : on les lui envoie.
    afterRenderEffect(() => this.#pousserReglages());
    this.#destroyRef.onDestroy(() => this.#liberer());
  }

  #arbitrer(voulue: boolean): void {
    if (!voulue) {
      if (this.#peutResterEnReserve())
        this.#vignettes.mettreEnReserve(this.#id, () => this.#liberer());
      else this.#liberer();
      return;
    }
    if (this.actif()) {
      this.#vignettes.reserver(this.#id);
      return;
    }
    // Après un échec, la place rendue relance cet arbitrage : la case garde son icône tant qu'elle reste à
    // l'écran. En sortir remet l'état à « veille », et y revenir réessaie.
    if (this.etat() === 'erreur') return;
    if (this.#minuteurDemarrage !== undefined) return;
    this.#minuteurDemarrage = setTimeout(() => {
      this.#minuteurDemarrage = undefined;
      if (this.#visible() && this.#vignettes.reserver(this.#id)) this.actif.set(true);
    }, DELAI_DEMARRAGE_MS);
  }

  /** Un aperçu qui a la main est arrêté : hors écran, il garderait le clavier et la molette. */
  #peutResterEnReserve(): boolean {
    return this.actif() && this.etat() === 'pret' && !this.manipule() && !this.#economie();
  }

  #liberer(): void {
    clearTimeout(this.#minuteurDemarrage);
    clearTimeout(this.#minuteurEchec);
    this.#minuteurDemarrage = undefined;
    this.#urlChargee = '';
    this.actif.set(false);
    this.manipule.set(false);
    this.etat.set('veille');
    this.#vignettes.liberer(this.#id);
  }

  #charger(): void {
    const iframe = this.iframe()?.nativeElement;
    const url = this.url();
    if (!iframe || !this.actif() || url === this.#urlChargee) return;
    // En réserve, inutile de recharger pour un changement de mode : la case repartira de zéro à son retour.
    if (!untracked(this.#visible)) {
      this.#liberer();
      return;
    }
    this.#urlChargee = url;
    this.manipule.set(false);
    this.etat.set('chargement');
    clearTimeout(this.#minuteurEchec);
    this.#minuteurEchec = setTimeout(() => this.#echouer(), DELAI_VIGNETTE_MS);
    chargerApercu(iframe, this.#origine, url);
  }

  #pousserReglages(): void {
    const vars = this.reglages();
    const fenetre = this.iframe()?.nativeElement.contentWindow;
    if (!vars || !fenetre || this.etat() !== 'pret') return;
    // Origine opaque : '*' est le seul targetOrigin possible, rien de secret n'est envoyé.
    fenetre.postMessage(
      messageReglages({
        vars,
        mode: this.#mode(),
        animations: this.animations() && !this.#mouvementReduit(),
      }),
      this.#origine ?? '*',
    );
  }

  /** Bouton « Manipuler l'aperçu » : donne le focus à l'iframe, qui prend alors la main et le dit au site. */
  protected manipuler(): void {
    this.iframe()?.nativeElement.focus();
  }

  #echouer(): void {
    if (this.etat() !== 'chargement') return;
    this.#liberer();
    this.etat.set('erreur');
  }

  #observerVisibilite(): void {
    const Observateur = this.#document.defaultView?.IntersectionObserver;
    if (!Observateur) {
      this.#visible.set(true);
      return;
    }
    const observateur = new Observateur(
      ([entree]) => this.#visible.set(entree?.isIntersecting ?? false),
      { rootMargin: MARGE_VIEWPORT },
    );
    observateur.observe(this.#hote.nativeElement);
    this.#destroyRef.onDestroy(() => observateur.disconnect());
  }

  #observerTaille(): void {
    const Observateur = this.#document.defaultView?.ResizeObserver;
    if (!Observateur) return;
    const hote = this.#hote.nativeElement;
    const observateur = new Observateur(() =>
      this.#disponible.set({ largeur: hote.clientWidth, hauteur: hote.clientHeight }),
    );
    observateur.observe(hote);
    this.#destroyRef.onDestroy(() => observateur.disconnect());
  }

  #ecouter(): void {
    const fenetre = this.#document.defaultView;
    if (!fenetre) return;
    const surMessage = (evenement: MessageEvent<unknown>): void => {
      const cible = this.iframe()?.nativeElement.contentWindow;
      if (!vientDeLApercu(evenement, cible, this.#origine)) return;
      const message = lireMessageVersSite(evenement.data);
      if (message?.type === 'ngs-pret') {
        clearTimeout(this.#minuteurEchec);
        this.etat.set('pret');
      } else if (message?.type === 'ngs-manipulation' && this.interactif()) {
        this.manipule.set(message.actif);
        // Échap dans l'aperçu : le focus revient au bouton, pour ne pas le laisser dans un document qui l'a rendu.
        if (message.echap) this.declencheur()?.nativeElement.focus();
      }
    };
    fenetre.addEventListener('message', surMessage);
    this.#destroyRef.onDestroy(() => fenetre.removeEventListener('message', surMessage));
  }
}
