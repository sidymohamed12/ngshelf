import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { NotificationPile, PileNotificationsComponent } from '../pile-notifications.component';

const MODELES: readonly Omit<NotificationPile, 'id'>[] = [
  {
    titre: 'Commande expédiée',
    texte: 'Votre colis part ce soir. Livraison prévue jeudi.',
    heure: 'À l’instant',
    trace: 'M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9',
  },
  {
    titre: 'Awa a répondu',
    texte: '« Parfait pour moi, on garde la deuxième version. »',
    heure: 'Il y a 4 min',
    trace: 'M4 5h16v11H9l-5 4z',
  },
  {
    titre: 'Paiement refusé',
    texte: 'La carte de l’abonnement a expiré.',
    heure: 'Il y a 12 min',
    ton: 'danger',
    trace: 'M3 6h18v12H3zM3 10h18',
  },
  {
    titre: 'Réunion déplacée',
    texte: 'Le point du lundi passe à 10 h 30.',
    heure: 'Il y a 1 h',
    trace: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  },
];
const MAXIMUM = 4;
/** Dépliée, la pile doit tenir dans la case. */
const MAXIMUM_CASE = 3;

/** Scène de l'aperçu : les notifications d'une boutique. Dans une case, il en arrive toutes seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [PileNotificationsComponent],
  template: `
    <div class="piece">
      <div class="scene">
        <ngs-pile-notifications
          data-hote
          [(notifications)]="notifications"
          [visibles]="contexte.nombre('visibles', 3)"
          [depliee]="contexte.choix('depliee', etats, 'non') === 'oui' || montree()"
          [animations]="contexte.animations()"
        />
      </div>
      @if (!contexte.vignette()) {
        <button class="ajouter" type="button" (click)="ajouter()">Envoyer une notification</button>
      }
    </div>
  `,
  styles: `
    .scene {
      width: 100%;
      min-height: 24rem;
    }
    .ajouter {
      min-height: 2.75rem;
      padding-inline: 1.25rem;
      border: 0;
      border-radius: var(--ngs-radius);
      background: var(--ngs-color-action);
      color: var(--ngs-color-on-action);
      font: 500 1rem / 1.5 var(--ngs-font-family);
      cursor: pointer;
    }
    .ajouter:focus-visible {
      outline: 2px solid var(--ngs-color-action);
      outline-offset: 2px;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly etats = ['non', 'oui'] as const;
  protected readonly montree = signal(false);
  protected readonly notifications = signal<readonly NotificationPile[]>(
    MODELES.slice(0, 3).map((modele, id) => ({ ...modele, id })),
  );
  #suivante = MODELES.length - 1;

  constructor() {
    const battement = creerBattement(1500);
    effect(() => {
      const temps = battement() % 4;
      if (battement() === 0) return;
      untracked(() => {
        if (temps === 1) this.ajouter();
        this.montree.set(temps === 2 || temps === 3);
      });
    });
  }

  protected ajouter(): void {
    const id = this.#suivante++;
    const modele = MODELES[id % MODELES.length];
    if (!modele) return;
    this.notifications.update((liste) =>
      [{ ...modele, id, heure: 'À l’instant' }, ...liste].slice(
        0,
        this.contexte.vignette() ? MAXIMUM_CASE : MAXIMUM,
      ),
    );
  }
}
