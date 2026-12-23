import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { imagesDemo } from '@apercus/images-demo';
import { EquipeNomsOuvertsComponent, MembreEquipe } from '../equipe-noms-ouverts.component';

/** Même ordre que les portraits de démonstration. */
const PERSONNES = [
  [
    'Moussa',
    'Diop',
    'Chef de fournée',
    'Il allume le four à trois heures et ne quitte la pelle qu’au dernier pain.',
  ],
  [
    'Cheikh',
    'Fall',
    'Livraisons du matin',
    'Quarante adresses avant sept heures, à vélo, et un mot pour chacun.',
  ],
  [
    'Aminata',
    'Sarr',
    'Fondatrice, levains',
    'Elle nourrit le même levain depuis douze ans. Toutes nos recettes partent de lui.',
  ],
  [
    'Ibrahima',
    'Ba',
    'Meunier',
    'Il choisit le mil et le blé chez les paysans, puis les moud sur place, à la pierre.',
  ],
  [
    'Khady',
    'Ndiaye',
    'Viennoiseries',
    'Vingt-sept couches de beurre, pas une de plus. Elle compte à voix basse.',
  ],
  [
    'Fatou',
    'Sy',
    'Boutique et commandes',
    'Elle connaît votre pain habituel, et vous met de côté le dernier.',
  ],
] as const;

const MEMBRES: readonly MembreEquipe[] = imagesDemo('equipe-noms-ouverts').map((image, i) => {
  const [prenom, nom, role, presentation] = PERSONNES[i] ?? PERSONNES[0];
  return {
    prenom,
    nom,
    role,
    presentation,
    photo: image.src,
    lien: { libelle: `Écrire à ${prenom}`, url: `mailto:${prenom.toLowerCase()}@exemple.sn` },
  };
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
