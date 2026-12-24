import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';

let compteur = 0;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Liste déroulante selon le modèle « listbox » : flèches, Début, Fin, Entrée, Échap et première lettre.
 * Mouvement coupé ou réduit : la liste s'ouvre et le choix se pose d'un coup.
 */
@Component({
  selector: 'ngs-selecteur-envol',
  templateUrl: './selecteur-envol.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelecteurEnvolComponent {
  readonly libelle = input.required<string>();
  readonly options = input.required<readonly string[]>();
  readonly invite = input('Choisir');
  /** Option choisie, à liaison bidirectionnelle `[(valeur)]`. */
  readonly valeur = model('');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-selecteur-envol-' + compteur++;
  protected readonly ouverte = signal(false);
  protected readonly visee = signal(0);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #injecteur = inject(Injector);
  private readonly bouton = viewChild.required<ElementRef<HTMLElement>>('bouton');
  private readonly texte = viewChild.required<ElementRef<HTMLElement>>('texte');

  protected basculer(): void {
    if (!this.ouverte()) this.visee.set(Math.max(this.options().indexOf(this.valeur()), 0));
    this.ouverte.update((ouverte) => !ouverte);
  }

  protected quitter({ relatedTarget }: FocusEvent): void {
    if (!this.#hote.contains(relatedTarget as Node | null)) this.ouverte.set(false);
  }

  protected frapper(evenement: KeyboardEvent): void {
    const { key } = evenement;
    if (!this.ouverte()) {
      if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
      evenement.preventDefault();
      return this.basculer();
    }
    const dernier = this.options().length - 1;
    const actions: Readonly<Record<string, () => void>> = {
      ArrowDown: () => this.visee.update((rang) => Math.min(rang + 1, dernier)),
      ArrowUp: () => this.visee.update((rang) => Math.max(rang - 1, 0)),
      Home: () => this.visee.set(0),
      End: () => this.visee.set(dernier),
      Escape: () => this.ouverte.set(false),
      Enter: () => this.choisir(this.visee()),
      ' ': () => this.choisir(this.visee()),
    };
    const action = actions[key] ?? this.#chercher(key);
    if (!action) return;
    evenement.preventDefault();
    action();
  }

  protected choisir(rang: number): void {
    const option = this.options()[rang];
    if (option === undefined) return;
    const depart = this.#hote.querySelectorAll('[data-mot]')[rang]?.getBoundingClientRect();
    this.valeur.set(option);
    this.ouverte.set(false);
    this.bouton().nativeElement.focus({ preventScroll: true });
    if (!depart || !mouvementPermis(this.#hote, this.animations())) return;
    afterNextRender(() => this.#voler(depart), { injector: this.#injecteur });
  }

  /** Première lettre : vise la prochaine option qui commence ainsi. */
  #chercher(lettre: string): (() => void) | undefined {
    if (lettre.length !== 1) return undefined;
    const options = this.options();
    const suite = options.map((_, i) => (this.visee() + 1 + i) % options.length);
    const rang = suite.find((i) => options[i]?.toLowerCase().startsWith(lettre.toLowerCase()));
    return rang === undefined ? undefined : () => this.visee.set(rang);
  }

  /** Le texte part de l'option et rejoint le champ. */
  #voler(depart: DOMRect): void {
    const texte = this.texte().nativeElement;
    const arrivee = texte.getBoundingClientRect();
    const [x, y] = [depart.left - arrivee.left, depart.top - arrivee.top];
    texte.animate?.(
      [
        { transform: `translate(${x}px, ${y}px)` },
        { transform: `translate(${x * 0.3}px, ${y * 0.3 - 10}px) rotate(-3deg)`, offset: 0.5 },
        { transform: 'none' },
      ],
      { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }
}
