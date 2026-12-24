import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { FaqMessagesComponent, QuestionMessage } from '../faq-messages.component';

/** Scène de l'aperçu : un loueur de vélos fictif. Dans une case, les questions se posent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FaqMessagesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-faq-messages
        data-hote
        titre="Demandez-nous"
        texte="Une vraie personne a écrit ces réponses, entre deux chambres à air."
        [questions]="questions"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly questions: readonly QuestionMessage[] = [
    {
      question: 'Je peux rendre le vélo ailleurs ?',
      reponse: 'Oui, dans nos trois boutiques. Prévenez-nous la veille et le retour est gratuit.',
    },
    {
      question: 'Et s’il pleut ?',
      reponse:
        'On décale la location sans frais jusqu’à l’heure du départ. Les capes sont prêtées.',
    },
    {
      question: 'Vous avez des vélos d’enfant ?',
      reponse: 'De 14 à 24 pouces, avec le casque. Les moins de cinq ans vont en remorque.',
    },
    {
      question: 'Une crevaison, je fais quoi ?',
      reponse:
        'Vous appelez. On vient dans un rayon de vingt kilomètres, avec une roue de rechange.',
    },
  ];
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(2900);
    effect(() => this.actif.set(battement() % this.questions.length));
    jouerUneFois(
      [1, 2].map((rang) => ({ apres: 2300, faire: () => this.actif.set(rang) })),
      () => undefined,
    );
  }
}
