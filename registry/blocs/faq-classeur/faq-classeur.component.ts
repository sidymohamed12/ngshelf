import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  input,
  model,
  viewChildren,
} from '@angular/core';

export interface QuestionClasseur {
  readonly question: string;
  readonly reponse: string;
}

let compteur = 0;

/** Secousse des voisins : force au plus près, puis retard et perte par dossier d'écart. */
const SECOUSSE_PX = 16;
const RETARD_MS = 38;
const PERTE = 0.62;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Questions rangées dans un classeur : chaque question est l'onglet d'un dossier. L'ouvrir en fait sortir la
 * feuille de réponse, et les dossiers voisins encaissent la secousse. Un seul dossier ouvert à la fois ;
 * les onglets sont de vrais boutons de dépliage. Mouvement coupé ou réduit : ouverture immédiate.
 */
@Component({
  selector: 'ngs-faq-classeur',
  templateUrl: './faq-classeur.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FaqClasseurComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly questions = input.required<readonly QuestionClasseur[]>();
  /** Rang du dossier ouvert, ou -1 si tout est rangé. Liaison `[(ouvert)]`. */
  readonly ouvert = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-faq-classeur-' + compteur++;
  private readonly dossiers = viewChildren<ElementRef<HTMLElement>>('dossier');

  protected basculer(rang: number): void {
    this.ouvert.update((ouvert) => (ouvert === rang ? -1 : rang));
    this.#secouer(rang);
  }

  /** Les dossiers du dessous plongent, ceux du dessus se soulèvent, de moins en moins loin. */
  #secouer(rang: number): void {
    this.dossiers().forEach(({ nativeElement: dossier }, i) => {
      const ecart = i - rang;
      if (!ecart || typeof dossier.animate !== 'function') return;
      if (!mouvementPermis(dossier, this.animations())) return;
      const force = Math.sign(ecart) * SECOUSSE_PX * PERTE ** (Math.abs(ecart) - 1);
      dossier.animate(
        [
          { translate: '0 0' },
          { translate: `0 ${force}px`, offset: 0.28 },
          { translate: `0 ${-force * 0.35}px`, offset: 0.62 },
          { translate: '0 0' },
        ],
        { duration: 560, delay: Math.abs(ecart) * RETARD_MS, easing: 'ease-out' },
      );
    });
  }
}
