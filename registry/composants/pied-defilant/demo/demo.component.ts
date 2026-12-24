import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { ColonneDefilante, PiedDefilantComponent } from '../pied-defilant.component';

/** Scène de l'aperçu : le bas du site d'un domaine viticole fictif. L'espace au-dessus n'est pas livré ; dans une case, il défile seul. */
@Component({
  selector: 'ngs-demo',
  imports: [PiedDefilantComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <div class="espace"></div>
        <ngs-pied-defilant
          data-hote
          marque="Tramontane"
          [colonnes]="colonnes"
          mentions="© 2026 Tramontane. L’abus d’alcool est dangereux pour la santé."
          [elan]="contexte.nombre('elan', 1)"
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
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly colonnes: readonly ColonneDefilante[] = [
    {
      titre: 'Visiter',
      liens: [
        { libelle: 'Les chais', href: '#chais' },
        { libelle: 'La table', href: '#table' },
        { libelle: 'Dormir ici', href: '#dormir' },
      ],
    },
    {
      titre: 'Les vins',
      liens: [
        { libelle: 'Rouges', href: '#rouges' },
        { libelle: 'Blancs', href: '#blancs' },
        { libelle: 'Vieux millésimes', href: '#vieux' },
      ],
    },
    {
      titre: 'Nous joindre',
      liens: [
        { libelle: 'Écrire', href: '#ecrire' },
        { libelle: 'Plan d’accès', href: '#plan' },
      ],
    },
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
