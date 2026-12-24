import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

export interface LogoEncre {
  readonly nom: string;
  /** Adresse d'un dessin monochrome sur fond transparent, repeint à la couleur du texte. */
  readonly image: string;
  readonly phrase?: string;
  readonly href?: string;
}

let compteur = 0;

const COTES = ['0 -101%', '101% 0', '0 101%', '-101% 0'] as const;
const BAS = COTES[2];

/** Côté du rectangle le plus proche du pointeur, rapporté à sa largeur et à sa hauteur. */
function coteProche({ clientX, clientY }: PointerEvent, cadre: DOMRect): string {
  const x = cadre.width ? (clientX - cadre.left) / cadre.width : 0.5;
  const y = cadre.height ? (clientY - cadre.top) / cadre.height : 1;
  const distances = [y, 1 - x, 1 - y, x];
  return COTES[distances.indexOf(Math.min(...distances))] ?? BAS;
}

/**
 * Grille de logos qui se remplissent d'encre depuis le côté où entre le pointeur. Au clavier, l'encre monte
 * du bas. Chaque logo a son nom en texte, et la phrase dévoilée est toujours lue par les lecteurs d'écran.
 * Mouvement coupé ou réduit : la case change de couleur d'un coup.
 */
@Component({
  selector: 'ngs-logos-encre',
  imports: [NgTemplateOutlet],
  templateUrl: './logos-encre.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogosEncreComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly logos = input.required<readonly LogoEncre[]>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-logos-encre-' + compteur++;

  protected entrer(evenement: PointerEvent): void {
    const caseVisee = evenement.currentTarget as HTMLElement;
    this.#remplir(caseVisee, coteProche(evenement, caseVisee.getBoundingClientRect()));
  }

  protected sortir(evenement: PointerEvent): void {
    const caseVisee = evenement.currentTarget as HTMLElement;
    this.#vider(caseVisee, coteProche(evenement, caseVisee.getBoundingClientRect()));
  }

  protected viser(evenement: FocusEvent): void {
    const caseVisee = evenement.currentTarget as HTMLElement;
    if (!('plein' in caseVisee.dataset)) this.#remplir(caseVisee, BAS);
  }

  protected quitter(evenement: FocusEvent): void {
    this.#vider(evenement.currentTarget as HTMLElement, BAS);
  }

  #remplir(caseVisee: HTMLElement, cote: string): void {
    const encre = caseVisee.querySelector<HTMLElement>('[data-encre]');
    if (!encre) return;
    // Pose l'encre du bon côté sans transition, avant de la laisser entrer.
    encre.style.transition = 'none';
    encre.style.translate = cote;
    encre.getBoundingClientRect();
    encre.style.transition = '';
    encre.style.translate = '0 0';
    caseVisee.dataset['plein'] = '';
  }

  #vider(caseVisee: HTMLElement, cote: string): void {
    const encre = caseVisee.querySelector<HTMLElement>('[data-encre]');
    if (encre) encre.style.translate = cote;
    delete caseVisee.dataset['plein'];
  }
}
