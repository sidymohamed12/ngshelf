import { Component, ElementRef, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { NotificationAnnulerComponent } from '../notification-annuler.component';

/** Scène de l'aperçu : la corbeille d'un album photo fictif. Dans une case, le message vient et repart seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NotificationAnnulerComponent],
  template: `
    <div class="piece">
      <div class="page">
        <button type="button" class="bouton" (click)="visible.set(true)">Supprimer la photo</button>
        <ngs-notification-annuler
          #message
          data-hote
          class="message"
          texte="Photo supprimée"
          [duree]="contexte.nombre('duree', 6)"
          [(visible)]="visible"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .page {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      width: 100%;
      justify-items: center;
      gap: 5rem;
      overflow: hidden;
      padding: 4rem 0.5rem 1.5rem;
    }
    .bouton {
      min-height: 3.25rem;
      padding: 0 1.5rem;
      border: 1px solid var(--color-ngs-text);
      border-radius: var(--radius-ngs);
      background: none;
      color: var(--color-ngs-text);
      font: inherit;
      font-size: 1.0625rem;
      font-weight: 600;
      cursor: pointer;
    }
    .message {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      justify-items: center;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly visible = signal(false);
  private readonly message = viewChild.required<unknown, ElementRef<HTMLElement>>('message', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(1500);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1].map((tour) => ({ apres: 1500, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    if (tour % 4 === 1) this.visible.set(true);
    if (tour % 4 === 2) this.message().nativeElement.querySelector('button')?.click();
  }
}
