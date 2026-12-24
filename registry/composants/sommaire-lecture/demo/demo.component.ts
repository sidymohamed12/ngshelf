import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { SommaireLectureComponent } from '../sommaire-lecture.component';

/** Scène de l'aperçu : le mode d'emploi d'un poêle fictif. Dans une case, la page défile seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [SommaireLectureComponent],
  template: `
    <div class="piece">
      <div class="lecture">
        <ngs-sommaire-lecture
          data-hote
          libelle="Dans cette page"
          [parties]="parties"
          [animations]="contexte.animations()"
        />
        <div #page class="page">
          @for (partie of parties; track partie.id) {
            <section class="partie" [id]="partie.id">
              <h2>{{ partie.titre }}</h2>
              <p>{{ partie.texte }}</p>
            </section>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    .lecture {
      display: grid;
      grid-template-columns: minmax(8.5rem, 14rem) minmax(0, 1fr);
      gap: clamp(1.25rem, 5vw, 4rem);
      align-items: start;
      width: min(100%, 56rem);
    }
    @media (max-width: 480px) {
      .lecture {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .page {
      height: 28rem;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    .partie {
      min-height: 19rem;
    }
    .partie:last-child {
      min-height: 28rem;
    }
    .partie h2 {
      margin: 0 0 0.75rem;
      font-size: clamp(1.75rem, 5vw, 2.75rem);
      font-weight: 680;
      line-height: 1.05;
      letter-spacing: -0.04em;
    }
    .partie p {
      margin: 0;
      font-size: 1.125rem;
      line-height: 1.6;
    }
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly parties = [
    {
      id: 'sl-poser',
      titre: 'Poser le poêle',
      texte:
        'Choisissez un mur sain, loin des rideaux. Laissez quarante centimètres libres de chaque côté.',
    },
    {
      id: 'sl-allumer',
      titre: 'Premier feu',
      texte:
        'Un petit feu, porte entrouverte. La peinture finit de sécher : aérez pendant une heure.',
    },
    {
      id: 'sl-nourrir',
      titre: 'Nourrir la flamme',
      texte:
        'Deux bûches fendues valent mieux qu’une grosse. Attendez les braises avant de recharger.',
    },
    {
      id: 'sl-ramoner',
      titre: 'Ramoner',
      texte: 'Deux fois par an, dont une pendant la saison. Gardez le certificat du ramoneur.',
    },
  ];
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');

  constructor() {
    const aller = (rang: number): void =>
      this.page().nativeElement.scrollTo?.({ top: rang * 304, behavior: 'smooth' });
    const battement = creerBattement(1600);
    effect(() => aller([0, 1, 2, 3, 1][battement() % 5] ?? 0));
    jouerUneFois(
      [1, 2, 0].map((rang) => ({ apres: 1200, faire: () => aller(rang) })),
      () => undefined,
    );
  }
}
