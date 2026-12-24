import { Component, ElementRef, effect, inject, input, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { FormulairePaquetComponent, QuestionPaquet } from '../formulaire-paquet.component';

/** Scène de l'aperçu : la réservation d'une auberge fictive. Dans une case, les cartes se suivent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FormulairePaquetComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-formulaire-paquet
        #paquet
        data-hote
        titre="Garder une table"
        texte="Trois questions, puis on s’occupe du reste."
        merci="À samedi, alors"
        [questions]="questions"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly questions: readonly QuestionPaquet[] = [
    {
      cle: 'combien',
      question: 'Vous serez combien ?',
      choix: ['Deux', 'Trois', 'Quatre', 'Plus'],
    },
    {
      cle: 'service',
      question: 'À quel service ?',
      aide: 'La cuisine ferme à 22 h.',
      choix: ['19 h', '20 h', '21 h'],
    },
    { cle: 'nom', question: 'À quel nom ?', aide: 'Un prénom suffit.' },
  ];
  private readonly paquet = viewChild.required<unknown, ElementRef<HTMLElement>>('paquet', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(1500);
    effect(() => {
      const tour = battement();
      if (tour) this.#avancer((tour - 1) % 4);
    });
    jouerUneFois(
      [0, 1].map((rang) => ({ apres: 1400, faire: () => this.#avancer(rang) })),
      () => undefined,
    );
  }

  /** Répond à la question de ce rang, ou revient au début. */
  #avancer(rang: number): void {
    const carte =
      this.paquet().nativeElement.querySelectorAll<HTMLElement>('[tabindex="-1"]')[rang];
    const champ = carte?.querySelector<HTMLInputElement>('input');
    if (rang < 2) return carte?.querySelectorAll<HTMLElement>('[aria-pressed]')[1]?.click();
    if (rang > 2) return carte?.querySelector('button')?.click();
    if (champ) champ.value = 'Awa';
    carte?.querySelector<HTMLElement>('[type="submit"]')?.click();
  }
}
