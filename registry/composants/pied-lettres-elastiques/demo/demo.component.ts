import { Component, computed, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { ColonnePied, PiedLettresElastiquesComponent } from '../pied-lettres-elastiques.component';

const COLONNES: readonly ColonnePied[] = [
  {
    titre: 'La maison',
    liens: [
      { libelle: 'Nos fours', route: '/fours' },
      { libelle: 'Les farines', route: '/farines' },
      { libelle: 'L’équipe', route: '/equipe' },
    ],
  },
  {
    titre: 'Commander',
    liens: [
      { libelle: 'Pains du jour', route: '/pains' },
      { libelle: 'Pour les restaurants', route: '/restaurants' },
      { libelle: 'Retrait en boutique', route: '/retrait' },
    ],
  },
  {
    titre: 'Légal',
    liens: [
      { libelle: 'Mentions légales', route: '/mentions-legales' },
      { libelle: 'Confidentialité', route: '/confidentialite' },
    ],
  },
];

/** Scène de l'aperçu : une boulangerie fictive. La vague tourne en boucle dans les cases de la planche. */
@Component({
  selector: 'ngs-demo',
  imports: [PiedLettresElastiquesComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-pied-lettres-elastiques
        data-hote
        marque="Levain"
        accroche="Du pain au levain, sorti du four à six heures."
        [colonnes]="colonnes"
        mentions="© 2026 Levain, boulangerie de quartier"
        [fond]="contexte.choix('fond', fonds, 'action')"
        [etirement]="contexte.nombre('etirement', 80)"
        [portee]="contexte.nombre('portee', 12)"
        [vague]="vague()"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly colonnes = COLONNES;
  protected readonly fonds = ['action', 'sombre', 'clair'] as const;
  protected readonly contexte = inject(ApercuService);
  protected readonly vague = computed(() =>
    this.contexte.vignette()
      ? ('boucle' as const)
      : this.contexte.choix<'une-fois' | 'boucle' | 'non'>(
          'vague',
          ['une-fois', 'boucle', 'non'],
          'une-fois',
        ),
  );
}
