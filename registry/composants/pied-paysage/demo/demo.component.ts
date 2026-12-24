import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { ColonnePied, PiedPaysageComponent } from '../pied-paysage.component';

const COLONNES: readonly ColonnePied[] = [
  {
    titre: 'Venir',
    liens: [
      { libelle: 'Accès à pied', href: '#acces' },
      { libelle: 'Météo du col', href: '#meteo' },
      { libelle: 'Réserver un lit', href: '#lit' },
    ],
  },
  {
    titre: 'Le refuge',
    liens: [
      { libelle: 'Les gardiens', href: '#gardiens' },
      { libelle: 'La cuisine', href: '#cuisine' },
      { libelle: 'Écrire', href: '#ecrire' },
    ],
  },
];

/** Scène de l'aperçu : le bas du site d'un refuge fictif. L'espace au-dessus n'est pas livré ; dans une case, il défile seul. */
@Component({
  selector: 'ngs-demo',
  imports: [PiedPaysageComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <div class="espace"></div>
        <ngs-pied-paysage
          data-hote
          marque="Refuge"
          phrase="Gardé de mai à octobre, ouvert toute l’année pour qui connaît le chemin."
          [colonnes]="colonnes"
          mentions="© 2026 Refuge du Col. Mentions légales et confidentialité."
          [relief]="contexte.nombre('relief', 100)"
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
      height: 40svh;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly colonnes = COLONNES;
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
