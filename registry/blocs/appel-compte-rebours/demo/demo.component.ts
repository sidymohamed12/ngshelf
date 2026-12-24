import { Component, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { AppelCompteReboursComponent } from '../appel-compte-rebours.component';

/** L'ouverture fictive tombe toujours un peu plus de douze jours après la visite. */
const DELAI_MS = 1_065_607_000;

/** Scène de l'aperçu : l'ouverture d'un marché de nuit fictif. Le décompte tourne vraiment (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [AppelCompteReboursComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-appel-compte-rebours
        data-hote
        titre="Le marché de nuit rallume ses lampes dans"
        [date]="date"
        fini="C’est allumé"
        action="Me garder une table"
        lien="#table"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly date = Date.now() + DELAI_MS;
}
