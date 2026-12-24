import { Component, ElementRef, effect, inject, input, signal, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ListeRatureeComponent } from '../liste-raturee.component';

const TACHES = [
  'Couper l’eau et le gaz',
  'Arroser le citronnier, et laisser une note à la voisine pour le reste des plantes',
  'Vider le réfrigérateur',
  'Prendre les passeports',
];

/** Scène de l'aperçu : la liste d'un départ en vacances. Dans une case, les tâches se cochent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ListeRatureeComponent],
  template: `
    <div class="piece">
      <ngs-liste-raturee
        #liste
        data-hote
        legende="Avant de partir"
        fini="Tout est fait, bon voyage"
        [taches]="taches"
        [(cochees)]="cochees"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly taches = TACHES;
  protected readonly cochees = signal<readonly number[]>([0]);
  private readonly liste = viewChild.required('liste', { read: ElementRef<HTMLElement> });

  constructor() {
    const battement = creerBattement(900);
    effect(() => {
      const pas = battement() % (TACHES.length + 3);
      if (!battement()) return;
      if (pas === 0) this.cochees.set([]);
      this.liste().nativeElement.querySelectorAll('input')[pas - 1]?.click();
    });
    jouerUneFois([{ apres: 900, faire: () => this.cochees.set([0, 1]) }], () => undefined);
  }
}
