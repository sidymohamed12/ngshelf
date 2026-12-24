import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  input,
  signal,
  viewChild,
} from '@angular/core';

let compteur = 0;

const MARGE_PX = 12;

/**
 * Mot dont la définition s'ouvre au survol, au focus ou au toucher ; Échap la ferme. Elle décrit le mot aux
 * lecteurs d'écran. Mouvement coupé ou réduit : elle s'affiche d'un coup.
 */
@Component({
  selector: 'ngs-infobulle-definition',
  templateUrl: './infobulle-definition.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InfobulleDefinitionComponent {
  readonly definition = input.required<string>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-infobulle-definition-' + compteur++;
  protected readonly ouverte = signal(false);
  private readonly bulle = viewChild.required<ElementRef<HTMLElement>>('bulle');
  private readonly mot = viewChild.required<ElementRef<HTMLElement>>('mot');

  protected ouvrir(): void {
    this.#recaler();
    this.ouverte.set(true);
  }

  protected survoler(evenement: PointerEvent, dedans: boolean): void {
    if (evenement.pointerType === 'touch') return;
    if (dedans) this.ouvrir();
    else this.ouverte.set(false);
  }

  /** Décale la bulle pour qu'elle reste dans la page. */
  #recaler(): void {
    const bulle = this.bulle().nativeElement;
    const { left, width } = this.mot().nativeElement.getBoundingClientRect();
    const largeur = bulle.ownerDocument.documentElement.clientWidth;
    const demie = bulle.offsetWidth / 2;
    const centre = left + width / 2;
    const voulu = Math.min(Math.max(centre, demie + MARGE_PX), largeur - demie - MARGE_PX);
    bulle.style.setProperty('--dx', `${Math.round(voulu - centre)}px`);
  }
}
