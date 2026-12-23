import { DOCUMENT, Signal, afterNextRender, effect, inject, signal } from '@angular/core';
import { ApercuService } from './apercu.service';

/**
 * Compteur qui avance tout seul dans une case de la planche, pour les ressources qui attendent un geste
 * (survol, envoi, changement de période) : la case montre l'effet sans que le visiteur la touche. Immobile
 * sur la fiche, quand le visiteur a pris la main, et quand les animations sont coupées. Jamais livré.
 */
export function creerBattement(periodeMs: number): Signal<number> {
  const fenetre = inject(DOCUMENT).defaultView;
  const contexte = inject(ApercuService);
  const valeur = signal(0);
  const pret = signal(false);
  afterNextRender(() => pret.set(true));
  effect((nettoyer) => {
    const joue = contexte.vignette() && !contexte.manipulation() && contexte.animations();
    if (!pret() || !fenetre || !joue) return;
    const minuterie = fenetre.setInterval(() => valeur.update((v) => v + 1), periodeMs);
    nettoyer(() => fenetre.clearInterval(minuterie));
  });
  return valeur.asReadonly();
}
