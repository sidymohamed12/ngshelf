import { SITE } from '@core/config/site.config';

/**
 * Origines du site autorisées à envoyer des messages à l'aperçu (ADR 0010, décision 4), en plus de l'hôte
 * qui sert l'aperçu (`originesAdmises`) : la production quand l'adresse est connue, les ports de
 * développement et de prévisualisation locale. Utile quand l'aperçu a une origine dédiée (ADR 0031).
 * Un message venu d'une autre origine est ignoré ; au pire, une page locale pose les 12 variables du contrat.
 */
export const ORIGINES_SITE: readonly string[] = [
  ...(SITE.url ? [SITE.url] : []),
  'http://localhost:4200',
  'http://localhost:4300',
  'http://127.0.0.1:4200',
  'http://127.0.0.1:4300',
];

/**
 * Ajoute l'hôte qui sert l'aperçu : sous `/apercu/`, c'est le site lui-même, quelle que soit son adresse
 * (production, préproduction, aperçu de pull request). `location.origin` garde l'adresse du document même
 * quand la sandbox rend son origine opaque.
 */
export function originesAdmises(origineDuDocument: string): readonly string[] {
  return [...ORIGINES_SITE, origineDuDocument];
}
