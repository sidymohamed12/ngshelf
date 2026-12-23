import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { ActionChamp, AppelChampPointsComponent } from '../appel-champ-points.component';

/** Scène de l'aperçu : un atelier de menuiserie fictif. Dans une case, le pointeur est simulé (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [AppelChampPointsComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-appel-champ-points
        #appel
        data-hote
        (click)="retenir($event)"
        titre="On ouvre l’atelier samedi"
        texte="Venez toucher le bois, poser vos questions et repartir avec un croquis."
        [action]="action"
        [ecart]="contexte.nombre('ecart', 28)"
        [rayon]="contexte.nombre('rayon', 150)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly action: ActionChamp = { libelle: 'Réserver une visite', href: '#visite' };
  private readonly appel = viewChild.required<unknown, ElementRef<HTMLElement>>('appel', {
    read: ElementRef,
  });
  readonly #avance = creerProgressionAuto();

  constructor() {
    effect(() => {
      const avance = this.#avance();
      if (!this.contexte.vignette() || this.contexte.manipulation()) return;
      const section = this.appel().nativeElement.querySelector('section');
      if (!section) return;
      const { left, top, width, height } = section.getBoundingClientRect();
      const tour = avance * Math.PI * 2;
      section.dispatchEvent(
        new PointerEvent('pointermove', {
          clientX: left + width * (0.62 + Math.cos(tour) * 0.3),
          clientY: top + height * (0.5 + Math.sin(tour * 2) * 0.32),
        }),
      );
    });
  }

  /** Le lien de la démonstration ne mène nulle part. */
  protected retenir(evenement: Event): void {
    if ((evenement.target as HTMLElement).closest('a')) evenement.preventDefault();
  }
}
