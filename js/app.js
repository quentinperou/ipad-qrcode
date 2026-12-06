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
  var lastStatus = null;  // { key, vars, kind } : réaffiché si on change de langue
  var lastResult = null;  // texte du résultat affiché

  // Traductions (js/i18n.js). Repli sur la clé si le fichier n'est pas chargé.
  var I18N = global.I18N;
  function T(key, vars) { return I18N ? I18N.t(key, vars) : key; }

  /* ---------- Utilitaires d'affichage ---------- */

  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }

  function clear(el) {
    while (el.firstChild) { el.removeChild(el.firstChild); }
  }

  // setStatus('cle.de.traduction', { variables }, 'busy' | 'error' | 'info'), ou setStatus(null) pour masquer.
  function setStatus(key, vars, kind) {
    if (!key) {
      lastStatus = null;
      hide(els.status);
      return;
    }
    lastStatus = { key: key, vars: vars, kind: kind };
    els.statusText.textContent = T(key, vars);
    els.status.className = 'status status-' + (kind || 'info');
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function formatDate(ts) {
    var d = new Date(ts);
    var day = pad2(d.getDate());
    var month = pad2(d.getMonth() + 1);
    var time = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    // Français : jour/mois ; anglais : mois/jour.
    return (I18N && I18N.lang() === 'en' ? month + '/' + day : day + '/' + month) + ' ' + time;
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
      return { type: 'url', title: T('result.link'), href: t, label: T('action.openLink') };
    }
    if (/^www\.\S+\.\S+$/i.test(t)) {
      return { type: 'url', title: T('result.link'), href: 'http://' + t, label: T('action.openLink') };
    }
    if (/^mailto:\S+$/i.test(t)) {
      return { type: 'mail', title: T('result.email'), href: t, label: T('action.writeEmail') };
    }
    if (/^WIFI:/i.test(t)) {
      var w = parseWifi(t);
      var lines = [];
      if (w.S) { lines.push(T('wifi.network', { v: w.S })); }
      if (w.P) { lines.push(T('wifi.password', { v: w.P })); }
      if (w.T) { lines.push(T('wifi.security', { v: w.T })); }
      lines.push(T('wifi.howto'));
      return { type: 'wifi', title: T('result.wifi'), extra: lines };
    }
    if (/^tel:/i.test(t)) {
      return { type: 'tel', title: T('result.phone') };
    }
    if (/^BEGIN:VCARD/i.test(t)) {
      return { type: 'vcard', title: T('result.vcard') };
    }
    return { type: 'text', title: T('result.text') };
  }

  /* ---------- Résultat ---------- */

  // scroll : faire défiler jusqu'au résultat (nouveau scan), pas lors d'un simple changement de langue.
  function renderResult(text, scroll) {
    lastResult = text;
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
    if (scroll) {
      try { els.result.scrollIntoView(true); } catch (e) { /* rien */ }
    }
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
          setStatus(null);
          renderResult(item.t, true);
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
    lastResult = null;
    setStatus('status.reading', null, 'busy');

    if (lastObjectUrl) {
      try { URLApi.revokeObjectURL(lastObjectUrl); } catch (e) { /* rien */ }
    }
    lastObjectUrl = URLApi.createObjectURL(file);

    var img = new Image();
    img.onload = function () {
      els.preview.src = lastObjectUrl;
      show(els.preview);
      var onProgress = function (n, total) {
        if (n === 1) {
          setStatus('status.reading', null, 'busy');
        } else {
          setStatus('status.attempt', { n: n, total: total }, 'busy');
        }
      };
      global.QRDecoder.decodeImage(img, function (err, result) {
        // Permet de rechoisir la même photo ensuite.
        try { els.file.value = ''; } catch (e) { /* rien */ }
        if (err) {
          setStatus('status.error', { msg: err.message }, 'error');
          return;
        }
        if (!result) {
          setStatus('status.notFound', null, 'error');
          return;
        }
        setStatus(null);
        renderResult(result.text, true);
        addToHistory(result.text);
      }, { onProgress: onProgress });
    };
    img.onerror = function () {
      try { els.file.value = ''; } catch (e) { /* rien */ }
      setStatus('status.badImage', null, 'error');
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

  // Changement de langue : on retraduit ce qui est affiché et a été construit en JS.
  function onLangChange() {
    renderHistory();
    if (lastResult !== null && !els.result.classList.contains('hidden')) {
      renderResult(lastResult, false);
    }
    if (lastStatus) {
      setStatus(lastStatus.key, lastStatus.vars, lastStatus.kind);
    }
  }

  function init() {
    if (I18N) {
      I18N.apply();
      I18N.bindSwitcher();
      I18N.onChange(onLangChange);
    }

    els.file.onchange = onFileChange;

    els.historyClear.onclick = function () {
      if (global.confirm(T('history.confirm'))) {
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
