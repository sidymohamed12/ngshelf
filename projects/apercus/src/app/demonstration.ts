import {
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ApercuService } from './apercu.service';

export interface EtapeDemonstration {
  /** Attente avant l'étape, en millisecondes. */
  readonly apres: number;
  readonly faire: () => void;
}

const PART_VISIBLE = 0.5;

/**
 * Sur la fiche, joue une seule fois l'effet d'une ressource qui attend un geste, quand l'aperçu entre dans
 * l'écran : le visiteur voit de quoi il s'agit, puis essaie lui-même. Le premier clic ou la première touche
 * l'interrompt et appelle `revenir`. Dans une case, c'est `creerBattement` qui joue. Jamais livré.
 */
export function jouerUneFois(etapes: readonly EtapeDemonstration[], revenir: () => void): void {
  const document = inject(DOCUMENT);
  const contexte = inject(ApercuService);
  const hote = inject<ElementRef<HTMLElement>>(ElementRef);
  const pret = signal(false);
  let minuterie: number | undefined;
  let commencee = false;
  let finie = false;
  let observateur: IntersectionObserver | undefined;

  const arreter = (): void => {
    finie = true;
    observateur?.disconnect();
    document.defaultView?.clearTimeout(minuterie);
    document.removeEventListener('pointerdown', interrompre, { capture: true });
    document.removeEventListener('keydown', interrompre, { capture: true });
  };
  const interrompre = (): void => {
    const enCours = commencee && !finie;
    arreter();
    if (enCours) revenir();
  };
  const jouer = (rang: number): void => {
    const etape = etapes[rang];
    if (!etape) return arreter();
    minuterie = document.defaultView?.setTimeout(() => {
      commencee = true;
      etape.faire();
      jouer(rang + 1);
    }, etape.apres);
  };

  afterNextRender(() => pret.set(true));
  effect(() => {
    if (!pret() || finie || observateur) return;
    if (contexte.vignette() || !contexte.animations()) return;
    if (typeof IntersectionObserver === 'undefined') return;
    document.addEventListener('pointerdown', interrompre, { capture: true });
    document.addEventListener('keydown', interrompre, { capture: true });
    observateur = new IntersectionObserver(
      (entrees) => {
        if (!entrees.some((entree) => entree.isIntersecting)) return;
        observateur?.disconnect();
        jouer(0);
      },
      { threshold: PART_VISIBLE },
    );
    observateur.observe(hote.nativeElement);
  });
  inject(DestroyRef).onDestroy(arreter);
}
