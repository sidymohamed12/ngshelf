import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { CarteGratterComponent } from '../carte-gratter.component';

const PAS_MS = 16;
const PAS_PAR_CYCLE = 150;

/** Scène de l'aperçu : la remise d'une librairie fictive. Une main simulée gratte la carte (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [CarteGratterComponent],
  template: `
    <div class="piece">
      <ngs-carte-gratter
        #carte
        data-hote
        [metal]="contexte.choix('metal', metaux, 'argent')"
        [seuil]="contexte.nombre('seuil', 55)"
        [(grattee)]="grattee"
        [animations]="contexte.animations()"
      >
        <div class="lot">
          <p class="lot__remise">−20&nbsp;%</p>
          <p class="lot__texte">sur votre prochaine commande de livres</p>
          <p class="lot__code">PAGE20</p>
        </div>
      </ngs-carte-gratter>
      @if (grattee() && !contexte.vignette()) {
        <button class="rejouer" type="button" (click)="grattee.set(false)">
          Prendre une autre carte
        </button>
      }
    </div>
  `,
  styles: `
    .piece {
      position: relative;
    }
    .lot p {
      margin: 0;
    }
    .lot__remise {
      font-size: 4rem;
      font-weight: 700;
      line-height: 1;
      letter-spacing: -0.04em;
    }
    .lot .lot__texte {
      margin-top: 0.5rem;
      color: var(--ngs-color-text-muted);
    }
    .lot .lot__code {
      display: inline-block;
      margin-top: 0.875rem;
      padding: 0.375rem 1rem;
      border: 1.5px dashed var(--ngs-color-border);
      border-radius: var(--ngs-radius);
      font-weight: 650;
      letter-spacing: 0.06em;
    }
    .rejouer {
      position: absolute;
      bottom: 0;
      min-height: 2.75rem;
      padding-inline: 1.25rem;
      border: 0;
      border-radius: var(--ngs-radius);
      background: var(--ngs-color-action);
      color: var(--ngs-color-on-action);
      font: 500 1rem / 1.5 var(--ngs-font-family);
      cursor: pointer;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly metaux = ['argent', 'or', 'theme'] as const;
  protected readonly grattee = signal(false);
  private readonly carte = viewChild.required('carte', { read: ElementRef<HTMLElement> });
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #minuterie: number | undefined;

  constructor() {
    const battement = creerBattement(5200);
    effect(() => {
      if (battement() === 0) return;
      this.grattee.set(false);
      this.#gratter(PAS_PAR_CYCLE);
    });
    // Sur la fiche, quelques traits seulement : la suite revient au visiteur.
    jouerUneFois([{ apres: 700, faire: () => this.#gratter(34) }], () => this.#arreter());
    inject(DestroyRef).onDestroy(() => this.#arreter());
  }

  #gratter(pas: number): void {
    this.#arreter();
    const toile = this.carte().nativeElement.querySelector('canvas');
    if (!toile) return;
    const cadre = toile.getBoundingClientRect();
    let i = 0;
    const jouer = (type: string): void => {
      // Un va-et-vient qui descend, comme une pièce tenue à la main.
      const x = 0.5 + 0.4 * Math.sin(i * 0.3 - 1.4);
      const y = 0.16 + (i / PAS_PAR_CYCLE) * 0.8 + 0.05 * Math.cos(i * 0.6);
      toile.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          clientX: cadre.left + x * cadre.width,
          clientY: cadre.top + y * cadre.height,
        }),
      );
    };
    jouer('pointerdown');
    this.#minuterie = this.#fenetre?.setInterval(() => {
      i++;
      if (i < pas && !this.grattee()) {
        jouer('pointermove');
        return;
      }
      jouer('pointerup');
      this.#arreter();
    }, PAS_MS);
  }

  #arreter(): void {
    this.#fenetre?.clearInterval(this.#minuterie);
  }
}
