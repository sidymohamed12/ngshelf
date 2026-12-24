import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  model,
  output,
  signal,
  viewChildren,
} from '@angular/core';

export type ModeAcces = 'connexion' | 'inscription';

export interface Identifiants {
  readonly nom: string;
  readonly email: string;
  readonly motDePasse: string;
}

let compteur = 0;

const ADRESSE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LONGUEUR_MINIMALE = 8;

type NomChamp = 'nom' | 'email' | 'motDePasse';

const FORMULAIRES = [
  {
    mode: 'connexion' as const,
    titre: 'Content de vous revoir',
    action: 'Se connecter',
    champs: ['email', 'motDePasse'] as readonly NomChamp[],
    question: 'Pas encore de compte ?',
    autre: 'Créer un compte',
  },
  {
    mode: 'inscription' as const,
    titre: 'Créer votre compte',
    action: 'Créer mon compte',
    champs: ['nom', 'email', 'motDePasse'] as readonly NomChamp[],
    question: 'Déjà un compte ?',
    autre: 'Se connecter',
  },
];

const LIBELLES: Readonly<Record<NomChamp, string>> = {
  nom: 'Votre nom',
  email: 'Adresse e-mail',
  motDePasse: 'Mot de passe',
};

/**
 * Page de connexion et d'inscription. Elle vérifie les champs et vous les donne : l'appel au serveur est à vous.
 * Mouvement coupé ou réduit : les formulaires se remplacent d'un coup.
 */
@Component({
  selector: 'ngs-connexion-volets',
  templateUrl: './connexion-volets.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConnexionVoletsComponent {
  readonly marque = input.required<string>();
  readonly image = input.required<string>();
  readonly accroche = input('');
  /** Formulaire affiché, à liaison bidirectionnelle `[(mode)]`. */
  readonly mode = model<ModeAcces>('connexion');
  readonly lienOubli = input('/mot-de-passe');
  readonly occupe = input(false, { transform: booleanAttribute });
  readonly erreurServeur = input('');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  readonly connexion = output<Identifiants>();
  readonly inscription = output<Identifiants>();

  protected readonly id = 'ngs-connexion-volets-' + compteur++;
  protected readonly formulaires = FORMULAIRES;
  protected readonly libelles = LIBELLES;
  protected readonly visible = signal(false);
  protected readonly erreurs = signal<Readonly<Partial<Record<NomChamp, string>>>>({});
  /** Formulaire qui joue sa sortie. */
  protected readonly sorti = signal<ModeAcces | null>(null);
  readonly #injecteur = inject(Injector);
  private readonly pages = viewChildren<ElementRef<HTMLFormElement>>('page');

  protected etatDe(mode: ModeAcces): 'ici' | 'sorti' | 'attente' {
    if (mode === this.mode()) return 'ici';
    return mode === this.sorti() ? 'sorti' : 'attente';
  }

  protected typeDe(champ: NomChamp): string {
    if (champ === 'motDePasse') return this.visible() ? 'text' : 'password';
    return champ === 'email' ? 'email' : 'text';
  }

  protected completion(champ: NomChamp, mode: ModeAcces): string {
    if (champ === 'nom') return 'name';
    if (champ === 'email') return 'email';
    return mode === 'connexion' ? 'current-password' : 'new-password';
  }

  protected changer(): void {
    const avant = this.mode();
    this.sorti.set(avant);
    this.erreurs.set({});
    this.visible.set(false);
    this.mode.set(avant === 'connexion' ? 'inscription' : 'connexion');
    this.#viser(0);
  }

  protected envoyer(evenement: Event, mode: ModeAcces, champs: readonly NomChamp[]): void {
    evenement.preventDefault();
    if (this.occupe()) return;
    const donnees = new FormData(evenement.currentTarget as HTMLFormElement);
    const lire = (champ: NomChamp): string => String(donnees.get(champ) ?? '');
    const valeurs: Identifiants = {
      nom: lire('nom').trim(),
      email: lire('email').trim(),
      motDePasse: lire('motDePasse'),
    };
    const erreurs = this.#verifier(valeurs, mode, champs);
    this.erreurs.set(erreurs);
    const premiere = champs.findIndex((champ) => erreurs[champ]);
    if (premiere >= 0) return this.#viser(premiere);
    if (mode === 'connexion') this.connexion.emit(valeurs);
    else this.inscription.emit(valeurs);
  }

  #verifier(
    valeurs: Identifiants,
    mode: ModeAcces,
    champs: readonly NomChamp[],
  ): Partial<Record<NomChamp, string>> {
    const erreurs: Partial<Record<NomChamp, string>> = {};
    if (champs.includes('nom') && !valeurs.nom) erreurs.nom = 'Écrivez votre nom.';
    if (!ADRESSE.test(valeurs.email)) {
      erreurs.email = 'Écrivez une adresse complète, comme nom@exemple.fr.';
    }
    if (!valeurs.motDePasse) erreurs.motDePasse = 'Écrivez votre mot de passe.';
    else if (mode === 'inscription' && valeurs.motDePasse.length < LONGUEUR_MINIMALE) {
      erreurs.motDePasse = `Choisissez au moins ${LONGUEUR_MINIMALE} caractères.`;
    }
    return erreurs;
  }

  /** Le focus attend le rendu : le formulaire visé n'est plus inerte. */
  #viser(rang: number): void {
    const viser = (): void => {
      const page = this.pages().find(({ nativeElement }) => !nativeElement.hasAttribute('inert'));
      page?.nativeElement.querySelectorAll('input')[rang]?.focus({ preventScroll: true });
    };
    afterNextRender(viser, { injector: this.#injecteur });
  }
}
