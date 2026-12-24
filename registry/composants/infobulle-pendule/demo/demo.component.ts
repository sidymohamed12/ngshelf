import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { InfobullePenduleComponent } from '../infobulle-pendule.component';

/** Scène de l'aperçu : l'état d'un brouillon fictif. Dans une case, un pointeur simulé va et vient (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [InfobullePenduleComponent],
  template: `
    <div class="piece">
      <div class="place">
        <ngs-infobulle-pendule
          #bulle
          data-hote
          texte="Enregistré il y a deux minutes"
          [balancement]="contexte.nombre('balancement', 100)"
          [animations]="contexte.animations()"
        >
          <button type="button" class="bouton">Brouillon du discours</button>
        </ngs-infobulle-pendule>
      </div>
    </div>
  `,
  styles: `
    .place {
      width: 100%;
      padding-top: 5rem;
    }
    .bouton {
      min-height: 3.5rem;
      padding-inline: 2rem;
      border: 1.5px solid var(--ngs-color-text-muted);
      border-radius: var(--ngs-radius);
      background: transparent;
      color: inherit;
      font: 600 1.125rem / 1.5 var(--ngs-font-family);
      cursor: pointer;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  private readonly bulle = viewChild.required<unknown, ElementRef<HTMLElement>>('bulle', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(90);
    effect(() => {
      const pas = battement() % 60;
      const cible = this.bulle().nativeElement.firstElementChild;
      if (!battement() || !cible) return;
      const { left, width } = cible.getBoundingClientRect();
      const type = { 1: 'pointerenter', 52: 'pointerleave' }[pas] ?? 'pointermove';
      const clientX = left + width * (0.5 + 0.45 * Math.sin(pas * 0.42));
      cible.dispatchEvent(new PointerEvent(type, { clientX, pointerType: 'mouse' }));
    });
  }
}
