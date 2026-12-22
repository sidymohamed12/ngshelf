/**
 * Origine dédiée de l'application d'aperçus (ADR 0031), sans barre finale. `null` : les aperçus sont servis
 * par le site sous `/apercu/`, dans une origine opaque que le navigateur ne met jamais en cache.
 * À renseigner seulement quand l'hôte dédié existe (étapes dans l'ADR 0031). En développement, ce fichier
 * est remplacé par `apercus.config.dev.ts` (angular.json).
 */
export const ORIGINE_APERCUS_CONFIGUREE: string | null = null;
