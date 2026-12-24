import { Component, ElementRef, effect, inject, input, untracked, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { ChampRecu, FormulaireRecuComponent } from '../formulaire-recu.component';

/** Scène de l'aperçu : les paniers d'un marché fictif. Rien n'est envoyé. Dans une case, le formulaire se remplit seul (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [FormulaireRecuComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-formulaire-recu
        #formulaire
        data-hote
        titre="Votre panier de samedi"
        texte="On le prépare vendredi soir, vous passez le prendre quand vous voulez."
        enseigne="La Halle aux herbes"
        [champs]="champs"
        action="Garder mon panier"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly champs: readonly ChampRecu[] = [
    { nom: 'prenom', libelle: 'Votre prénom', autocomplete: 'given-name' },
    { nom: 'taille', libelle: 'Le panier', choix: ['Pour deux', 'Pour quatre', 'Pour la tablée'] },
    { nom: 'mot', libelle: 'Ce que vous n’aimez pas' },
  ];
  private readonly formulaire = viewChild.required<unknown, ElementRef<HTMLElement>>('formulaire', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(950);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3, 4].map((tour) => ({ apres: 950, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    const hote = this.formulaire().nativeElement;
    const rang = (tour - 1) % 6;
    const champ = hote.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')[
      rang
    ];
    if (champ) {
      champ.value = ['Awa', 'Pour quatre', 'Le céleri'][rang] ?? '';
      champ.dispatchEvent(new Event(champ.tagName === 'SELECT' ? 'change' : 'input'));
    }
    if (rang === 3) hote.querySelector('form')?.requestSubmit();
  }
}
