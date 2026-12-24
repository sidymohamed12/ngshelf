import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  signal,
} from '@angular/core';

/**
 * Groupe de cases natives avec une case « tout ». Mouvement coupé ou réduit : elles changent d'un coup.
 */
@Component({
  selector: 'ngs-cases-cascade',
  templateUrl: './cases-cascade.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CasesCascadeComponent {
  readonly libelle = input.required<string>();
  readonly options = input.required<readonly string[]>();
  /** Options cochées, à liaison bidirectionnelle `[(choisies)]`. */
  readonly choisies = model<readonly string[]>([]);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  /** Vrai quand la case « tout » vient d'agir : les lignes changent alors en cascade. */
  protected readonly cascade = signal(false);
  protected readonly etatTout = computed(() => {
    const nombre = this.choisies().length;
    if (!nombre) return 'aucune';
    return nombre === this.options().length ? 'toutes' : 'partie';
  });

  protected toutBasculer(): void {
    this.cascade.set(true);
    this.choisies.set(this.etatTout() === 'toutes' ? [] : [...this.options()]);
  }

  protected basculer(option: string): void {
    this.cascade.set(false);
    const choisies = new Set(this.choisies());
    if (!choisies.delete(option)) choisies.add(option);
    this.choisies.set(this.options().filter((une) => choisies.has(une)));
  }
}
