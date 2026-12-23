import { Component, DOCUMENT, DestroyRef, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import {
  ChampPhrase,
  EtatFormulairePhrase,
  FormulairePhraseComponent,
  ValeursPhrase,
} from '../formulaire-phrase.component';

const REPONSE_MS = 1200;
/** Temps laissé au message avant que la phrase revienne : on peut réessayer sans recharger. */
const RETOUR_MS = 5200;
const PHRASE: readonly (string | ChampPhrase)[] = [
  'Bonjour, je m’appelle',
  { nom: 'prenom', libelle: 'votre prénom', exemple: 'Awa', saisieAuto: 'given-name' },
  'et je voudrais commander',
  {
    nom: 'besoin',
    libelle: 'ce que vous commandez',
    exemple: 'un gâteau',
    options: ['un gâteau', 'une pièce montée', 'le pain d’une fête'],
  },
  'pour',
  { nom: 'personnes', libelle: 'le nombre de personnes', exemple: 'douze' },
  'personnes. Répondez-moi à',
  {
    nom: 'email',
    libelle: 'votre e-mail',
    exemple: 'awa@exemple.sn',
    type: 'email',
    saisieAuto: 'email',
  },
  '.',
];
const REMPLI: ValeursPhrase = {
  prenom: 'Khady',
  besoin: 'une pièce montée',
  personnes: 'quarante',
  email: 'khady@exemple.sn',
};
/** Dans une case : la phrase vide, remplie, envolée, puis on recommence. */
const CYCLE: readonly { etat: EtatFormulairePhrase; valeurs: ValeursPhrase }[] = [
  { etat: 'repos', valeurs: {} },
  { etat: 'repos', valeurs: REMPLI },
  { etat: 'envoye', valeurs: REMPLI },
];

/** Scène de l'aperçu : les commandes d'un fournil fictif. La réponse est simulée, rien n'est envoyé. */
@Component({
  selector: 'ngs-demo',
  imports: [FormulairePhraseComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-formulaire-phrase
        data-hote
        titre="Une commande pour une fête ?"
        merci="C’est noté. On vous répond avant demain midi."
        action="Envoyer ma demande"
        [phrase]="phrase"
        [(valeurs)]="valeurs"
        [(etat)]="etat"
        [cadence]="contexte.nombre('cadence', 45)"
        [animations]="contexte.animations()"
        (envoi)="repondre()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly phrase = PHRASE;
  protected readonly contexte = inject(ApercuService);
  protected readonly valeurs = signal<ValeursPhrase>({});
  protected readonly etat = signal<EtatFormulairePhrase>('repos');
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #minuterie: number | undefined;

  constructor() {
    const battement = creerBattement(3200);
    effect(() => {
      const etape = CYCLE[battement() % CYCLE.length];
      if (!etape) return;
      this.valeurs.set(etape.valeurs);
      this.etat.set(etape.etat);
    });
    inject(DestroyRef).onDestroy(() => this.#fenetre?.clearTimeout(this.#minuterie));
  }

  protected repondre(): void {
    this.#minuterie = this.#fenetre?.setTimeout(() => {
      this.etat.set('envoye');
      this.#minuterie = this.#fenetre?.setTimeout(() => {
        this.valeurs.set({});
        this.etat.set('repos');
      }, RETOUR_MS);
    }, REPONSE_MS);
  }
}
