import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';

export interface TemoignageSurligne {
  readonly citation: string;
  /** Passage de la citation à surligner, recopié à l'identique. */
  readonly surligne?: string;
  readonly nom: string;
  readonly role: string;
  readonly portrait: string;
}

interface MotCite {
  readonly texte: string;
  /** Espace qui suit le mot, s'il y en a une. */
  readonly suite: string;
  readonly delai: number;
}

let compteur = 0;

const RETARD_PAR_MOT_MS = 22;
/** Le feutre part quand la phrase est presque posée, puis avance à vitesse constante. */
const ATTENTE_FEUTRE_MS = 260;
const FEUTRE_PAR_SIGNE_MS = 17;
const PART_VISIBLE = 0.35;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/** Coupe aux espaces ordinaires seulement : l'espace insécable garde sa ponctuation. */
function couper(texte: string): { texte: string; suite: string }[] {
  return (texte.match(/[^ \n]+[ \n]*/g) ?? []).map((mot) => {
    const net = mot.trimEnd();
    return { texte: net, suite: net === mot ? '' : ' ' };
  });
}

function preparer(temoignage: TemoignageSurligne) {
  const { citation, surligne = '' } = temoignage;
  const debut = surligne ? citation.indexOf(surligne) : -1;
  const coupes =
    debut < 0
      ? [citation, '', '']
      : [citation.slice(0, debut), surligne, citation.slice(debut + surligne.length)];
  const [avant = [], marque = [], apres = []] = coupes.map(couper);
  const poses = (mots: typeof avant, rang: number): MotCite[] =>
    mots.map((mot, i) => ({ ...mot, delai: (rang + i) * RETARD_PAR_MOT_MS }));
  const total = avant.length + marque.length + apres.length;
  const depart = total * RETARD_PAR_MOT_MS + ATTENTE_FEUTRE_MS;
  let signes = 0;
  return {
    ...temoignage,
    avant: poses(avant, 0),
    marque: poses(marque, avant.length).map((mot) => {
      const encre = depart + (signes + mot.texte.length / 2) * FEUTRE_PAR_SIGNE_MS;
      signes += mot.texte.length + 1;
      return { ...mot, encre };
    }),
    apres: poses(apres, avant.length + marque.length),
    depart,
    duree: signes * FEUTRE_PAR_SIGNE_MS,
  };
}

/**
 * Témoignages en très grand : les mots se posent un à un, puis un feutre passe sur la phrase qui compte et
 * retourne sa couleur, ligne après ligne. On change de client par les portraits, qui sont de vrais boutons.
 * Toutes les citations occupent la même place : la page ne saute pas. Mouvement coupé ou réduit : la
 * citation est déjà surlignée.
 */
@Component({
  selector: 'ngs-temoignages-surligneur',
  templateUrl: './temoignages-surligneur.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemoignagesSurligneurComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly temoignages = input.required<readonly TemoignageSurligne[]>();
  /** Rang du témoignage montré, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-temoignages-surligneur-' + compteur++;
  protected readonly citations = computed(() => this.temoignages().map(preparer));
  /** Vrai tant que le bloc attend, hors de l'écran, sa première entrée. */
  protected readonly attente = signal(false);

  constructor() {
    const hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      if (!mouvementPermis(hote, this.animations())) return;
      const vue = new IntersectionObserver(
        (entrees) => {
          const visible = entrees.at(-1)?.isIntersecting ?? true;
          this.attente.set(!visible);
          if (visible) vue.disconnect();
        },
        { threshold: PART_VISIBLE },
      );
      vue.observe(hote.firstElementChild ?? hote);
      destroyRef.onDestroy(() => vue.disconnect());
    });
  }
}
