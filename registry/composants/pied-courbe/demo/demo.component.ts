import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { LienCourbe, PiedCourbeComponent } from '../pied-courbe.component';

/** Scène de l'aperçu : le bas du site d'une plage fictive. L'espace au-dessus n'est pas livré ; dans une case, il défile seul. */
@Component({
  selector: 'ngs-demo',
  imports: [PiedCourbeComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <div class="espace"></div>
        <ngs-pied-courbe
          data-hote
          marque="Louve"
          phrase="On se retrouve au bord de l’eau."
          [liens]="liens"
          mentions="© 2026 Louve. Mentions légales et confidentialité."
          [bombe]="contexte.nombre('bombe', 130)"
          [animations]="contexte.animations()"
        />
      </div>
    </div>
  `,
  styles: `
    .fenetre {
      width: 100%;
    }
    .fenetre--boucle {
      height: 100svh;
      overflow: hidden;
    }
    .espace {
      height: 60svh;
    }
    .espace {
      height: 90svh;
    }
    .fenetre {
      overflow-x: clip;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly liens: readonly LienCourbe[] = [
    { libelle: 'Horaires', href: '#horaires' },
    { libelle: 'La carte', href: '#carte' },
    { libelle: 'Venir en train', href: '#train' },
    { libelle: 'Écrire', href: '#ecrire' },
  ];
  protected readonly enBoucle = computed(
    () => this.contexte.vignette() && !this.contexte.manipulation(),
  );
  readonly #avance = creerProgressionAuto();
  private readonly fenetre = viewChild.required<ElementRef<HTMLElement>>('fenetre');

  constructor() {
    effect(() => {
      const avance = this.#avance();
      const { nativeElement: cadre } = this.fenetre();
      if (this.enBoucle()) cadre.scrollTop = avance * (cadre.scrollHeight - cadre.clientHeight);
    });
  }

  /** Les liens de la démonstration ne mènent nulle part. */
  protected retenir(evenement: Event): void {
    if ((evenement.target as HTMLElement).closest('a')) evenement.preventDefault();
  }
}
