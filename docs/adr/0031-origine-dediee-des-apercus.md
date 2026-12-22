# 0031 — Origine dédiée des aperçus, pour les mettre en cache

## Statut

accepté pour le développement (2026-12-22, demande de Sidy) ; **proposé pour la production**, où l'hôte dédié reste à créer. Amende les ADR 0003 et 0010 (sandbox et contrôle de l'origine) quand une origine dédiée est configurée.

## Contexte

L'ADR 0015 suppose que l'application d'aperçus est « en cache HTTP après la première vignette ». C'est faux : l'iframe `sandbox="allow-scripts"` a une origine opaque, nouvelle à chaque chargement, et le navigateur isole son cache. Mesuré le 2026-12-22 dans Chrome avec les en-têtes de production : cinq aperçus de suite téléchargent `main.js` cinq fois ; depuis une autre origine avec `allow-same-origin`, une seule fois.

## Options

1. **`allow-same-origin` sur l'origine du site.** Refusé : le code d'une ressource aurait les droits du site et pourrait retirer sa sandbox.
2. **Origine dédiée avec `allow-same-origin`.** Le cache fonctionne ; la règle de même origine sépare toujours l'aperçu du site. L'aperçu peut utiliser le stockage de son propre hôte, partagé entre les ressources.
3. **Ne rien changer.** Chaque aperçu retélécharge environ 130 Ko compressés.

## Décision

Option 2, réglée par `ORIGINE_APERCUS_CONFIGUREE` (`src/app/core/config/apercus.config.ts`).

1. `null` (production actuelle) : rien ne change, `/apercu/` du site et origine opaque.
2. Développement : `http://localhost:4201`, le serveur d'aperçus de `npm start` (`apercus.config.dev.ts`).
3. `origineDediee` refuse l'origine du site elle-même : `allow-same-origin` n'est jamais posé dans ce cas.
4. Messages : le site n'accepte que l'origine dédiée et l'utilise comme `targetOrigin` à la place de `'*'`.

## Activer en production

1. Servir `dist/apercus/browser` sous `/apercu/` sur un hôte à part, sans autre contenu ni cookie sensible.
2. Sur cet hôte, reprendre les en-têtes de `/apercu/*` avec `sandbox allow-scripts allow-same-origin` et l'adresse du site dans `frame-ancestors`.
3. Ajouter l'adresse du site à `ORIGINES_SITE` (`projects/apercus/src/app/origines.ts`).
4. Dans `public/_headers`, ajouter l'hôte à `frame-src` de la CSP du site (`npm run verifier:dist` échoue s'il manque), puis renseigner `ORIGINE_APERCUS_CONFIGUREE`.

## Conséquences

- En local, les cookies de `localhost` sont communs à tous les ports : une ressource en développement peut lire ceux du site local.
- Sans le serveur des aperçus, l'iframe locale montre l'erreur de connexion du navigateur ; la case garde son icône et la fiche son état d'erreur, après 10 s.
