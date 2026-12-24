import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { LienApercu, LiensApercuComponent } from '../liens-apercu.component';

/** Scène de l'aperçu : les chantiers d'un atelier fictif. Dans une case, le pointeur est simulé (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [LiensApercuComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-liens-apercu
        #liste
        data-hote
        libelle="Nos chantiers"
        [liens]="liens"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly liens: readonly LienApercu[] = [
    ['Maison du lac', 'Rénovation, 2025'],
    ['Refuge des crêtes', 'Extension, 2025'],
    ['La grange basse', 'Charpente, 2024'],
    ['Cabane du gué', 'Neuf, 2024'],
  ].map(([libelle, note], rang) => ({
    libelle: libelle ?? '',
    note,
    href: '#chantier',
    image: imagesDemo('liens-apercu')[rang]?.src ?? '',
  }));
  private readonly liste = viewChild.required<unknown, ElementRef<HTMLElement>>('liste', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(1300);
    effect(() => {
      const rang = battement();
      if (rang) this.#viser((rang - 1) % 5);
    });
    jouerUneFois(
      [0, 1, 2, 4].map((rang) => ({ apres: 1000, faire: () => this.#viser(rang) })),
      () => this.#viser(4),
    );
  }

  /** Pointeur simulé ; le rang qui suit le dernier lien quitte la liste. */
  #viser(rang: number): void {
    const hote = this.liste().nativeElement;
    const lien = hote.querySelectorAll('a')[rang];
    const nav = hote.querySelector('nav');
    if (!lien) return void nav?.dispatchEvent(new PointerEvent('pointerleave'));
    const { left, top, width, height } = lien.getBoundingClientRect();
    const place = { clientX: left + width * (0.55 + (rang % 2) * 0.14), clientY: top + height / 2 };
    lien.dispatchEvent(new PointerEvent('pointerenter', place));
    nav?.dispatchEvent(new PointerEvent('pointermove', place));
  }
}
