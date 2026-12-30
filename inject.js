/* Proton Browser : injecte dans chaque page. Syntaxe volontairement ancienne (Chromium 85). */
(function () {
  if (window.__pb || window.top !== window) return;
  window.__pb = true;

  var ACCUEIL = 'https://axelcope.github.io/protonbrowser/index.html';
  // Le mode leger suit le site visite ; actif par defaut.
  var leger = lire('pb_leger') !== '0';
  var PUBS = ['doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'adservice.google.',
    'amazon-adsystem.com', 'adnxs.com', 'taboola.com', 'outbrain.com', 'criteo.', 'popads.', 'propellerads.'];
  var x, y, curseur, barre, dernier = 0, pas = 24, dirPrec = 0;

  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ecrire(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function style() {
    var s = document.createElement('style');
    var css = '#pb-cur{position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;' +
      'border:3px solid #fff;background:rgba(0,120,255,.75);box-shadow:0 0 0 2px #000;z-index:2147483647;pointer-events:none}' +
      '#pb-barre{position:fixed;left:0;right:0;top:0;display:none;gap:12px;padding:10px;background:#111;z-index:2147483646;font:18px sans-serif;color:#fff}' +
      '#pb-barre button{font:18px sans-serif;padding:8px 18px;background:#2a2a2a;color:#fff;border:1px solid #555;border-radius:6px}' +
      'ins.adsbygoogle,[id^="google_ads"],[id^="div-gpt-ad"],.ad-banner,.ad-container,.advertisement{display:none!important}';
    if (leger) css += '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;' +
      'box-shadow:none!important;text-shadow:none!important;backdrop-filter:none!important;filter:none!important}' +
      '#pb-cur{box-shadow:0 0 0 2px #000!important}';
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }

  function nettoyer(racine) {
    var els = racine.querySelectorAll ? racine.querySelectorAll('iframe[src],script[src],img[src],video') : [];
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.tagName === 'VIDEO') {
        if (leger && el.autoplay && el.muted) { el.autoplay = false; el.pause(); }
        continue;
      }
      var hote = '';
      try { hote = new URL(el.src, location.href).hostname; } catch (e) {}
      if (PUBS.some(function (p) { return hote.indexOf(p) !== -1; })) el.remove();
      else if (leger && el.tagName === 'IMG') { el.loading = 'lazy'; el.decoding = 'async'; }
    }
  }

  function placer() { curseur.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }

  function bouton(texte, action) {
    var b = document.createElement('button');
    b.textContent = texte;
    b.onclick = action;
    barre.appendChild(b);
  }

  function interface_() {
    barre = document.createElement('div');
    barre.id = 'pb-barre';
    bouton('Accueil', function () { location.href = ACCUEIL; });
    bouton('Retour', function () { history.back(); });
    bouton('Recharger', function () { location.reload(); });
    bouton(leger ? 'Mode léger : oui' : 'Mode léger : non', function () {
      ecrire('pb_leger', leger ? '0' : '1'); location.reload();
    });
    curseur = document.createElement('div');
    curseur.id = 'pb-cur';
    document.documentElement.appendChild(barre);
    document.documentElement.appendChild(curseur);
    x = Math.round(innerWidth / 2); y = Math.round(innerHeight / 2);
    placer();
  }

  function defiler(dx, dy) {
    var el = document.elementFromPoint(x, y);
    while (el && el !== document.body && el !== document.documentElement) {
      var st = getComputedStyle(el);
      if (dy && el.scrollHeight > el.clientHeight && /(auto|scroll)/.test(st.overflowY)) {
        var avant = el.scrollTop; el.scrollTop += dy;
        if (el.scrollTop !== avant) return;
      }
      el = el.parentElement;
    }
    window.scrollBy(dx, dy);
  }

  function bouger(dir) {
    var t = Date.now();
    // Appuis rapproches dans la meme direction : le curseur accelere.
    pas = (dir === dirPrec && t - dernier < 350) ? Math.min(pas * 1.45, 220) : 24;
    dernier = t; dirPrec = dir;
    var bas = innerHeight - 30, droite = innerWidth - 30;
    if (dir === 37) x -= pas;
    if (dir === 39) x += pas;
    if (dir === 38) { if (y <= 30) { if (scrollY <= 0) barre.style.display = 'flex'; defiler(0, -innerHeight * 0.6); } y -= pas; }
    if (dir === 40) { if (y >= bas) defiler(0, innerHeight * 0.6); y += pas; }
    x = Math.max(4, Math.min(droite + 26, x));
    y = Math.max(4, Math.min(bas, y));
    if (y > 80) barre.style.display = 'none';
    placer();
  }

  function cliquer() {
    var el = document.elementFromPoint(x, y);
    if (!el) return;
    var lien = el.closest('a');
    if (lien) lien.target = '_self';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) el.focus();
    var o = { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window };
    el.dispatchEvent(new MouseEvent('mousedown', o));
    el.dispatchEvent(new MouseEvent('mouseup', o));
    el.dispatchEvent(new MouseEvent('click', o));
  }

  function saisieActive() {
    var a = document.activeElement;
    return a && (a.tagName === 'TEXTAREA' || a.isContentEditable ||
      (a.tagName === 'INPUT' && !/^(button|submit|checkbox|radio)$/.test(a.type)));
  }

  function touche(e) {
    var k = e.keyCode;
    if (saisieActive()) {
      // Haut, bas ou Retour : on quitte le champ. Le reste appartient au clavier.
      if (k === 38 || k === 40 || k === 10009) { document.activeElement.blur(); e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if (k >= 37 && k <= 40) bouger(k);
    else if (k === 13) cliquer();
    else if (k === 10009) { if (location.href.indexOf(ACCUEIL) !== 0) history.back(); else return; }
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  function demarrer() {
    style();
    interface_();
    nettoyer(document);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        for (var i = 0; i < m.addedNodes.length; i++) {
          var n = m.addedNodes[i];
          if (n.nodeType === 1) nettoyer(n.parentNode || n);
        }
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('keydown', touche, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();
})();
