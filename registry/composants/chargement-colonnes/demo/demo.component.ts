import { Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { ChargementColonnesComponent } from '../chargement-colonnes.component';

/** Scène de l'aperçu : l'entrée du site d'un festival fictif. L'avancement est simulé (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ChargementColonnesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-chargement-colonnes
        data-hote
        [valeur]="valeur()"
        libelle="Les musiciens s’accordent"
        [colonnes]="contexte.nombre('colonnes', 5)"
        [animations]="contexte.animations()"
      >
        <div class="affiche">
          <p class="nom">Nuits claires</p>
          <button type="button" class="rejouer" (click)="lancer()">Rejouer le chargement</button>
        </div>
      </ngs-chargement-colonnes>
    </div>
  `,
  styles: `
    .affiche {
      display: grid;
      align-content: center;
      justify-items: center;
      gap: 2rem;
      min-height: 34rem;
      padding: 2rem;
      background: var(--color-ngs-surface-alt);
      text-align: center;
    }
    .nom {
      margin: 0;
      font-size: clamp(3.5rem, 15vw, 13rem);
      font-weight: 720;
      line-height: 0.92;
      letter-spacing: -0.06em;
    }
    .rejouer {
      min-height: 3.25rem;
      padding: 0 1.75rem;
      border: 0;
      border-radius: var(--radius-ngs);
      background: var(--color-ngs-action);
      color: var(--color-ngs-on-action);
      font: inherit;
      font-size: 1.0625rem;
      font-weight: 600;
      cursor: pointer;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly valeur = signal(0);
  #minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const battement = creerBattement(5200);
    effect(() => {
      battement();
      untracked(() => this.lancer());
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#minuterie));
  }

  protected lancer(): void {
    clearTimeout(this.#minuterie);
    this.valeur.set(this.contexte.animations() ? 0 : 100);
    const suite = [18, 37, 52, 78, 91, 100];
    const avancer = (): void => {
      const suivant = suite.shift();
      if (suivant === undefined) return;
      this.valeur.set(suivant);
      this.#minuterie = setTimeout(avancer, 380);
    };
    if (this.contexte.animations()) this.#minuterie = setTimeout(avancer, 700);
  }
}
