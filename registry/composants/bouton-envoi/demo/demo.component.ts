import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { BoutonEnvoiComponent, EtatEnvoi } from '../bouton-envoi.component';

/** Scène de l'aperçu : une demande fictive, acceptée puis refusée une fois sur deux. Dans une case, l'envoi se joue seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [BoutonEnvoiComponent],
  template: `
    <div class="piece">
      <ngs-bouton-envoi
        data-hote
        class="bouton"
        [etat]="etat()"
        (envoyer)="envoyer()"
        [animations]="contexte.animations()"
        >Envoyer la demande</ngs-bouton-envoi
      >
    </div>
  `,
  styles: `
    .bouton {
      width: auto;
      container-type: normal;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly etat = signal<EtatEnvoi>('repos');
  #essais = 0;
  #minuteries: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    const suite: readonly EtatEnvoi[] = ['repos', 'envoi', 'fait', 'repos', 'envoi', 'echec'];
    const battement = creerBattement(1500);
    effect(() => this.etat.set(suite[battement() % suite.length] ?? 'repos'));
    jouerUneFois([{ apres: 1200, faire: () => this.envoyer() }], () => undefined);
    inject(DestroyRef).onDestroy(() => this.#minuteries.forEach(clearTimeout));
  }

  protected envoyer(): void {
    const resultat: EtatEnvoi = this.#essais++ % 2 ? 'echec' : 'fait';
    this.#minuteries.forEach(clearTimeout);
    this.etat.set('envoi');
    this.#minuteries = [setTimeout(() => this.etat.set(resultat), 1800)];
    if (resultat === 'fait') this.#minuteries.push(setTimeout(() => this.etat.set('repos'), 4200));
  }
}
