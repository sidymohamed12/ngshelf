import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { FormuleDepliant, TarifsDepliantsComponent } from '../tarifs-depliants.component';

/** Scène de l'aperçu : les formules d'un atelier partagé fictif. L'espace autour n'est pas livré ; dans une case, il défile seul. */
@Component({
  selector: 'ngs-demo',
  imports: [TarifsDepliantsComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <div class="espace"></div>
        <ngs-tarifs-depliants
          data-hote
          titre="Un établi à soi, ou presque"
          texte="Sans engagement. On vient, on range, on revient."
          [formules]="formules"
          [animations]="contexte.animations()"
        />
        <div class="espace"></div>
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
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly formules: readonly FormuleDepliant[] = [
    {
      nom: 'Passage',
      prix: '12 €',
      unite: 'la journée',
      inclus: ['Un établi libre', 'Les outils à main', 'Le café du matin'],
      action: { libelle: 'Venir demain', href: '#passage' },
    },
    {
      nom: 'Habitude',
      prix: '48 €',
      unite: 'par mois',
      inclus: ['Un établi à votre nom', 'Toutes les machines', 'Un casier fermé'],
      action: { libelle: 'Prendre un établi', href: '#habitude' },
      vedette: true,
    },
    {
      nom: 'Équipe',
      prix: '130 €',
      unite: 'par mois, jusqu’à quatre',
      inclus: ['Deux établis côte à côte', 'La salle le jeudi soir', 'Une formation par trimestre'],
      action: { libelle: 'Venir à plusieurs', href: '#equipe' },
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
