/*
 * Scan QR : interface de l'application.
 * ES5 uniquement, pour Safari 9 (iPad 2, iOS 9.3.5) :
 * pas de let/const, pas de fonctions fléchées, pas de classes, pas de template literals.
 */
(function (global) {
  'use strict';

  var HISTORY_KEY = 'scanqr.history.v1';
  var HISTORY_MAX = 30;

  var doc = global.document;
  var nav = global.navigator;
  var URLApi = global.URL || global.webkitURL;

  function byId(id) { return doc.getElementById(id); }

  var els = {
    file: byId('file'),
    status: byId('status'),
    statusText: byId('status-text'),
    result: byId('result'),
    resultTitle: byId('result-title'),
    resultText: byId('result-text'),
    resultExtra: byId('result-extra'),
    resultActions: byId('result-actions'),
    preview: byId('preview'),
    history: byId('history'),
    historyList: byId('history-list'),
    historyClear: byId('history-clear'),
    installBtn: byId('install-btn'),
    installOverlay: byId('install-overlay'),
    installClose: byId('install-close')
  };

  var lastObjectUrl = null;

  /* ---------- Utilitaires d'affichage ---------- */

  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }

  function clear(el) {
    while (el.firstChild) { el.removeChild(el.firstChild); }
  }

  function setStatus(text, kind) {
    if (!text) {
      hide(els.status);
      return;
    }
    els.statusText.textContent = text;
    els.status.className = 'status status-' + (kind || 'info');
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function formatDate(ts) {
    var d = new Date(ts);
    return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  /* ---------- Interprétation du contenu ---------- */

  function parseWifi(text) {
    // Format : WIFI:T:WPA;S:MonReseau;P:motdepasse;H:false;;
    var body = text.replace(/^WIFI:/i, '');
    var fields = {};
    var re = /([A-Z]):((?:\\.|[^;\\])*);/gi;
    var m;
    while ((m = re.exec(body)) !== null) {
      fields[m[1].toUpperCase()] = m[2].replace(/\\(.)/g, '$1');
    }
    return fields;
  }

  function classify(text) {
    var t = (text || '').replace(/^\s+|\s+$/g, '');
    if (/^https?:\/\/\S+$/i.test(t)) {
      return { type: 'url', title: 'Lien', href: t, label: 'Ouvrir le lien' };
    }
    if (/^www\.\S+\.\S+$/i.test(t)) {
      return { type: 'url', title: 'Lien', href: 'http://' + t, label: 'Ouvrir le lien' };
    }
    if (/^mailto:\S+$/i.test(t)) {
      return { type: 'mail', title: 'Adresse e-mail', href: t, label: 'Écrire un e-mail' };
    }
    if (/^WIFI:/i.test(t)) {
      var w = parseWifi(t);
      var lines = [];
      if (w.S) { lines.push('Réseau : ' + w.S); }
      if (w.P) { lines.push('Mot de passe : ' + w.P); }
      if (w.T) { lines.push('Sécurité : ' + w.T); }
      lines.push('Pour vous connecter : Réglages > Wi-Fi, puis choisissez ce réseau.');
      return { type: 'wifi', title: 'Réseau Wi-Fi', extra: lines };
    }
    if (/^tel:/i.test(t)) {
      return { type: 'tel', title: 'Numéro de téléphone' };
    }
    if (/^BEGIN:VCARD/i.test(t)) {
      return { type: 'vcard', title: 'Carte de contact' };
    }
    return { type: 'text', title: 'Texte' };
  }

  /* ---------- Résultat ---------- */

  function renderResult(text) {
    var info = classify(text);
    els.resultTitle.textContent = info.title;
    els.resultText.textContent = text;

    clear(els.resultExtra);
    if (info.extra) {
      for (var i = 0; i < info.extra.length; i++) {
        var p = doc.createElement('p');
        p.textContent = info.extra[i];
        els.resultExtra.appendChild(p);
      }
    }

    clear(els.resultActions);
    if (info.href) {
      var a = doc.createElement('a');
      a.className = 'btn btn-primary';
      a.href = info.href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = info.label;
      els.resultActions.appendChild(a);
    }

    show(els.result);
    // Fait défiler jusqu'au résultat (utile en mode portrait).
    try { els.result.scrollIntoView(true); } catch (e) { /* rien */ }
  }

  /* ---------- Historique (localStorage) ---------- */

  function loadHistory() {
    try {
      var raw = global.localStorage.getItem(HISTORY_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Object.prototype.toString.call(list) === '[object Array]' ? list : [];
    } catch (e) {
      return [];
    }
  }

  function saveHistory(list) {
    try {
      global.localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    } catch (e) { /* Navigation privée ou stockage plein : on ignore. */ }
  }

  function addToHistory(text) {
    var list = loadHistory();
    var filtered = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].t !== text) { filtered.push(list[i]); }
    }
    filtered.unshift({ t: text, d: new Date().getTime() });
    saveHistory(filtered.slice(0, HISTORY_MAX));
    renderHistory();
  }

  function renderHistory() {
    var list = loadHistory();
    clear(els.historyList);
    if (!list.length) {
      hide(els.history);
      return;
    }
    for (var i = 0; i < list.length; i++) {
      (function (item) {
        var li = doc.createElement('li');
        var date = doc.createElement('span');
        date.className = 'history-date';
        date.textContent = formatDate(item.d);
        var txt = doc.createElement('span');
        txt.className = 'history-text';
        txt.textContent = item.t;
        li.appendChild(date);
        li.appendChild(txt);
        li.onclick = function () {
          hide(els.preview);
          setStatus('');
          renderResult(item.t);
        };
        els.historyList.appendChild(li);
      })(list[i]);
    }
    show(els.history);
  }

  /* ---------- Scan ---------- */

  function onFileChange() {
    var file = els.file.files && els.file.files[0];
    if (!file) { return; }

    hide(els.result);
    setStatus('Analyse de la photo…', 'busy');

    if (lastObjectUrl) {
      try { URLApi.revokeObjectURL(lastObjectUrl); } catch (e) { /* rien */ }
    }
    lastObjectUrl = URLApi.createObjectURL(file);

    var img = new Image();
    img.onload = function () {
      els.preview.src = lastObjectUrl;
      show(els.preview);
      var onProgress = function (n, total) {
        setStatus(n === 1 ? 'Analyse de la photo…' : 'Analyse de la photo… (essai ' + n + '/' + total + ')', 'busy');
      };
      global.QRDecoder.decodeImage(img, function (err, result) {
        // Permet de rechoisir la même photo ensuite.
        try { els.file.value = ''; } catch (e) { /* rien */ }
        if (err) {
          setStatus('Erreur pendant l\'analyse : ' + err.message, 'error');
          return;
        }
        if (!result) {
          setStatus('Aucun QR code trouvé. Reprenez la photo plus loin (environ 30 cm), bien éclairée et nette.', 'error');
          return;
        }
        setStatus('');
        renderResult(result.text);
        addToHistory(result.text);
      }, { onProgress: onProgress });
    };
    img.onerror = function () {
      try { els.file.value = ''; } catch (e) { /* rien */ }
      setStatus('Impossible de lire cette image.', 'error');
    };
    img.src = lastObjectUrl;
  }

  /* ---------- Installation sur l'écran d'accueil ---------- */

  function isStandalone() {
    return nav.standalone === true;
  }

  function deviceKind() {
    var ua = nav.userAgent || '';
    if (/iPad/.test(ua)) { return 'ipad'; }
    if (/iPhone|iPod/.test(ua)) { return 'iphone'; }
    return 'other';
  }

  function openInstall() {
    els.installOverlay.className = 'overlay overlay-' + deviceKind();
  }

  function closeInstall() {
    els.installOverlay.className = 'overlay hidden';
  }

  /* ---------- Démarrage ---------- */

  function init() {
    els.file.onchange = onFileChange;

    els.historyClear.onclick = function () {
      if (global.confirm('Effacer tout l\'historique ?')) {
        saveHistory([]);
        renderHistory();
      }
    };

    if (isStandalone()) {
      doc.documentElement.className += ' standalone';
      hide(els.installBtn);
    } else {
      show(els.installBtn);
      els.installBtn.onclick = openInstall;
      els.installClose.onclick = closeInstall;
      els.installOverlay.onclick = function (e) {
        if (e.target === els.installOverlay) { closeInstall(); }
      };
    }

    renderHistory();
  }

  init();
})(this);
