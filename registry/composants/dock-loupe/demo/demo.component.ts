import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { DockLoupeComponent, ElementDock } from '../dock-loupe.component';

const PARCOURS = [1, 2, 4, 5, 3, 0] as const;

/** Scène de l'aperçu : le dock d'un espace de travail. Dans une case, un pointeur simulé le parcourt (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [DockLoupeComponent],
  template: `
    <div class="piece">
      <ngs-dock-loupe
        #dock
        data-hote
        libelle="Espace de travail"
        [elements]="elements"
        [(actif)]="actif"
        [grossissement]="contexte.nombre('grossissement', 180)"
        [animations]="contexte.animations()"
        (pointermove)="ceder($event)"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(0);
  protected readonly elements: readonly ElementDock[] = [
    {
      libelle: 'Accueil',
      trace: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
      couleur: '#1f6f54',
    },
    { libelle: 'Messages', trace: 'M4 5h16v11H9l-5 4z', couleur: '#1d4ed8' },
    { libelle: 'Agenda', trace: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', couleur: '#b42318' },
    {
      libelle: 'Photos',
      trace: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
      couleur: '#9a5b00',
    },
    { libelle: 'Notes', trace: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', couleur: '#0f766e' },
    { libelle: 'Panier', trace: 'M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0', couleur: '#3f3f46' },
  ];
  private readonly dock = viewChild.required('dock', { read: ElementRef<HTMLElement> });

  /** Vrai dès que le visiteur survole le dock : le pointeur simulé s'efface. */
  #cede = false;

  constructor() {
    const battement = creerBattement(1100);
    effect(() => {
      const rang = battement();
      if (rang > 0) this.#passer(PARCOURS[rang % PARCOURS.length] ?? 0);
    });
    jouerUneFois(
      [
        ...[1, 2, 3, 4].map((rang) => ({ apres: 420, faire: () => this.#passer(rang) })),
        { apres: 700, faire: () => this.#quitter() },
      ],
      () => this.#quitter(),
    );
  }

  protected ceder(evenement: Event): void {
    this.#cede ||= evenement.isTrusted;
  }

  /** Amène un pointeur simulé au milieu d'une tuile. */
  #passer(rang: number): void {
    if (this.#cede) return;
    const barre = this.#barre();
    const tuile = barre?.querySelectorAll<HTMLElement>('[data-tuile]')[rang];
    if (!barre || !tuile) return;
    const clientX = barre.getBoundingClientRect().left + tuile.offsetLeft + tuile.offsetWidth / 2;
    barre.dispatchEvent(new PointerEvent('pointermove', { clientX }));
  }

  #quitter(): void {
    if (!this.#cede) this.#barre()?.dispatchEvent(new PointerEvent('pointerleave'));
  }

  #barre(): HTMLElement | null | undefined {
    return this.dock().nativeElement.querySelector('ul')?.parentElement;
  }
}
