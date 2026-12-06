/*
 * Mode app (lancé depuis l'écran d'accueil, navigator.standalone === true).
 * ES5 uniquement (Safari 9, et Safari 5 sur iPad 1).
 *
 * Sur les anciens iOS, en mode plein écran, un lien <a href> classique s'ouvre TOUJOURS dans Safari,
 * même vers une page du même site : on sort de l'app. Parade : on intercepte les clics sur les liens
 * internes et on change de page par JavaScript (location.href), ce qui reste dans la fenêtre de l'app.
 *
 * Ne sont PAS interceptés (ils doivent continuer à ouvrir Safari ou à faire leur action) :
 *  - les liens target="_blank" (ex. « Ouvrir le lien » d'un QR code) ;
 *  - les liens vers un autre site, ou mailto:, tel:... ;
 *  - les liens "#..." (ex. boutons FR | EN, qui ont leur propre gestionnaire).
 */
(function (global) {
  'use strict';

  var doc = global.document;
  var nav = global.navigator;

  if (!nav || nav.standalone !== true) { return; }

  function findLink(el) {
    while (el && el !== doc) {
      if (el.nodeName && el.nodeName.toLowerCase() === 'a') { return el; }
      el = el.parentNode;
    }
    return null;
  }

  function sameOrigin(a) {
    // a.protocol / a.host sont calculés par le navigateur à partir du href résolu.
    return a.protocol === global.location.protocol && a.host === global.location.host;
  }

  doc.addEventListener('click', function (e) {
    var a = findLink(e.target);
    if (!a) { return; }
    var raw = a.getAttribute('href');
    if (!raw || raw.charAt(0) === '#') { return; }
    if (a.getAttribute('target') === '_blank') { return; }
    if (!/^https?:$/.test(a.protocol) || !sameOrigin(a)) { return; }
    if (e.defaultPrevented) { return; }
    e.preventDefault();
    global.location.href = a.href;
  }, false);
})(this);
