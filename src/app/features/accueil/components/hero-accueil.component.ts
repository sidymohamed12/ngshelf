import {
  Component,
  DOCUMENT,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TEXTES } from '@core/i18n/textes.fr';
import { TEXTES_ACCUEIL } from '@core/i18n/textes-accueil';
import { ChoixSegmentComponent } from '@shared/components/choix-segment/choix-segment.component';
import { IconeComponent } from '@shared/components/icone/icone.component';
import { PieceVitrineComponent } from '@shared/components/piece-vitrine/piece-vitrine.component';
import { ValeursContrat } from '@shared/livraison/livraison';
import { OPTIONS_DESIGNS, PIECES_HERO, RENDUS_HERO, RENDU_CALENDRIER } from '../accueil.donnees';

/** Même seuil que la grille du hero (accueil.css) : en dessous, la vitrine montre la version téléphone des pièces. */
const REQUETE_VITRINE_LARGE = '(min-width: 40rem)';

/**
 * Hero de l'accueil (mode « Convaincre ») : le titre, deux actions, le choix d'un design, et la vitrine, un
 * faux site de restaurant assemblé avec trois pièces du catalogue (aperçus en vignette, étiquettes vers
 * leur fiche). Le design choisi est appliqué par la page, qui orchestre la vague.
 */
@Component({
  selector: 'app-hero-accueil',
  imports: [RouterLink, ChoixSegmentComponent, PieceVitrineComponent, IconeComponent],
  templateUrl: './hero-accueil.component.html',
})
export class HeroAccueilComponent {
  /** Design choisi (segments) : la page applique la vague à chaque changement. */
  readonly design = model.required<string>();
  /** Valeurs de tokens du design appliqué à la vitrine ; absentes, la vitrine garde son design par défaut. */
  readonly reglages = input<ValeursContrat>();
  /** Faux quand les valeurs des designs n'ont pas pu se charger : le choix serait sans effet, on le retire. */
  readonly habillable = input(false);

  protected readonly textes = TEXTES.pages.accueil;
  protected readonly t = TEXTES_ACCUEIL;
  protected readonly pieces = PIECES_HERO;
  protected readonly options = OPTIONS_DESIGNS;
  protected readonly renduCalendrier = RENDU_CALENDRIER;

  readonly #document = inject(DOCUMENT);
  readonly #large = signal(true);
  /** Taille à laquelle les pièces sont rendues avant d'être mises à l'échelle : la page garde ses proportions partout. */
  protected readonly rendus = computed(() => RENDUS_HERO[this.#large() ? 'large' : 'telephone']);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const requete = this.#document.defaultView?.matchMedia?.(REQUETE_VITRINE_LARGE);
      if (!requete) return;
      const suivre = (): void => this.#large.set(requete.matches);
      suivre();
      requete.addEventListener('change', suivre);
      destroyRef.onDestroy(() => requete.removeEventListener('change', suivre));
    });
  }
}
