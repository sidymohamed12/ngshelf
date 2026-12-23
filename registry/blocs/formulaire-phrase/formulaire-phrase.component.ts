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
/** Ponctuation collée au champ qui la précède : elle ne passe jamais seule à la ligne. */
const MOTIF_SUITE = /^[.,;:!?…)»]+/;
const PART_VISIBLE = 0.25;
const ENVOL_MS = 520;
const TAILLE_MIN = 3;

export interface ChampPhrase {
  /** Clé de la valeur dans l'objet envoyé. */
  readonly nom: string;
  /** Nom du champ pour les lecteurs d'écran et le message d'erreur : « votre prénom ». */
  readonly libelle: string;
  /** Texte montré tant que le champ est vide. */
  readonly exemple: string;
  readonly type?: 'text' | 'email' | 'tel';
  /** Une liste de choix à la place de la saisie. */
  readonly options?: readonly string[];
  /** Valeur d'`autocomplete` : `given-name`, `email`… */
  readonly saisieAuto?: string;
  readonly facultatif?: boolean;
}

/** `repos` : à remplir ; `envoi` : requête en cours ; `envoye` : reçu ; `erreur` : la requête a échoué. */
export type EtatFormulairePhrase = 'repos' | 'envoi' | 'envoye' | 'erreur';
export type ValeursPhrase = Readonly<Record<string, string>>;

