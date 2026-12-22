import { DOCUMENT, InjectionToken, inject } from '@angular/core';
import { ORIGINE_APERCUS_CONFIGUREE } from '@core/config/apercus.config';

/** Origine opaque : l'aperçu n'a accès à rien, mais le navigateur ne met pas ses fichiers en cache. */
const SANDBOX_OPAQUE = 'allow-scripts';
/** Origine dédiée : l'aperçu garde la sienne, donc le cache HTTP, et reste étranger au site. */
const SANDBOX_ORIGINE_DEDIEE = 'allow-scripts allow-same-origin';

/**
 * Origine dédiée utilisable, ou `null`. Refuse celle du site : avec `allow-same-origin`, le code d'une
 * ressource y aurait les droits du site et pourrait retirer sa propre sandbox.
 */
export function origineDediee(
  configuree: string | null,
  origineDuSite: string | undefined,
): string | null {
  if (configuree === null || !URL.canParse(configuree)) return null;
  const { origin } = new URL(configuree);
  return origin === 'null' || origin === origineDuSite ? null : origin;
}

/** Origine dédiée des aperçus (ADR 0031) ; `null` = servis par le site, en origine opaque. */
export const ORIGINE_APERCUS = new InjectionToken<string | null>('ORIGINE_APERCUS', {
  factory: () =>
    origineDediee(ORIGINE_APERCUS_CONFIGUREE, inject(DOCUMENT).defaultView?.location?.origin),
});

/**
 * Charge un aperçu : pose la sandbox qui convient à l'origine, puis l'adresse (dans cet ordre, la sandbox ne
 * vaut que pour la navigation suivante). Impératif : Angular refuse de lier `sandbox` et `src` d'une iframe.
 */
export function chargerApercu(
  iframe: HTMLIFrameElement,
  origine: string | null,
  chemin: string,
): void {
  iframe.setAttribute('sandbox', origine === null ? SANDBOX_OPAQUE : SANDBOX_ORIGINE_DEDIEE);
  iframe.src = `${origine ?? ''}${chemin}`;
}
