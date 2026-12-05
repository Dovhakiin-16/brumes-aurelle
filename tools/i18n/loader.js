/* Chargeur de langue (généré depuis tools/i18n/loader.js). Le jeu est écrit en français dans #game-src ;
   en anglais, ses chaînes sont remplacées par celles du dictionnaire #i18n-en avant de le lancer. */
(() => {
  'use strict';
  const KEY = 'aurelle.lang';
  let lang = 'fr';
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'fr' || q === 'en') localStorage.setItem(KEY, q);
    lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'fr';
  } catch (e) {}
  let data = null;
  if (lang === 'en') { try { data = JSON.parse(document.getElementById('i18n-en').textContent); } catch (e) { lang = 'fr'; } }
  const ident = x => x;
  /* Les sauvegardes gardent les noms français : on convertit à la lecture et à l'écriture. */
  const deep = map => function f(v) {
    if (typeof v === 'string') return Object.prototype.hasOwnProperty.call(map, v) ? map[v] : v;
    if (Array.isArray(v)) return v.map(f);
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[Object.prototype.hasOwnProperty.call(map, k) ? map[k] : k] = f(v[k]); return o; }
    return v;
  };
  const I18N = { lang, load: ident, save: ident, who: ident };
  I18N.set = l => {
    try { localStorage.setItem(KEY, l); } catch (e) {}
    const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.href);
  };
  let code = document.getElementById('game-src').textContent;
  if (lang === 'en' && data) {
    const toEn = {}, toFr = {}, who = {};
    for (const [fr, en] of Object.entries(data.names)) if (fr !== en) { toEn[fr] = en; toFr[en] = fr; }
    for (const [fr, en] of Object.entries(data.people)) who[en] = fr;
    I18N.load = deep(toEn); I18N.save = deep(toFr); I18N.who = w => who[w] || w;
    const dict = data.dict, idx = new Map();
    Object.keys(dict).sort((a, b) => b.length - a.length).forEach(k => { const p = k.substr(0, 4); if (!idx.has(p)) idx.set(p, []); idx.get(p).push(k); });
    let out = '', i = 0;
    while (i < code.length) {
      const c = code[i];
      if ((c === "'" || c === '"' || c === '`') && code[i - 1] !== '\\') {
        const cand = idx.get(code.substr(i, 4)), k = cand && cand.find(k => code.startsWith(k, i));
        if (k) { out += dict[k]; i += k.length; continue; }
      }
      out += c; i++;
    }
    code = out;
    document.documentElement.lang = 'en';
    document.title = data.static.title || document.title;
    for (const [sel, txt] of Object.entries(data.static.text || {})) document.querySelectorAll(sel).forEach(el => { el.textContent = txt; });
    for (const [sel, attrs] of Object.entries(data.static.attr || {})) document.querySelectorAll(sel).forEach(el => { for (const [a, v] of Object.entries(attrs)) el.setAttribute(a, v); });
  }
  window.AURELLE_I18N = I18N;
  const s = document.createElement('script');
  s.textContent = code;
  document.body.appendChild(s);
})();