interface Morceau {
  readonly texte: string;
  readonly champ: ChampPhrase | null;
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Formulaire en une phrase : le visiteur complète un texte écrit en grand, les champs s'élargissent avec ce
 * qu'il tape. À l'entrée dans l'écran, les mots se posent un à un et les traits à remplir se dessinent. Une
 * fois la demande reçue (le parent passe `etat` à `envoye`), les mots s'envolent et la réponse prend leur
 * place. Vrais champs de formulaire, vraies étiquettes. Mouvement coupé ou réduit : tout est en place.
 */
@Component({
  selector: 'ngs-formulaire-phrase',
  templateUrl: './formulaire-phrase.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormulairePhraseComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  /** La phrase, dans l'ordre : du texte et des champs. */
  readonly phrase = input.required<readonly (string | ChampPhrase)[]>();
  readonly action = input('Envoyer');
  readonly libelleEnvoi = input('Envoi…');
  readonly merci = input('Merci, votre message est arrivé.');
  readonly messageErreur = input(
    'Le message n’est pas parti. Vérifiez la connexion, puis réessayez.',
  );
  /** Valeurs par nom de champ, à liaison bidirectionnelle `[(valeurs)]`. */
  readonly valeurs = model<ValeursPhrase>({});
  /** État de l'envoi, à liaison bidirectionnelle `[(etat)]` : le composant pose `envoi`, le parent la suite. */
  readonly etat = model<EtatFormulairePhrase>('repos');
  /** Écart entre deux mots, en millisecondes. */
  readonly cadence = input(45, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Valeurs complètes, quand tous les champs obligatoires sont remplis. */
  readonly envoi = output<ValeursPhrase>();

  protected readonly id = 'ngs-formulaire-phrase-' + compteur++;
  /** Vrai tant que la phrase attend d'entrer dans l'écran ; faux avant le premier rendu : lisible sans script. */
  protected readonly attend = signal(false);
  /** Vrai une fois la phrase envolée : la réponse est affichée. */
  protected readonly recu = signal(false);
  readonly #tente = signal(false);

  protected readonly morceaux = computed(() => this.#decouper());
  protected readonly manquants = computed<ReadonlySet<string>>(() => {
    if (!this.#tente()) return new Set();
    const valeurs = this.valeurs();
    return new Set(
      this.#champs()
        .filter((c) => !this.#rempli(c, valeurs))
        .map((c) => c.nom),
    );
  });
  protected readonly alerte = computed(() => {
    const manquants = this.#champs().filter((c) => this.manquants().has(c.nom));
    if (manquants.length)
      return `Il reste à compléter : ${manquants.map((c) => c.libelle).join(', ')}.`;
    return this.etat() === 'erreur' ? this.messageErreur() : '';
  });

  readonly #champs = computed(() =>
    this.phrase().filter((element): element is ChampPhrase => typeof element !== 'string'),
  );
  private readonly formulaire = viewChild.required<ElementRef<HTMLFormElement>>('formulaire');
  private readonly reponse = viewChild.required<ElementRef<HTMLElement>>('reponse');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #destroyRef = inject(DestroyRef);
  readonly #injecteur = inject(Injector);
  #envol: Animation[] = [];
  #focusDansPhrase = false;

  constructor() {
    this.#destroyRef.onDestroy(() => this.#annuler());
    afterNextRender(() => this.#attendreEntree());
    effect(() => {
      const etat = this.etat();
      untracked(() => void this.#suivre(etat));
    });
  }

  protected taille(champ: ChampPhrase): number {
    return Math.max(TAILLE_MIN, (this.valeurs()[champ.nom] || champ.exemple).length);
  }

  protected saisir(champ: ChampPhrase, evenement: Event): void {
    const { value } = evenement.target as HTMLInputElement | HTMLSelectElement;
    this.valeurs.update((valeurs) => ({ ...valeurs, [champ.nom]: value }));
  }

  protected envoyer(evenement: Event): void {
    evenement.preventDefault();
    if (this.etat() === 'envoi') return;
    this.#tente.set(true);
    const premier = this.#champs().find((c) => this.manquants().has(c.nom));
    if (premier) {
      const element = this.formulaire().nativeElement.elements.namedItem(premier.nom);
      if (element instanceof HTMLElement) element.focus();
      return;
    }
    this.#focusDansPhrase = true;
    this.etat.set('envoi');
    this.envoi.emit(this.valeurs());
  }

  #rempli(champ: ChampPhrase, valeurs: ValeursPhrase): boolean {
    const valeur = (valeurs[champ.nom] ?? '').trim();
    if (valeur === '') return champ.facultatif ?? false;
    return champ.type !== 'email' || MOTIF_EMAIL.test(valeur);
  }

  #decouper(): readonly Morceau[] {
    const morceaux: { texte: string; champ: ChampPhrase | null }[] = [];
    for (const element of this.phrase()) {
      if (typeof element !== 'string') {
        morceaux.push({ texte: '', champ: element });
        continue;
      }
      let texte = element.trim();
      const suite = MOTIF_SUITE.exec(texte)?.[0] ?? '';
      const dernier = morceaux.at(-1);
      if (suite && dernier?.champ) {
        dernier.texte = suite;
        texte = texte.slice(suite.length).trim();
      }
      for (const mot of texte.split(/[ \n]+/)) if (mot) morceaux.push({ texte: mot, champ: null });
    }
    return morceaux;
  }

  #permis(): boolean {
    return mouvementPermis(this.#hote.nativeElement, this.animations());
  }

  #attendreEntree(): void {
    if (typeof IntersectionObserver === 'undefined' || !this.#permis()) return;
    this.attend.set(true);
    const observateur = new IntersectionObserver(
      (entrees) => {
        if (!entrees.some((entree) => entree.isIntersecting)) return;
        this.attend.set(false);
        observateur.disconnect();
      },
      { threshold: PART_VISIBLE },
    );
    // Une image plus tard : la position de départ est peinte avant que les mots se posent.
    const image = requestAnimationFrame(() => observateur.observe(this.#hote.nativeElement));
    this.#destroyRef.onDestroy(() => {
      cancelAnimationFrame(image);
      observateur.disconnect();
    });
  }

  async #suivre(etat: EtatFormulairePhrase): Promise<void> {
    this.#annuler();
    if (etat !== 'envoye') {
      if (this.recu() && etat === 'repos') {
        this.valeurs.set({});
        this.#tente.set(false);
      }
      this.recu.set(false);
      return;
    }
    const mots = [...this.formulaire().nativeElement.querySelectorAll<HTMLElement>('[data-mot]')];
    if (this.#permis() && typeof mots[0]?.animate === 'function') {
      const envol = mots.map((mot, i) =>
        mot.animate(
          {
            opacity: [1, 0],
            transform: ['none', `translateY(-1.6em) rotate(${i % 2 ? 9 : -9}deg)`],
          },
          {
            duration: ENVOL_MS,
            delay: (i * this.cadence()) / 2,
            easing: 'cubic-bezier(.6, 0, .9, .4)',
            fill: 'both',
          },
        ),
      );
      this.#envol = envol;
      await Promise.all(envol.map((a) => a.finished)).catch(() => undefined);
      // Un autre état est arrivé pendant l'envol : c'est lui qui décide de la suite.
      if (this.#envol !== envol) return;
    }
    this.recu.set(true);
    if (this.#focusDansPhrase) {
      // Une fois affichée seulement : un élément masqué ne reçoit pas le focus.
      afterNextRender(() => this.reponse().nativeElement.focus({ preventScroll: true }), {
        injector: this.#injecteur,
      });
    }
    this.#focusDansPhrase = false;
  }

  #annuler(): void {
    const envol = this.#envol;
    this.#envol = [];
    for (const animation of envol) animation.cancel();
  }
}
