import {
  Component,
  ElementRef,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import {
  FormulaireConversationComponent,
  QuestionConversation,
} from '../formulaire-conversation.component';

const QUESTIONS: readonly QuestionConversation[] = [
  { cle: 'nom', question: 'Comment vous appelez-vous ?', exemple: 'Awa Ndiaye' },
  {
    cle: 'lieu',
    question: 'Qu’est-ce qu’on construit ?',
    genre: 'choix',
    choix: ['Une maison', 'Une extension', 'Un abri de jardin', 'Je ne sais pas encore'],
  },
  { cle: 'courriel', question: 'Où vous répondre ?', genre: 'email', exemple: 'awa@exemple.sn' },
  {
    cle: 'note',
    question: 'Autre chose à savoir ?',
    genre: 'long',
    exemple: 'Le terrain est en pente…',
    facultative: true,
  },
];
const REPONSES = ['Awa Ndiaye', '', 'awa@exemple.sn', 'Le terrain est en pente.'];

/** Scène de l'aperçu : la demande de devis d'un charpentier fictif. Rien n'est envoyé. Dans une case, le formulaire se remplit seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FormulaireConversationComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      @for (tour of [tour()]; track tour) {
        <ngs-formulaire-conversation
          #formulaire
          data-hote
          titre="Votre projet, en une minute"
          action="Demander un devis"
          merci="C’est noté. Réponse sous deux jours."
          [questions]="questions"
          [animations]="contexte.animations()"
        />
      }
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly questions = QUESTIONS;
  /** Change à chaque boucle : le formulaire repart à neuf. */
  protected readonly tour = signal(0);
  private readonly formulaire = viewChild<unknown, ElementRef<HTMLElement>>('formulaire', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(850);
    effect(() => {
      const pas = battement() % 14;
      if (!battement()) return;
      untracked(() => this.#jouer(pas));
    });
  }

  /** Une réponse, puis « Continuer », et ainsi de suite. */
  #jouer(pas: number): void {
    if (pas === 0) {
      this.tour.update((tour) => tour + 1);
      return;
    }
    const formulaire = this.formulaire()?.nativeElement.querySelector('form');
    const champ = formulaire?.querySelector<HTMLInputElement>('[data-ici] [data-cible]');
    if (pas % 2 === 0) {
      formulaire?.requestSubmit();
    } else if (champ?.type === 'radio') {
      champ.click();
    } else if (champ && 'value' in champ) {
      champ.value = REPONSES[(pas - 1) / 2] ?? '';
      champ.dispatchEvent(new Event('input'));
    }
  }
}
