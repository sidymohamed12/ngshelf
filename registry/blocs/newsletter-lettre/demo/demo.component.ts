import {
  Component,
  ElementRef,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { NewsletterLettreComponent } from '../newsletter-lettre.component';

/** Scène de l'aperçu : la lettre d'une pépinière fictive. Rien n'est envoyé. Dans une case, l'inscription se joue seule (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [NewsletterLettreComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      @for (tour of [tour()]; track tour) {
        <ngs-newsletter-lettre
          #lettre
          data-hote
          titre="Le jardin, une fois par mois"
          texte="Ce qu’il faut semer, tailler ou laisser tranquille. Une page, pas de publicité."
          apercu="En janvier, on ne fait presque rien. C’est le bon moment pour affûter les sécateurs et commander les graines."
          [animations]="contexte.animations()"
        />
      }
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  /** Change à chaque boucle : la lettre repart à neuf. */
  protected readonly tour = signal(0);
  private readonly lettre = viewChild<unknown, ElementRef<HTMLElement>>('lettre', {
    read: ElementRef,
  });

  constructor() {
    const battement = creerBattement(1500);
    effect(() => {
      const temps = battement();
      if (!temps) return;
      const pas = temps % 5;
      untracked(() => {
        if (pas === 0) this.tour.update((tour) => tour + 1);
        if (pas === 1) this.#poster();
      });
    });
  }

  #poster(): void {
    const hote = this.lettre()?.nativeElement;
    const champ = hote?.querySelector('input');
    if (champ) champ.value = 'awa@exemple.sn';
    hote?.querySelector('form')?.requestSubmit();
  }
}
