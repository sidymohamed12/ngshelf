import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { imagesDemo } from '@apercus/images-demo';
import { EquipeNomsOuvertsComponent, MembreEquipe } from '../equipe-noms-ouverts.component';

/** Même ordre que les portraits de démonstration. */
const PERSONNES = [
  ['Moussa', 'Diop', 'Chef de fournée'],
  ['Cheikh', 'Fall', 'Livraisons du matin'],
  ['Aminata', 'Sarr', 'Fondatrice, levains'],
  ['Ibrahima', 'Ba', 'Meunier'],
  ['Khady', 'Ndiaye', 'Viennoiseries'],
  ['Fatou', 'Sy', 'Boutique et commandes'],
] as const;

const MEMBRES: readonly MembreEquipe[] = imagesDemo('equipe-noms-ouverts').map((image, i) => {
  const [prenom, nom, role] = PERSONNES[i] ?? PERSONNES[0];
  return { prenom, nom, role, photo: image.src };
});

/** Scène de l'aperçu : l'équipe d'un fournil fictif. Dans une case, les noms s'ouvrent l'un après l'autre. */
@Component({
  selector: 'ngs-demo',
  imports: [EquipeNomsOuvertsComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-equipe-noms-ouverts
        data-hote
        titre="Six personnes, un seul fournil."
        texte="Ils se lèvent à trois heures pour que votre pain soit chaud à six."
        [membres]="membres"
        [(actif)]="actif"
        [taille]="contexte.nombre('taille', 100)"
        [inclinaison]="contexte.nombre('inclinaison', -4)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly membres = MEMBRES;
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(0);

  constructor() {
    const battement = creerBattement(1500);
    effect(() => this.actif.set(battement() % MEMBRES.length));
  }
}
