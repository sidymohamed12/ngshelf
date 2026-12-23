import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { imagesDemo } from '@apercus/images-demo';
import { BilletDetachableComponent } from '../billet-detachable.component';

const RETOUR_MS = 4200;

/** Scène de l'aperçu : un festival fictif. Le billet redevient neuf tout seul pour être rejoué (non livré). */
@Component({
  selector: 'ngs-demo',
  imports: [BilletDetachableComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-billet-detachable
        #billet
        data-hote
        titre="Nuit des lucioles"
        texte="Six groupes, une clairière et aucune lumière avant minuit. Trois cents places, pas une de plus."
        [image]="image"
        [mentions]="mentions"
        action="Réserver"
        confirmation="Place réservée"
        confirmationTexte="Votre billet part par e-mail."
        [resistance]="contexte.nombre('resistance', 100)"
        [(detache)]="detache"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly detache = signal(false);
  protected readonly image = imagesDemo('billet-detachable')[0]?.src ?? '';
  protected readonly mentions = [
    { libelle: 'Date', valeur: 'Samedi 20 juin' },
    { libelle: 'Portes', valeur: '19 h 30' },
    { libelle: 'Lieu', valeur: 'Bois de la Roche' },
  ];
  private readonly billet = viewChild.required('billet', { read: ElementRef<HTMLElement> });
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #minuterie: number | undefined;

  constructor() {
    const battement = creerBattement(6400);
    effect(() => {
      if (battement() > 0) this.billet().nativeElement.querySelector('button')?.click();
    });
    effect((nettoyer) => {
      if (!this.detache()) return;
      this.#minuterie = this.#fenetre?.setTimeout(() => this.detache.set(false), RETOUR_MS);
      nettoyer(() => this.#fenetre?.clearTimeout(this.#minuterie));
    });
    inject(DestroyRef).onDestroy(() => this.#fenetre?.clearTimeout(this.#minuterie));
  }
}
