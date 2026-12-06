/*
 * Décodage d'un QR code à partir d'une image (<img> déjà chargée).
 * ES5 uniquement (Safari 9). Dépend de jsQR (window.jsQR).
 *
 * L'iPad 2 (A5, 512 Mo) est lent : on enchaîne des essais du moins cher au plus cher.
 *  - D'abord une petite image (480 px) : c'est rapide, et la réduction lisse le bruit de la photo.
 *    C'est l'essai qui réussit le plus souvent.
 *  - Puis 800 px (QR petit dans la photo), puis 320 px (QR très grand / flou).
 *  - Enfin, la recherche d'un QR inversé (clair sur fond sombre), plus rare et deux fois plus coûteuse.
 * Mesures sur PC (photos simulées) : ~90 ms si trouvé du premier coup, ~1,2 s si aucun QR.
 *
 * ATTENTION : jsQR 1.4.0 plante avec inversionAttempts "onlyInvert" : on utilise "invertFirst".
 * Les essais sont espacés par setTimeout pour que l'écran puisse se rafraîchir.
 */
(function (global) {
  'use strict';

  var DEFAULT_PASSES = [
    { maxSide: 480, inversion: 'dontInvert' },
    { maxSide: 800, inversion: 'dontInvert' },
    { maxSide: 320, inversion: 'dontInvert' },
    { maxSide: 480, inversion: 'invertFirst' }
  ];

  var canvas = null;
  var ctx = null;

  function getContext() {
    if (!canvas) {
      canvas = document.createElement('canvas');
      ctx = canvas.getContext('2d');
    }
    return ctx;
  }

  function releaseCanvas() {
    // Libère la mémoire du canvas (important sur iOS).
    if (canvas) {
      canvas.width = 1;
      canvas.height = 1;
    }
  }

  function dims(img, maxSide) {
    var w = img.naturalWidth || img.width;
    var h = img.naturalHeight || img.height;
    var scale = Math.min(1, maxSide / Math.max(w, h));
    return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
  }

  function tryDecode(img, pass) {
    var d = dims(img, pass.maxSide);
    var c = getContext();
    canvas.width = d.w;
    canvas.height = d.h;
    c.drawImage(img, 0, 0, d.w, d.h);
    var pixels = c.getImageData(0, 0, d.w, d.h);
    return global.jsQR(pixels.data, d.w, d.h, { inversionAttempts: pass.inversion });
  }

  /*
   * decodeImage(img, callback[, options])
   *   callback(error, result) : result = { text, size: 'LxH', pass: n } ou null si rien trouvé.
   *   options.passes     : liste d'essais { maxSide, inversion } (sinon DEFAULT_PASSES)
   *   options.onProgress : function (numéroEssai, total) appelée avant chaque essai
   */
  function decodeImage(img, callback, options) {
    var opts = options || {};
    var passes = opts.passes || DEFAULT_PASSES;
    var tried = {};
    var index = 0;

    function finish(err, result) {
      releaseCanvas();
      callback(err, result);
    }

    function step() {
      if (index >= passes.length) {
        finish(null, null);
        return;
      }
      var pass = passes[index];
      index++;
      var d = dims(img, pass.maxSide);
      var key = d.w + 'x' + d.h + '/' + pass.inversion;
      // On saute un essai qui donnerait exactement le même calcul qu'un essai précédent.
      if (tried[key]) {
        step();
        return;
      }
      tried[key] = true;
      if (opts.onProgress) { opts.onProgress(index, passes.length); }

      // Laisse le navigateur afficher la progression avant le calcul (bloquant).
      setTimeout(function () {
        var code;
        try {
          code = tryDecode(img, pass);
        } catch (e) {
          finish(e, null);
          return;
        }
        if (code) {
          finish(null, { text: code.data, size: d.w + 'x' + d.h, pass: index });
        } else {
          step();
        }
      }, 30);
    }

    if (typeof global.jsQR !== 'function') {
      finish(new Error('jsQR non chargé'), null);
      return;
    }
    step();
  }

  global.QRDecoder = { decodeImage: decodeImage, DEFAULT_PASSES: DEFAULT_PASSES };
})(this);
