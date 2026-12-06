/*
 * Polyfills pour Safari 9 (iOS 9).
 * jsQR appelle Uint8ClampedArray.from et des méthodes de tableau sur les
 * typed arrays (forEach, slice...), qui n'existent qu'à partir de Safari 10.
 * Ce fichier doit être chargé AVANT jsQR.js. Il est écrit en ES5 uniquement.
 */
(function (global) {
  'use strict';

  var AP = Array.prototype;
  var NAMES = ['Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array',
    'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array'];

  function define(obj, name, fn) {
    if (obj[name]) { return; }
    try {
      Object.defineProperty(obj, name, { value: fn, writable: true, configurable: true, enumerable: false });
    } catch (e) {
      obj[name] = fn;
    }
  }

  // Méthodes dont le résultat n'est pas un tableau : on délègue à Array.prototype.
  var DELEGATED = ['forEach', 'every', 'some', 'reduce', 'reduceRight', 'indexOf', 'lastIndexOf',
    'join', 'find', 'findIndex', 'includes', 'fill', 'reverse'];

  function numericCompare(a, b) { return a - b; }

  function patch(C) {
    var P = C.prototype;

    define(C, 'from', function (src, mapFn, thisArg) {
      var len = src.length >>> 0;
      var out = new C(len);
      for (var i = 0; i < len; i++) {
        out[i] = mapFn ? mapFn.call(thisArg, src[i], i) : src[i];
      }
      return out;
    });

    define(C, 'of', function () {
      return C.from(arguments);
    });

    for (var i = 0; i < DELEGATED.length; i++) {
      (function (name) {
        if (AP[name]) {
          define(P, name, function () { return AP[name].apply(this, arguments); });
        }
      })(DELEGATED[i]);
    }

    // Méthodes qui doivent renvoyer un typed array du même type.
    define(P, 'slice', function () { return new C(AP.slice.apply(this, arguments)); });
    define(P, 'map', function () { return new C(AP.map.apply(this, arguments)); });
    define(P, 'filter', function () { return new C(AP.filter.apply(this, arguments)); });

    // Le tri par défaut d'un typed array est numérique (pas alphabétique).
    define(P, 'sort', function (cmp) {
      var arr = AP.slice.call(this).sort(cmp || numericCompare);
      for (var j = 0; j < arr.length; j++) { this[j] = arr[j]; }
      return this;
    });
  }

  for (var n = 0; n < NAMES.length; n++) {
    if (global[NAMES[n]]) { patch(global[NAMES[n]]); }
  }
})(this);
