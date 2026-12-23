import { Component, DOCUMENT, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { CodeVerificationComponent, type EtatCode } from '../code-verification.component';

const CODE = '24681357';
const REPONSE_MS = 1500;
const RETOUR_MS = 3600;
/** Dans une case, en battements après le dernier chiffre : contrôle, code juste, puis on recommence. */
const CONTROLE = 5;
const VALIDE = 7;

/** Scène de l'aperçu : un seul code est bon, la réponse du serveur est simulée (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [CodeVerificationComponent],
  template: `
    <div class="piece">
      <ngs-code-verification
        data-hote
        label="Code reçu par SMS"
        [aide]="aide()"
        [longueur]="longueur()"
        [(code)]="code"
        [(etat)]="etat"
        [animations]="contexte.animations()"
        (complet)="verifier($event)"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly longueur = computed(() => this.contexte.nombre('longueur', 6));
  protected readonly aide = computed(() => `Essayez ${this.#bon()}, ou un code faux.`);
  protected readonly code = signal('');
  protected readonly etat = signal<EtatCode>('saisie');
  readonly #bon = computed(() => CODE.slice(0, this.longueur()));
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #minuterie: number | undefined;

  constructor() {
    const battement = creerBattement(380);
    effect(() => {
      if (battement() === 0) return;
      const taille = this.longueur();
      const temps = battement() % (taille + CONTROLE + VALIDE);
      this.code.set(CODE.slice(0, Math.min(temps, taille)));
      if (temps <= taille) this.etat.set('saisie');
      else this.etat.set(temps <= taille + CONTROLE ? 'verification' : 'valide');
    });
    jouerUneFois(
      [
        { apres: 900, faire: () => this.code.set(this.#bon()) },
        { apres: 900, faire: () => this.etat.set('verification') },
        { apres: REPONSE_MS, faire: () => this.etat.set('valide') },
        { apres: RETOUR_MS, faire: () => this.#vider() },
      ],
      () => this.#vider(),
    );
    inject(DestroyRef).onDestroy(() => this.#fenetre?.clearTimeout(this.#minuterie));
  }

  protected verifier(code: string): void {
    this.etat.set('verification');
    this.#minuterie = this.#fenetre?.setTimeout(() => {
      const juste = code === this.#bon();
      this.etat.set(juste ? 'valide' : 'erreur');
      if (juste) this.#minuterie = this.#fenetre?.setTimeout(() => this.#vider(), RETOUR_MS);
    }, REPONSE_MS);
  }

  #vider(): void {
    this.code.set('');
    this.etat.set('saisie');
  }
}
