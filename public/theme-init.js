/*
  Thème du site : appliqué AVANT le premier rendu, pour qu'aucun éclair de mauvais thème n'apparaisse.
  Fichier externe (la CSP interdit les scripts en ligne : script-src 'self').
  Lit le cookie fonctionnel ngs_theme (clair, sombre ou systeme), pose data-theme sur <html> et la couleur
  de la barre du navigateur (meta theme-color, déclarée avant ce script dans index.html). Les deux couleurs
  sont celles de --color-canvas (src/styles/tokens.css) : le CSS n'est pas encore chargé ici.
  Le même choix est ensuite repris par ThemeService (src/app/core/theme/theme.service.ts) :
  les valeurs du cookie et des attributs doivent rester identiques dans les deux.

  Splash (ADR 0030) : joué une seule fois par onglet. Le premier chargement laisse une marque dans
  sessionStorage ; les suivants posent data-splash="vu" sur <html>, et index.html masque alors le splash
  avant le premier rendu. Stockage refusé par le navigateur : le splash rejoue, rien d'autre ne change.
*/
(function () {
  var racine = document.documentElement;
  var memorise = document.cookie.match(/(?:^|; )ngs_theme=(clair|sombre|systeme)/);
  var choix = memorise ? memorise[1] : 'systeme';
  var sombre =
    choix === 'sombre' ||
    (choix === 'systeme' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  racine.setAttribute('data-theme-choix', choix);
  if (sombre) {
    racine.setAttribute('data-theme', 'sombre');
  }
  var barre = document.querySelector('meta[name="theme-color"]');
  if (barre) {
    barre.setAttribute('content', sombre ? '#111113' : '#ffffff');
  }
  try {
    if (sessionStorage.getItem('ngs_splash')) {
      racine.setAttribute('data-splash', 'vu');
    } else {
      sessionStorage.setItem('ngs_splash', 'vu');
    }
  } catch (_erreur) {
    // Stockage indisponible : le splash est joué normalement.
  }
})();
