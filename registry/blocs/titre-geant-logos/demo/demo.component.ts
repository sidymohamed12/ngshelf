import { Component, computed, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerProgressionAuto } from '@apercus/progression-auto';
import { LogoTitreGeant, TitreGeantLogosComponent } from '../titre-geant-logos.component';

const NOMS = [
  'Atlas',
  'Boréa',
  'Cap Vert',
  'Delta',
  'Éclat',
  'Fjord',
  'Gaïa',
  'Horizon',
  'Ibis',
  'Jalon',
  'Kora',
  'Lagune',
];

/** Logo de démonstration : un mot-symbole en SVG, sans réseau ni image à livrer. */
function logo(nom: string, i: number): LogoTitreGeant {
  const police = i % 2 === 0 ? 'Georgia, serif' : 'Helvetica, Arial, sans-serif';
  const poids = i % 3 === 0 ? 400 : 800;
  const largeur = Math.round(nom.length * 30 + 60);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largeur}" height="64" viewBox="0 0 ${largeur} 64">` +
    `<circle cx="22" cy="32" r="14" fill="#f97316" fill-opacity="${i % 2 === 0 ? 1 : 0.55}"/>` +
    `<text x="46" y="42" font-family="${police}" font-size="30" font-weight="${poids}" fill="#18181b">${nom}</text>` +
    `</svg>`;
  return { src: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, alt: nom };
}

/**
 * Scène de l'aperçu : un mur de partenaires fictifs. Dans une case que le visiteur n'a pas activée, la
 * progression va et vient d'elle-même (non livrée) ; activée, la scène défile pour de vrai.
 */
@Component({
  selector: 'ngs-demo',
  imports: [TitreGeantLogosComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-titre-geant-logos
        data-hote
        titre="Ils nous&#10;font&#10;confiance"
        [logos]="logos"
        legende="Plus de cent partenaires nous suivent depuis 2010."
        [longueur]="contexte.nombre('longueur', 3)"
        [rangs]="contexte.nombre('rangs', 2)"
        [amplitude]="contexte.nombre('amplitude', 20)"
        [reduction]="contexte.nombre('reduction', 60)"
        [tailleTitre]="contexte.nombre('tailleTitre', 100)"
        [pilotage]="pilotage()"
        [progression]="progression()"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly logos = NOMS.map(logo);
  protected readonly contexte = inject(ApercuService);
  readonly #auto = creerProgressionAuto();
  /** Case de la planche que le visiteur n'a pas activée : boucle automatique ; activée : vrai défilement. */
  readonly #enBoucle = computed(() => this.contexte.vignette() && !this.contexte.manipulation());
  protected readonly pilotage = computed(() =>
    this.#enBoucle()
      ? ('manuel' as const)
      : this.contexte.choix<'defilement' | 'manuel'>(
          'pilotage',
          ['defilement', 'manuel'],
          'defilement',
        ),
  );
  protected readonly progression = computed(() =>
    this.#enBoucle() ? this.#auto() : this.contexte.nombre('progression', 0.5),
  );
}
