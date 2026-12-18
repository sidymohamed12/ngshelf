import { Component, inject } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { FaitHeroRestaurant, HeroRestaurantComponent } from '../hero-restaurant.component';

const FAITS: readonly FaitHeroRestaurant[] = [
  { valeur: '4,8', libelle: 'note des clients' },
  { valeur: '12 min', libelle: 'de la commande au plat' },
  { valeur: '7j/7', libelle: 'midi et soir' },
];

/** Scène de l'aperçu : le hero d'un restaurant avec sa photo (non livrée). */
@Component({
  selector: 'ngs-demo',
  imports: [HeroRestaurantComponent],
  template: `
    <div class="piece" style="--largeur-scene: 64rem">
      <ngs-hero-restaurant
        data-hote
        surtitre="Cuisine sénégalaise · Dakar"
        titre="Le yassa du vendredi, comme à la maison"
        texte="Cuisine sénégalaise de saison, servie midi et soir à Dakar."
        image="images/yassa-1024.webp"
        alt="Poulet yassa aux oignons, riz blanc, alloco et piments, servis en poêlons sur une table."
        action="Réserver une table"
        routeAction="/reserver"
        lien="Voir la carte"
        routeLien="/la-carte"
        [badge]="contexte.booleen('badge', true) ? 'Ouvert ce soir dès 19 h' : ''"
        [faits]="contexte.booleen('faits', true) ? faits : []"
        [disposition]="
          contexte.choix('disposition', ['image-droite', 'image-gauche'], 'image-droite')
        "
        [tailleTitre]="contexte.nombre('tailleTitre', 100)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly faits = FAITS;
  protected readonly contexte = inject(ApercuService);
}
