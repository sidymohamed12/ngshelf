import { Component, DOCUMENT, DestroyRef, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { EtatNewsletter, NewsletterAvionComponent } from '../newsletter-avion.component';

const REPONSE_MS = 2200;
/** Temps laissé au message avant que la lettre revienne : on peut réessayer sans recharger. */
const RETOUR_MS = 5200;
/** Dans une case : la lettre, le pliage, l'envol, puis on recommence. */
const CYCLE: readonly EtatNewsletter[] = ['repos', 'envoi', 'envoye', 'envoye'];

/**
 * Scène de l'aperçu : la lettre d'un fournil fictif. La réponse du serveur est simulée, rien n'est envoyé. Sur la
 * fiche, le pliage est joué une fois à l'arrivée, puis la lettre attend une adresse.
 */
@Component({
  selector: 'ngs-demo',
  imports: [NewsletterAvionComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-newsletter-avion
        data-hote
        titre="Une lettre par mois, écrite au fournil."
        texte="Une recette, un levain, une rencontre. Jamais de publicité."
        mentions="Désinscription en un clic, au bas de chaque lettre."
        [(etat)]="etat"
        [lenteur]="contexte.nombre('lenteur', 100)"
        [animations]="contexte.animations()"
        (inscription)="repondre()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly etat = signal<EtatNewsletter>('repos');
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #minuterie: number | undefined;

  constructor() {
    const battement = creerBattement(REPONSE_MS);
    effect(() => this.etat.set(CYCLE[battement() % CYCLE.length] ?? 'repos'));
    jouerUneFois(
      [
        { apres: 900, faire: () => this.etat.set('envoi') },
        { apres: REPONSE_MS, faire: () => this.etat.set('envoye') },
        { apres: RETOUR_MS, faire: () => this.etat.set('repos') },
      ],
      () => this.etat.set('repos'),
    );
    inject(DestroyRef).onDestroy(() => this.#fenetre?.clearTimeout(this.#minuterie));
  }

  protected repondre(): void {
    this.#minuterie = this.#fenetre?.setTimeout(() => {
      this.etat.set('envoye');
      this.#minuterie = this.#fenetre?.setTimeout(() => this.etat.set('repos'), RETOUR_MS);
    }, REPONSE_MS);
  }
}
