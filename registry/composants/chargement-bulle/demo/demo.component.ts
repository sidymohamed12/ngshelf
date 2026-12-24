import { Component, computed, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ChargementBulleComponent } from '../chargement-bulle.component';

const VALEURS = [8, 34, 41, 78, 100, 100] as const;
const PAS_MS = 1200;

/** Scène de l'aperçu : l'envoi de photos fictif, qui avance par à-coups. Rien n'est envoyé. */
@Component({
  selector: 'ngs-demo',
  imports: [ChargementBulleComponent],
  template: `
    <div class="piece">
      <ngs-chargement-bulle
        data-hote
        libelle="Envoi de 12 photos"
        termine="Tout est en ligne"
        [valeur]="valeur()"
        [animations]="contexte.animations()"
      />
      @if (!contexte.vignette()) {
        <button type="button" class="relancer" (click)="avancer()">
          {{ rang() < 4 ? 'Avancer' : 'Recommencer' }}
        </button>
      }
    </div>
  `,
  styles: `
    .relancer {
      min-height: 2.75rem;
      margin-top: 2rem;
      padding-inline: 1.25rem;
      border: 1.5px solid var(--ngs-color-text-muted);
      border-radius: var(--ngs-radius);
      background: transparent;
      color: inherit;
      font: 500 1rem / 1.5 var(--ngs-font-family);
      cursor: pointer;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly rang = signal(1);
  protected readonly valeur = computed(() => VALEURS[this.rang()] ?? 0);

  constructor() {
    const battement = creerBattement(PAS_MS);
    effect(() => {
      if (battement()) this.rang.set(battement() % VALEURS.length);
    });
    jouerUneFois(
      [2, 3, 4].map((rang) => ({ apres: PAS_MS, faire: () => this.rang.set(rang) })),
      () => undefined,
    );
  }

  protected avancer(): void {
    this.rang.update((rang) => (rang < 4 ? rang + 1 : 0));
  }
}
