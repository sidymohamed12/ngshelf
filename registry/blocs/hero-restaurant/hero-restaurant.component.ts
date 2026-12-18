import { NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  input,
  numberAttribute,
} from '@angular/core';
import { RouterLink } from '@angular/router';

let compteur = 0;

export interface FaitHeroRestaurant {
  /** Valeur mise en avant, par exemple « 4,8 » ou « 12 min ». */
  readonly valeur: string;
  /** Ce que la valeur mesure, par exemple « note des clients ». */
  readonly libelle: string;
}

@Component({
  selector: 'ngs-hero-restaurant',
  imports: [NgOptimizedImage, RouterLink],
  templateUrl: './hero-restaurant.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroRestaurantComponent {
  /** Petite ligne au-dessus du titre (type de cuisine, lieu) ; vide pour la masquer. */
  readonly surtitre = input('');
  readonly titre = input.required<string>();
  readonly texte = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly image = input.required<string>();
  readonly alt = input.required<string>();
  /** Pastille posée sur la photo (par exemple « Ouvert ce soir ») ; vide pour la masquer. */
  readonly badge = input('');
  /** Chiffres clés sous les boutons (2 ou 3 conviennent le mieux) ; vide pour les masquer. */
  readonly faits = input<readonly FaitHeroRestaurant[]>([]);
  /** Côté de la photo quand le bloc est assez large pour deux colonnes. */
  readonly disposition = input<'image-droite' | 'image-gauche'>('image-droite');
  /** Taille du titre, en % de sa taille de base (100 = taille de base). */
  readonly tailleTitre = input(100, { transform: numberAttribute });
  readonly action = input('');
  readonly routeAction = input('');
  readonly lien = input('');
  readonly routeLien = input('');
  /** false : ni entrée ni sortie animées. */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-hero-' + compteur++;
}
