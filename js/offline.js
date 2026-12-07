/*
 * Mode hors connexion (AppCache) : applique automatiquement les mises à jour du site.
 * ES5 uniquement (Safari 9, et Safari 5 sur iPad 1).
 *
 * Avec l'AppCache, l'iPad affiche d'abord la version gardée en mémoire, puis vérifie en arrière-plan
 * si offline.appcache a changé. Si oui, il télécharge la nouvelle version (événement « updateready ») :
 * on l'active et on recharge la page, sauf si l'utilisateur est en train de scanner ou de lire un résultat
 * (la nouvelle version s'affichera alors au prochain lancement).
 *
 * Les navigateurs récents n'ont plus d'AppCache : window.applicationCache est absent, ce script ne fait rien.
 */
(function (global) {
  'use strict';

  var cache = global.applicationCache;
  if (!cache || !cache.addEventListener) { return; }

  function isVisible(id) {
    var el = global.document.getElementById(id);
    return !!el && !/(^|\s)hidden(\s|$)/.test(el.className);
  }

  // Ne pas recharger sous les yeux de l'utilisateur : scan en cours ou résultat affiché.
  function userIsBusy() {
    var status = global.document.getElementById('status');
    var scanning = !!status && /status-busy/.test(status.className) && isVisible('status');
    return scanning || isVisible('result');
  }

  function onUpdateReady() {
    try { cache.swapCache(); } catch (e) { /* déjà activée */ }
    if (!userIsBusy()) {
      global.location.reload();
    }
  }

  cache.addEventListener('updateready', onUpdateReady, false);
  // La mise à jour a pu se terminer avant le chargement de ce script.
  if (cache.status === cache.UPDATEREADY) { onUpdateReady(); }
})(this);
