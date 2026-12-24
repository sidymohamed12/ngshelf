import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { FaqClasseurComponent, QuestionClasseur } from '../faq-classeur.component';

const QUESTIONS: readonly QuestionClasseur[] = [
  {
    question: 'Faut-il déjà savoir coudre ?',
    reponse:
      'Non. Le premier samedi sert à enfiler la machine et à rater une couture droite. Tout le monde repart avec un sac, même tordu.',
  },
  {
    question: 'Le tissu est-il compris ?',
    reponse:
      'Oui, pour les trois premières séances. Ensuite, vous venez avec le vôtre ou vous piochez dans nos chutes, au poids.',
  },
  {
    question: 'Que se passe-t-il si je manque un cours ?',
    reponse:
      'Vous le rattrapez le mercredi soir, sans supplément. Prévenez-nous la veille pour qu’une machine vous attende.',
  },
  {
    question: 'Puis-je venir avec un enfant ?',
    reponse:
      'Dès dix ans, assis à côté de vous et sur sa propre machine. L’heure est à moitié prix.',
  },
  {
    question: 'Réparez-vous aussi les vêtements ?',
    reponse:
      'Le vendredi, oui. Un ourlet se fait dans la journée ; une fermeture ou une doublure demandent la semaine.',
  },
];
/** Dossiers ouverts tour à tour dans une case. */
const TOUR = [0, 2, 3, 1] as const;

/** Scène de l'aperçu : un atelier de couture fictif. */
@Component({
  selector: 'ngs-demo',
  imports: [FaqClasseurComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-faq-classeur
        #classeur
        data-hote
        titre="Avant le premier point."
        texte="Les cinq questions qu’on nous pose à l’accueil de l’atelier, et ce qu’on y répond."
        [questions]="questions"
        [(ouvert)]="ouvert"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly questions = QUESTIONS;
  protected readonly ouvert = signal(0);

  constructor() {
    const battement = creerBattement(2200);
    effect(() => this.ouvert.set(TOUR[battement() % TOUR.length] ?? 0));
  }
}
