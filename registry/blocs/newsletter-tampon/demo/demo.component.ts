import { Component, ElementRef, effect, inject, input, untracked, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import { NewsletterTamponComponent } from '../newsletter-tampon.component';

/** Scène de l'aperçu : la lettre d'une maison d'édition fictive. Rien n'est envoyé. Dans une case, la carte part seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NewsletterTamponComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-newsletter-tampon
        #lettre
        data-hote
        titre="Une carte postale par mois"
        texte="Un lieu, une histoire courte, et rien à vendre dedans."
        merci="La première part dimanche."
        [image]="image"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly image = imagesDemo('newsletter-tampon')[0]?.src ?? '';
  private readonly lettre = viewChild.required<unknown, ElementRef<HTMLElement>>('lettre', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(1300);
    effect(() => {
      const tour = battement();
      if (tour) untracked(() => this.jouer(tour));
    });
    jouerUneFois(
      [1, 2].map((tour) => ({ apres: 1300, faire: () => this.jouer(tour) })),
      () => undefined,
    );
  }

  private jouer(tour: number): void {
    const hote = this.lettre().nativeElement;
    const champ = hote.querySelector('input');
    if (tour % 5 === 1 && champ) champ.value = 'awa@exemple.sn';
    if (tour % 5 === 2) hote.querySelector('form')?.requestSubmit();
    if (tour % 5 === 0) hote.querySelectorAll('button')[1]?.click();
  }
}
