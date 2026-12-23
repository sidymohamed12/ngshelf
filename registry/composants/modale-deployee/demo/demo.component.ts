import { Component, effect, inject, input, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { ModaleDeployeeComponent } from '../modale-deployee.component';

/** Scène de l'aperçu : inviter quelqu'un dans une équipe fictive. Le formulaire n'envoie rien. */
@Component({
  selector: 'ngs-demo',
  imports: [ModaleDeployeeComponent],
  template: `
    <div class="piece">
      <ngs-modale-deployee
        data-hote
        libelle="Inviter quelqu’un"
        titre="Inviter dans l’équipe"
        [duree]="contexte.nombre('duree', 480)"
        [(ouverte)]="ouverte"
        [animations]="contexte.animations()"
      >
        <p class="texte">
          La personne reçoit un lien valable sept jours. Elle ne voit que les projets que vous
          partagez.
        </p>
        <label class="champ"
          >Adresse e-mail<input type="email" placeholder="awa@exemple.sn"
        /></label>
        <button type="button" class="envoyer" (click)="ouverte.set(false)">
          Envoyer l’invitation
        </button>
      </ngs-modale-deployee>
    </div>
  `,
  styles: `
    .texte {
      margin: 0;
    }
    .champ {
      display: grid;
      gap: 0.375rem;
      margin-top: 1.25rem;
      font-weight: 600;
    }
    .champ input {
      min-height: 3rem;
      padding-inline: 0.875rem;
      border: 1.5px solid var(--ngs-color-text-muted);
      border-radius: var(--ngs-radius);
      background: transparent;
      color: inherit;
      font: inherit;
      font-weight: 400;
    }
    .envoyer {
      width: 100%;
      min-height: 3rem;
      margin-top: 1rem;
      border: 0;
      border-radius: var(--ngs-radius);
      background: var(--ngs-color-action);
      color: var(--ngs-color-on-action);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly ouverte = signal(false);

  constructor() {
    const battement = creerBattement(2000);
    effect(() => this.ouverte.set(battement() % 2 === 1));
  }
}
