import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { imagesDemo } from '@apercus/images-demo';
import { ActionProjecteur, HeroProjecteurComponent } from '../hero-projecteur.component';

/** Scène de l'aperçu : des nuits dans un phare fictif. Dans une case, la lumière s'allume et s'éteint seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [HeroProjecteurComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-hero-projecteur
        data-hote
        (click)="retenir($event)"
        titre="Une nuit dans le phare"
        [niveauTitre]="1"
        texte="Deux chambres, 214 marches et la mer tout autour. Le gardien monte le petit-déjeuner à sept heures."
        [image]="image"
        [action]="action"
        [rayon]="contexte.nombre('rayon', 21)"
        [(allume)]="allume"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly image = imagesDemo('hero-projecteur')[0]?.src ?? '';
  protected readonly action: ActionProjecteur = { libelle: 'Réserver une nuit', href: '#nuit' };
  protected readonly allume = signal(false);

  constructor() {
    const battement = creerBattement(3400);
    effect(() => this.allume.set(battement() % 2 === 1));
  }

  /** Le lien de la démonstration ne mène nulle part. */
  protected retenir(evenement: Event): void {
    if ((evenement.target as HTMLElement).closest('a')) evenement.preventDefault();
  }
}
