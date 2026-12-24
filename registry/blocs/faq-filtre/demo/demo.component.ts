import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { FaqFiltreComponent, QuestionFiltre } from '../faq-filtre.component';

/** Scène de l'aperçu : les questions d'un camping fictif. Dans une case, la recherche s'écrit seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FaqFiltreComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-faq-filtre
        data-hote
        titre="Avant de planter la tente"
        [questions]="questions"
        [(recherche)]="recherche"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly questions: readonly QuestionFiltre[] = [
    {
      question: 'Peut-on faire un feu ?',
      reponse: 'Oui, dans les cercles de pierres, sauf en août. Le bois est fourni.',
    },
    { question: 'Les chiens sont-ils admis ?', reponse: 'Oui, en laisse près de la rivière.' },
    {
      question: 'Où garer la voiture ?',
      reponse: 'À l’entrée. On prête des chariots pour les bagages.',
    },
    {
      question: 'Y a-t-il de l’eau chaude ?',
      reponse: 'De 7 h à 22 h, chauffée au bois elle aussi.',
    },
    { question: 'Et s’il pleut ?', reponse: 'La grange reste ouverte, avec des jeux et un poêle.' },
  ];
  protected readonly recherche = signal('');

  constructor() {
    const battement = creerBattement(1300);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3].map((tour) => ({ apres: 1300, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    this.recherche.set(['', 'bois', 'chien', ''][tour % 4] ?? '');
  }
}
