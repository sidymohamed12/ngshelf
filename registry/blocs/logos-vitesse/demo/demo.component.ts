import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { LogoVitesse, LogosVitesseComponent } from '../logos-vitesse.component';

/** Scène de l'aperçu : les équipes fictives d'un loueur de vélos. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [LogosVitesseComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <div class="espace"></div>
        <ngs-logos-vitesse
          data-hote
          titre="Ils roulent avec nous"
          [logos]="logos"
          [course]="contexte.nombre('course', 0.5)"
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
  protected readonly logos: readonly LogoVitesse[] = [
    {
      nom: 'Halo',
      trace: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',
    },
    { nom: 'Tangente', trace: 'M13 2h8L11 22H3L13 2Z' },
    { nom: 'Bivouac', trace: 'M12 3 23 21h-7l-4-7-4 7H1L12 3Z' },
    { nom: 'Écluse', trace: 'M3 3h18v4H3V3Zm0 7h12v4H3v-4Zm0 7h18v4H3v-4Z' },
    { nom: 'Rivage', trace: 'M2 11a10 9 0 0 1 20 0H2Zm0 3h20v3H2v-3Zm3 5h14v3H5v-3Z' },
    { nom: 'Losange', trace: 'M12 1 23 12 12 23 1 12 12 1Zm0 7-4 4 4 4 4-4-4-4Z' },
    { nom: 'Cadence', trace: 'M2 12h4v10H2V12Zm6-7h4v17H8V5Zm6 9h4v8h-4v-8Zm6-5h3v13h-3V9Z' },
    { nom: 'Damier', trace: 'M2 2h10v10H2V2Zm10 10h10v10H12V12Z' },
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
