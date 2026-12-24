import { Component, ElementRef, effect, inject, untracked, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { InfobulleDefinitionComponent } from '../infobulle-definition.component';

/** Scène de l'aperçu : une phrase d'un manuel de céramique fictif. Dans une case, les mots s'ouvrent seuls (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [InfobulleDefinitionComponent],
  template: `
    <div class="piece">
      <p #phrase class="phrase">
        On trempe la pièce
        <ngs-infobulle-definition
          data-hote
          class="mot"
          definition="Cuite une première fois, sans émail : poreuse et solide."
          [animations]="contexte.animations()"
          >biscuitée</ngs-infobulle-definition
        >
        dans un bain de
        <ngs-infobulle-definition
          class="mot"
          definition="Argile très liquide, qui colore ou colle deux morceaux."
          [animations]="contexte.animations()"
          >barbotine</ngs-infobulle-definition
        >.
      </p>
    </div>
  `,
  styles: `
    .phrase {
      max-width: 17ch;
      margin: 7rem auto 4rem;
      font-size: clamp(2rem, 7vw, 3.75rem);
      font-weight: 620;
      line-height: 1.16;
      letter-spacing: -0.04em;
    }
    .mot {
      display: inline-block;
      width: auto;
      container-type: normal;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  private readonly phrase = viewChild.required<ElementRef<HTMLElement>>('phrase');

  constructor() {
    const battement = creerBattement(1500);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2, 3].map((tour) => ({ apres: 1500, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    const mots = [...this.phrase().nativeElement.querySelectorAll('button')].map(
      (mot) => mot.parentElement,
    );
    const vise = [-1, 0, 1][tour % 3];
    mots.forEach((mot, rang) =>
      mot?.dispatchEvent(new PointerEvent(rang === vise ? 'pointerenter' : 'pointerleave')),
    );
  }
}
