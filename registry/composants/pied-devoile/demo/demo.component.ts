import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { ColonneDevoilee, PiedDevoileComponent } from '../pied-devoile.component';

/** Scène de l'aperçu : le bas du site d'un café fictif. L'espace au-dessus n'est pas livré ; dans une case, il défile seul. */
@Component({
  selector: 'ngs-demo',
  imports: [PiedDevoileComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <div class="espace"></div>
        <ngs-pied-devoile
          data-hote
          marque="Halte"
          phrase="Un café, une cour et des livres que l’on peut emporter."
          [colonnes]="colonnes"
          mentions="© 2026 Halte. Mentions légales et confidentialité."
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
      height: 100svh;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly colonnes: readonly ColonneDevoilee[] = [
    {
      titre: 'Venir',
      liens: [
        { libelle: 'Horaires', href: '#horaires' },
        { libelle: 'Plan', href: '#plan' },
        { libelle: 'Réserver la cour', href: '#cour' },
      ],
    },
    {
      titre: 'La maison',
      liens: [
        { libelle: 'Les livres', href: '#livres' },
        { libelle: 'La carte', href: '#carte' },
        { libelle: 'Écrire', href: '#ecrire' },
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
