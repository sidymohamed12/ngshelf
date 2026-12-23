import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { NoteVisageComponent } from '../note-visage.component';

const NOTES = [4, 1, 5, 2, 3] as const;

/** Scène de l'aperçu : l'avis sur une commande. Dans une case, les notes défilent seules (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NoteVisageComponent],
  template: `
    <div class="piece">
      <ngs-note-visage
        data-hote
        label="Comment était votre commande&nbsp;?"
        [(note)]="note"
        [elasticite]="contexte.nombre('elasticite', 60)"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly note = signal<number | null>(NOTES[0]);

  constructor() {
    const battement = creerBattement(1500);
    effect(() => this.note.set(NOTES[battement() % NOTES.length] ?? NOTES[0]));
    jouerUneFois(
      [1, 5, 4].map((note) => ({ apres: 1000, faire: () => this.note.set(note) })),
      () => undefined,
    );
  }
}
