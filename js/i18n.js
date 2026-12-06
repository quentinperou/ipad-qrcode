/*
 * Traductions français / anglais. ES5 uniquement (Safari 9, et Safari 5 sur iPad 1).
 *
 * Langue : choix mémorisé (localStorage) s'il existe, sinon langue du navigateur
 * (fr-* donne le français, tout le reste l'anglais).
 *
 * Dans le HTML :
 *   data-i18n="cle"        remplace le texte de l'élément
 *   data-i18n-html="cle"   remplace son contenu HTML (textes de ce fichier uniquement, jamais de données externes)
 *   data-i18n-alt="cle"    remplace l'attribut alt
 *   data-i18n-aria="cle"   remplace l'attribut aria-label
 * En JS : I18N.t('cle', { n: 2 }) remplace {n} dans le texte.
 *
 * Pas d'emoji ni de symboles graphiques : ils s'affichent mal sur les iPad 1 et 2.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'scanqr.lang';
  var LANGS = ['fr', 'en'];

  var TEXTS = {
    fr: {
      // Application
      'scan.label': 'Scanner un QR code',
      'scan.aria': 'Prendre une photo du QR code',
      'scan.tip': 'Touchez le bouton et prenez le QR code en photo : à environ <b>30 cm</b>, bien éclairé, l\'iPad bien immobile.',
      'status.reading': 'Analyse de la photo…',
      'status.attempt': 'Analyse de la photo… (essai {n}/{total})',
      'status.error': 'Erreur pendant l\'analyse : {msg}',
      'status.notFound': 'Aucun QR code trouvé. Reprenez la photo plus loin (environ 30 cm), bien éclairée et nette.',
      'status.badImage': 'Impossible de lire cette image.',
      'result.title': 'Résultat',
      'result.link': 'Lien',
      'result.email': 'Adresse e-mail',
      'result.wifi': 'Réseau Wi-Fi',
      'result.phone': 'Numéro de téléphone',
      'result.vcard': 'Carte de contact',
      'result.text': 'Texte',
      'action.openLink': 'Ouvrir le lien',
      'action.writeEmail': 'Écrire un e-mail',
      'wifi.network': 'Réseau : {v}',
      'wifi.password': 'Mot de passe : {v}',
      'wifi.security': 'Sécurité : {v}',
      'wifi.howto': 'Pour vous connecter : Réglages > Wi-Fi, puis choisissez ce réseau.',
      'preview.alt': 'Dernière photo',
      'history.title': 'Historique',
      'history.clear': 'Effacer l\'historique',
      'history.confirm': 'Effacer tout l\'historique ?',
      'install.button': '+ Ajouter à l\'écran d\'accueil',
      'install.title': 'Installer Scan QR',
      'install.step1': 'Touchez l\'icône <b>Partager</b>',
      'install.whereIpad': 'en haut à droite de Safari.',
      'install.whereIphone': 'en bas de l\'écran.',
      'install.step2': 'Choisissez <b>« Sur l\'écran d\'accueil »</b>. Si vous ne le voyez pas, faites défiler la rangée d\'icônes.',
      'install.step3': 'Touchez <b>Ajouter</b>. L\'icône <b>Scan QR</b> apparaît sur l\'écran d\'accueil et s\'ouvre comme une app.',
      'install.other': 'Ouvrez cette page dans <b>Safari</b> sur l\'iPad pour pouvoir l\'installer.',
      'install.close': 'J\'ai compris',
      'nav.scanner': 'Retour au scanner',
      'nav.diag': 'Diagnostic de l\'iPad',
      'nav.autotest': 'Autotest du décodeur',
      'nav.repo': 'Code source sur GitHub',
      'lang.label': 'Langue',

      // Page de diagnostic (test.html)
      'diag.title': 'Diagnostic iPad',
      'diag.host': 'Hébergeur :',
      'diag.httpsOk': 'OK : certificat HTTPS accepté',
      'diag.httpsNote': '(sinon cette page ne s\'afficherait pas)',
      'diag.yes': 'oui',
      'diag.no': 'non',
      'diag.standalone': 'Lancé comme une app (écran d\'accueil)',
      'diag.canvas': 'Canvas 2D',
      'diag.objectUrl': 'URL.createObjectURL',
      'diag.storage': 'localStorage',
      'diag.taFrom': 'Uint8ClampedArray.from',
      'diag.taForEach': 'Uint8ClampedArray#forEach',
      'diag.promise': 'Promise',
      'diag.gum': 'getUserMedia (vidéo en direct)',
      'diag.polyfillNote': 'correctif prévu si non',
      'diag.gumNote': 'non attendu sur iOS 9',
      'diag.cameraTest': 'Tester l\'appareil photo',
      'diag.noPhoto': 'Aucune photo reçue',
      'diag.photoOk': 'OK : photo reçue',
      'diag.photoBad': 'Photo reçue mais illisible',

      // Autotest (tests/index.html)
      'auto.title': 'Autotest du décodeur',
      'auto.running': 'Test en cours…',
      'auto.modeOld': 'Mode : Safari 9 simulé (méthodes modernes supprimées). ',
      'auto.modeNormal': 'Mode : navigateur tel quel. ',
      'auto.browser': 'Navigateur : {ua}',
      'auto.colImage': 'Image',
      'auto.colCase': 'Cas',
      'auto.colResult': 'Résultat',
      'auto.colTime': 'Temps',
      'auto.ok': 'OK',
      'auto.fail': 'ÉCHEC',
      'auto.error': 'erreur : {msg}',
      'auto.unexpected': 'QR inattendu : {text}',
      'auto.noneExpected': 'aucun QR (attendu)',
      'auto.notFound': 'non trouvé',
      'auto.detail': '{text} (essai {pass}, {size})',
      'auto.missingImage': 'image introuvable',
      'auto.summaryOk': 'Tout est OK : {passed}/{total} réussis, {ms} ms au total',
      'auto.summaryFail': '{failed} échec(s), {passed}/{total} réussis, {ms} ms au total',
      'auto.simulate': 'Simuler Safari 9 (navigateur récent)',
      'auto.normal': 'Mode normal'
    },
    en: {
      'scan.label': 'Scan a QR code',
      'scan.aria': 'Take a photo of the QR code',
      'scan.tip': 'Tap the button and take a photo of the QR code: about <b>30 cm</b> (1 ft) away, well lit, holding the iPad still.',
      'status.reading': 'Reading the photo…',
      'status.attempt': 'Reading the photo… (attempt {n}/{total})',
      'status.error': 'Error while reading the photo: {msg}',
      'status.notFound': 'No QR code found. Take the photo again from further away (about 30 cm / 1 ft), well lit and sharp.',
      'status.badImage': 'This image cannot be read.',
      'result.title': 'Result',
      'result.link': 'Link',
      'result.email': 'Email address',
      'result.wifi': 'Wi-Fi network',
      'result.phone': 'Phone number',
      'result.vcard': 'Contact card',
      'result.text': 'Text',
      'action.openLink': 'Open link',
      'action.writeEmail': 'Write an email',
      'wifi.network': 'Network: {v}',
      'wifi.password': 'Password: {v}',
      'wifi.security': 'Security: {v}',
      'wifi.howto': 'To connect: Settings > Wi-Fi, then choose this network.',
      'preview.alt': 'Last photo',
      'history.title': 'History',
      'history.clear': 'Clear history',
      'history.confirm': 'Clear the whole history?',
      'install.button': '+ Add to Home Screen',
      'install.title': 'Install Scan QR',
      'install.step1': 'Tap the <b>Share</b> icon',
      'install.whereIpad': 'at the top right of Safari.',
      'install.whereIphone': 'at the bottom of the screen.',
      'install.step2': 'Choose <b>"Add to Home Screen"</b>. If you cannot see it, scroll the row of icons.',
      'install.step3': 'Tap <b>Add</b>. The <b>Scan QR</b> icon appears on the Home Screen and opens like an app.',
      'install.other': 'Open this page in <b>Safari</b> on the iPad to install it.',
      'install.close': 'Got it',
      'nav.scanner': 'Back to the scanner',
      'nav.diag': 'iPad diagnostics',
      'nav.autotest': 'Decoder self-test',
      'nav.repo': 'Source code on GitHub',
      'lang.label': 'Language',

      'diag.title': 'iPad diagnostics',
      'diag.host': 'Host:',
      'diag.httpsOk': 'OK: HTTPS certificate accepted',
      'diag.httpsNote': '(otherwise this page would not load)',
      'diag.yes': 'yes',
      'diag.no': 'no',
      'diag.standalone': 'Running as an app (Home Screen)',
      'diag.canvas': 'Canvas 2D',
      'diag.objectUrl': 'URL.createObjectURL',
      'diag.storage': 'localStorage',
      'diag.taFrom': 'Uint8ClampedArray.from',
      'diag.taForEach': 'Uint8ClampedArray#forEach',
      'diag.promise': 'Promise',
      'diag.gum': 'getUserMedia (live video)',
      'diag.polyfillNote': 'polyfill provided if no',
      'diag.gumNote': 'not expected on iOS 9',
      'diag.cameraTest': 'Test the camera',
      'diag.noPhoto': 'No photo received',
      'diag.photoOk': 'OK: photo received',
      'diag.photoBad': 'Photo received but unreadable',

      'auto.title': 'Decoder self-test',
      'auto.running': 'Test running…',
      'auto.modeOld': 'Mode: simulated Safari 9 (modern methods removed). ',
      'auto.modeNormal': 'Mode: browser as is. ',
      'auto.browser': 'Browser: {ua}',
      'auto.colImage': 'Image',
      'auto.colCase': 'Case',
      'auto.colResult': 'Result',
      'auto.colTime': 'Time',
      'auto.ok': 'OK',
      'auto.fail': 'FAILED',
      'auto.error': 'error: {msg}',
      'auto.unexpected': 'unexpected QR: {text}',
      'auto.noneExpected': 'no QR (expected)',
      'auto.notFound': 'not found',
      'auto.detail': '{text} (attempt {pass}, {size})',
      'auto.missingImage': 'image not found',
      'auto.summaryOk': 'All OK: {passed}/{total} passed, {ms} ms in total',
      'auto.summaryFail': '{failed} failure(s), {passed}/{total} passed, {ms} ms in total',
      'auto.simulate': 'Simulate Safari 9 (recent browser)',
      'auto.normal': 'Normal mode'
    }
  };

  var listeners = [];
  var current = detect();

  function isSupported(lang) {
    for (var i = 0; i < LANGS.length; i++) {
      if (LANGS[i] === lang) { return true; }
    }
    return false;
  }

  function readStored() {
    try { return global.localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function detect() {
    var stored = readStored();
    if (stored && isSupported(stored)) { return stored; }
    var nav = global.navigator || {};
    var browser = nav.language || nav.userLanguage || nav.browserLanguage || '';
    return /^fr/i.test(browser) ? 'fr' : 'en';
  }

  function t(key, vars) {
    var dict = TEXTS[current] || TEXTS.fr;
    var text = dict.hasOwnProperty(key) ? dict[key] : (TEXTS.fr.hasOwnProperty(key) ? TEXTS.fr[key] : key);
    if (vars) {
      text = text.replace(/\{(\w+)\}/g, function (all, name) {
        return vars.hasOwnProperty(name) ? String(vars[name]) : all;
      });
    }
    return text;
  }

  function each(root, selector, fn) {
    var list = (root || global.document).querySelectorAll(selector);
    for (var i = 0; i < list.length; i++) { fn(list[i]); }
  }

  function apply(root) {
    global.document.documentElement.lang = current;
    each(root, '[data-i18n]', function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    each(root, '[data-i18n-html]', function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    each(root, '[data-i18n-alt]', function (el) { el.setAttribute('alt', t(el.getAttribute('data-i18n-alt'))); });
    each(root, '[data-i18n-aria]', function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    // Boutons de choix de langue : data-lang="fr" / "en"
    each(root, '[data-lang]', function (el) {
      var on = el.getAttribute('data-lang') === current;
      el.className = on ? 'lang-btn lang-on' : 'lang-btn';
    });
  }

  function setLang(lang) {
    if (!isSupported(lang) || lang === current) { return; }
    current = lang;
    try { global.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* navigation privée */ }
    apply();
    for (var i = 0; i < listeners.length; i++) { listeners[i](lang); }
  }

  // Branche les boutons [data-lang] (sélecteur du bandeau).
  function bindSwitcher(root) {
    each(root, '[data-lang]', function (el) {
      el.onclick = function (e) {
        if (e && e.preventDefault) { e.preventDefault(); }
        setLang(el.getAttribute('data-lang'));
      };
    });
  }

  global.I18N = {
    t: t,
    apply: apply,
    setLang: setLang,
    bindSwitcher: bindSwitcher,
    lang: function () { return current; },
    onChange: function (fn) { listeners.push(fn); }
  };
})(this);
