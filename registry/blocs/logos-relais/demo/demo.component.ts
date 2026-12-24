import { Component, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { LogoRelais, LogosRelaisComponent } from '../logos-relais.component';

/** Dessins fictifs, tracés pour l'aperçu. */
function dessin(trace: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${trace}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
const LOGOS: readonly LogoRelais[] = [
  ['Halo', 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z'],
  ['Tangente', 'M2 22 14 2h8L10 22z'],
  ['Quartier', 'M2 2h9v9H2zM13 2h9a9 9 0 0 1-9 9zM2 13h9v9a9 9 0 0 1-9-9zM13 13h9v9h-9z'],
  ['Pivot', 'M12 2v10h10A10 10 0 0 1 12 22V12H2A10 10 0 0 1 12 2z'],
  ['Semis', 'M11 22v-8C5 14 2 10 2 4c6 0 9 3 10 7 1-3 4-5 10-5 0 6-3 9-9 9v7z'],
  ['Cadence', 'M2 10h4v12H2zM8 4h4v18H8zM14 13h4v9h-4zM20 7h2v15h-2z'],
  ['Bivouac', 'M12 3 23 21H1zm0 8-4 10h8z'],
  ['Damier', 'M2 2h10v10H2zM12 12h10v10H12z'],
  ['Écluse', 'M2 3h20v4H2zM2 10h13v4H2zM2 17h20v4H2z'],
  ['Losange', 'M12 1 23 12 12 23 1 12zm0 7-4 4 4 4 4-4z'],
  ['Crête', 'M1 20 8 6l4 7 3-5 8 12z'],
  ['Rivage', 'M2 12a10 10 0 0 1 20 0zM2 15h20v3H2zM5 20h14v2H5z'],
].map(([nom, trace]) => ({ nom: nom ?? '', image: dessin(trace ?? '') }));

/** Scène de l'aperçu : douze clients fictifs. */
@Component({
  selector: 'ngs-demo',
  imports: [LogosRelaisComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-logos-relais
        data-hote
        titre="Douze maisons, un atelier"
        texte="On travaille avec chacune depuis au moins trois ans."
        [logos]="logos"
        [places]="contexte.nombre('places', 6)"
        [intervalle]="contexte.vignette() ? 1900 : 2600"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly logos = LOGOS;
}
