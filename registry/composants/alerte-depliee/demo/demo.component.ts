import { Component, computed, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { AlerteDeplieeComponent, GenreAlerte } from '../alerte-depliee.component';

/** Scène de l'aperçu : les horaires d'un commerce fictif. Dans une case, l'alerte vient et repart seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [AlerteDeplieeComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-alerte-depliee
          data-hote
          [genre]="genre()"
          [titre]="messages[genre()].titre"
          [texte]="messages[genre()].texte"
          [(visible)]="visible"
          [animations]="contexte.animations()"
        />
        <button type="button" class="montrer" (click)="visible.set(!visible())">
          {{ visible() ? 'Masquer l’alerte' : 'Montrer l’alerte' }}
        </button>
      </div>
    </div>
  `,
  styles: `
    .scene {
      display: grid;
      align-content: start;
      justify-items: start;
      gap: 1rem;
      width: min(100%, 32rem);
      min-height: 11rem;
    }
    .montrer {
      min-height: 2.75rem;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      font-size: 1.0625rem;
      text-decoration: underline;
      text-underline-offset: 0.25em;
      cursor: pointer;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly messages: Readonly<Record<GenreAlerte, { titre: string; texte: string }>> = {
    info: {
      titre: 'Fermé lundi 14 juillet',
      texte: 'Les commandes passées dimanche partiront mardi matin.',
    },
    succes: {
      titre: 'Horaires enregistrés',
      texte: 'Ils sont visibles sur votre page dès maintenant.',
    },
    danger: {
      titre: 'Le paiement a été refusé',
      texte: 'Vérifiez la date de la carte, puis réessayez.',
    },
  };
  protected readonly genre = computed(() =>
    this.contexte.choix<GenreAlerte>('genre', ['info', 'succes', 'danger'], 'info'),
  );
  protected readonly visible = signal(true);

  constructor() {
    const battement = creerBattement(1900);
    effect(() => this.visible.set(battement() % 2 === 0));
    jouerUneFois(
      [false, true].map((visible) => ({ apres: 1300, faire: () => this.visible.set(visible) })),
      () => this.visible.set(true),
    );
  }
}
