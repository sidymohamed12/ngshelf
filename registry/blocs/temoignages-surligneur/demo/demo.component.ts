import { Component, effect, inject, signal } from '@angular/core';
import { ApercuService } from '@apercus/apercu.service';
import { creerBattement } from '@apercus/battement';
import { jouerUneFois } from '@apercus/demonstration';
import { imagesDemo } from '@apercus/images-demo';
import {
  TemoignageSurligne,
  TemoignagesSurligneurComponent,
} from '../temoignages-surligneur.component';

const TEXTES: readonly Omit<TemoignageSurligne, 'portrait'>[] = [
  {
    citation: 'On fermait à minuit pour compter la caisse. Maintenant, je dîne avec mes enfants.',
    surligne: 'je dîne avec mes enfants',
    nom: 'Moussa Diop',
    role: 'Épicier',
  },
  {
    citation: 'J’ai tout réglé depuis mon téléphone, debout, entre deux clients.',
    surligne: 'debout, entre deux clients',
    nom: 'Cheikh Fall',
    role: 'Coiffeur',
  },
  {
    citation: 'Le premier mois, j’ai retrouvé trois factures que personne n’avait payées.',
    surligne: 'trois factures que personne n’avait payées',
    nom: 'Aminata Sarr',
    role: 'Fleuriste',
  },
  {
    citation: 'Mon comptable m’a demandé ce que j’avais changé.',
    surligne: 'ce que j’avais changé',
    nom: 'Ibrahima Ba',
    role: 'Menuisier',
  },
];

/** Scène de l'aperçu : les clients fictifs d'un logiciel de caisse. Personnages et propos inventés. */
@Component({
  selector: 'ngs-demo',
  imports: [TemoignagesSurligneurComponent],
  template: `
    <div class="piece" style="--largeur-scene: 100%">
      <ngs-temoignages-surligneur
        data-hote
        titre="Ce que la caisse a changé pour eux"
        [temoignages]="temoignages"
        [(actif)]="actif"
        [animations]="contexte.animations()"
      />
    </div>
  `,
})
export class DemoComponent {
  protected readonly contexte = inject(ApercuService);
  protected readonly actif = signal(0);
  protected readonly temoignages: readonly TemoignageSurligne[] = TEXTES.map((texte, i) => ({
    ...texte,
    portrait: imagesDemo('temoignages-surligneur')[i]?.src ?? '',
  }));

  constructor() {
    const battement = creerBattement(3600);
    effect(() => this.actif.set(battement() % TEXTES.length));
    jouerUneFois([{ apres: 1600, faire: () => this.actif.set(1) }], () => undefined);
  }
}
