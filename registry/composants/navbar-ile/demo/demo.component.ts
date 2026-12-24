import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { imagesDemo } from '@apercus/images-demo';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { LienIle, NavbarIleComponent } from '../navbar-ile.component';

const LIENS: readonly LienIle[] = [
  { libelle: 'Séjours', href: '#sejours' },
  { libelle: 'La vallée', href: '#vallee' },
  { libelle: 'Carnet', href: '#carnet' },
  { libelle: 'Tarifs', href: '#tarifs' },
];

/** Scène de l'aperçu : le site d'un refuge fictif. La page derrière la barre n'est pas livrée ; dans une case, elle défile seule. */
@Component({
  selector: 'ngs-demo',
  imports: [NavbarIleComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <div #fenetre class="fenetre" [class.fenetre--boucle]="enBoucle()" (click)="retenir($event)">
        <ngs-navbar-ile
          data-hote
          class="barre"
          marque="Refuge"
          [liens]="liens"
          [action]="action"
          [animations]="contexte.animations()"
        />
        <div class="page">
          <p class="titre">Dormir au-dessus des nuages</p>
          @for (image of images; track $index) {
            <img class="photo" [src]="image.src" alt="" />
          }
        </div>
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
    .barre {
      position: sticky;
      top: 0;
      z-index: 10;
    }
    .page {
      display: grid;
      gap: 1.5rem;
      padding: 4rem max(1.25rem, 4vw) 6rem;
    }
    .titre {
      max-width: 12ch;
      margin: 0 0 1rem;
      font-size: clamp(2.75rem, 8vw, 7rem);
      font-weight: 680;
      line-height: 1;
      letter-spacing: -0.04em;
    }
    .photo {
      width: 100%;
      aspect-ratio: 16 / 8;
      border-radius: calc(var(--ngs-radius) * 2);
      object-fit: cover;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly liens = LIENS;
  protected readonly action: LienIle = { libelle: 'Réserver', href: '#reserver' };
  protected readonly images = imagesDemo('navbar-ile');
  protected readonly enBoucle = computed(
    () => this.contexte.vignette() && !this.contexte.manipulation(),
  );
  readonly #avance = creerProgressionAuto();
  private readonly fenetre = viewChild.required<ElementRef<HTMLElement>>('fenetre');

  constructor() {
    effect(() => {
      const avance = this.#avance();
      const { nativeElement: cadre } = this.fenetre();
      if (this.enBoucle()) cadre.scrollTop = avance * 900;
    });
  }

  /** Les liens de la démonstration ne mènent nulle part. */
  protected retenir(evenement: Event): void {
    if ((evenement.target as HTMLElement).closest('a')) evenement.preventDefault();
  }
}
