import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { ErreurMareeComponent, LienErreur } from '../erreur-maree.component';

/** Scène de l'aperçu : la page introuvable d'une compagnie de ferries fictive. Dans une case, l'eau est remuée seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [ErreurMareeComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-erreur-maree
        #page
        data-hote
        marque="Traversée"
        titre="Cette page a pris le large"
        texte="L’adresse a changé, ou elle n’a jamais existé. Le quai, lui, n’a pas bougé."
        [liens]="liens"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly liens: readonly LienErreur[] = [
    { libelle: 'Revenir à l’accueil', href: '#accueil' },
    { libelle: 'Voir les horaires', href: '#horaires' },
  ];
  private readonly page = viewChild.required<unknown, ElementRef<HTMLElement>>('page', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(1100);
    effect(() => {
      const tour = battement();
      if (tour) this.#remuer(0.2 + ((tour * 0.31) % 0.6));
    });
  }

  #remuer(part: number): void {
    const main = this.page().nativeElement.querySelector('main');
    const bassin = main?.firstElementChild?.getBoundingClientRect();
    if (!bassin) return;
    const clientX = bassin.left + bassin.width * part;
    const milieu = bassin.top + bassin.height / 2;
    for (const clientY of [milieu - 60, milieu])
      main?.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY }));
    main?.dispatchEvent(new PointerEvent('pointerleave'));
  }
}
