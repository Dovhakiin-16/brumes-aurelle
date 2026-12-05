#!/usr/bin/env node
/*
 * Traduction anglaise des Brumes d'Aurelle.
 *
 * Le jeu s'écrit toujours en français dans index.html (script #game-src).
 * L'anglais vit dans tools/i18n/en.json : chaque entrée associe le texte source exact
 * d'une chaîne du jeu (guillemets compris) à sa traduction.
 *   - chaîne simple  : "'Bonjour.'"            -> "Hello."
 *   - gabarit `...`  : "`${pk()} a faim.`"     -> "{0} is hungry."   ({0}, {1}… = les ${…} du gabarit, dans l'ordre)
 * names.json traduit les noms officiels (Pokémon, attaques, types), people.json les noms des personnages.
 *
 * Usage : node tools/i18n/build.js            -> réinjecte le dictionnaire dans index.html et liste ce qui manque
 *         node tools/i18n/build.js --missing  -> écrit tools/i18n/missing.txt (chaînes françaises sans traduction)
 * Dépendance : npm i acorn acorn-walk (dans tools/i18n).
 * Une chaîne française modifiée ou ajoutée sans traduction s'affiche simplement en français dans la version anglaise.
 */
const fs = require('fs'), path = require('path');
const acorn = require('acorn'), walk = require('acorn-walk');
const DIR = __dirname, ROOT = path.join(DIR, '..', '..'), FILE = path.join(ROOT, 'index.html');
const html = fs.readFileSync(FILE, 'utf8');

const OPEN = '<script id="game-src" type="text/x-aurelle">';
let s0 = html.indexOf(OPEN), openLen = OPEN.length;
if (s0 < 0) { s0 = html.indexOf('<script>'); openLen = 8; }
const s1 = html.indexOf('</script>', s0);
const src = html.slice(s0 + openLen, s1);
const ast = acorn.parse(src, { ecmaVersion: 2022 });

const NAMES = JSON.parse(fs.readFileSync(path.join(DIR, 'names.json'), 'utf8'));
const EN = JSON.parse(fs.readFileSync(path.join(DIR, 'en.json'), 'utf8'));
const PEOPLE = JSON.parse(fs.readFileSync(path.join(DIR, 'people.json'), 'utf8'));
const STATIC = JSON.parse(fs.readFileSync(path.join(DIR, 'static.json'), 'utf8'));

const textish = v => { const t = v.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\{\d+\}/g, ' '); return /[A-Za-zÀ-ÿ]{2,}/.test(t) && (/\s/.test(t.trim()) || /[À-ÿŒœ]/.test(t) || /^[A-ZÀ-Ý]/.test(t.trim())); };
const quote = (v, q) => q + v.replace(/\\/g, '\\\\').replace(new RegExp(q, 'g'), '\\' + q).replace(/\n/g, '\\n') + q;
const tplEsc = v => v.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

/* 1. Toutes les chaînes du jeu */
const nodes = [], starts = new Set();
walk.full(ast, n => {
  if (n.type === 'Literal' && typeof n.value === 'string') { nodes.push(n); starts.add(n.start); }
  if (n.type === 'TemplateLiteral') { nodes.push(n); starts.add(n.start); }
  if (n.type === 'Property' && n.key.type === 'Literal') starts.add(n.key.start);
});

/* 2. Dictionnaire final : texte source exact -> texte source traduit */
const FINAL = {};
for (const [fr, en] of Object.entries(Object.assign({}, NAMES, PEOPLE))) if (fr !== en) { FINAL[quote(fr, "'")] = quote(en, "'"); FINAL[quote(fr, '"')] = quote(en, '"'); }
function scan(code, dict) {
  const idx = scanIndex(dict); let out = '', i = 0; const hits = [];
  while (i < code.length) {
    const c = code[i];
    if ((c === "'" || c === '"' || c === '`') && code[i - 1] !== '\\') {
      const cand = idx.get(code.substr(i, 4));
      const k = cand && cand.find(k => code.startsWith(k, i));
      if (k) { out += dict[k]; hits.push(i); i += k.length; continue; }
    }
    out += c; i++;
  }
  return { out, hits };
}
let _idx = null, _idxN = -1;
function scanIndex(dict) {
  const n = Object.keys(dict).length; if (_idx && _idxN === n) return _idx;
  _idx = new Map(); Object.keys(dict).sort((a, b) => b.length - a.length).forEach(k => { const p = k.substr(0, 4); if (!_idx.has(p)) _idx.set(p, []); _idx.get(p).push(k); }); _idxN = n; return _idx;
}

const seen = new Map();
for (const n of nodes) { const raw = src.slice(n.start, n.end); if (!seen.has(raw)) seen.set(raw, n); }
const units = [...seen.entries()].filter(([raw, n]) => {
  if (EN[raw] !== undefined) return true;
  if (n.type === 'Literal') return !(raw.length > 3000 && /base64/.test(raw)) && NAMES[n.value] === undefined && PEOPLE[n.value] === undefined && textish(n.value);
  return textish(n.quasis.map(q => q.value.cooked).join('{0}'));
}).sort((a, b) => a[0].length - b[0].length);

const missing = [], problems = [];
for (const [raw, n] of units) {
  const en = EN[raw];
  if (en === undefined) { missing.push(raw); continue; }
  if (n.type === 'Literal') { if (en !== n.value) FINAL[raw] = quote(en, raw[0]); continue; }
  const k = n.expressions.length, cnt = Array(k).fill(0);
  let bad = false;
  const body = tplEsc(en).replace(/\{(\d+)\}/g, (m, d) => { d = +d; if (d >= k) { bad = true; return m; } cnt[d]++; const e = n.expressions[d]; return '${' + scan(src.slice(e.start, e.end), FINAL).out + '}'; });
  if (bad || cnt.some(c => c !== 1)) { problems.push(`Gabarit : chaque {i} doit apparaître une fois (${cnt.join(',')}) :\n  ${raw.slice(0, 160)}`); continue; }
  FINAL[raw] = '`' + body + '`';
}

/* 3. Vérifications : le code traduit doit se lire, et chaque remplacement tomber sur une vraie chaîne */
const { out, hits } = scan(src, FINAL);
hits.forEach(h => { if (!starts.has(h)) problems.push('Remplacement hors chaîne à la position ' + h + ' : ' + src.slice(h, h + 60)); });
try { acorn.parse(out, { ecmaVersion: 2022 }); } catch (e) { problems.push('Le code anglais ne se lit pas : ' + e.message + '\n  …' + out.slice(Math.max(0, e.pos - 120), e.pos + 80)); }
const stale = Object.keys(EN).filter(k => !seen.has(k));

/* 4. Réinjection dans index.html */
const payload = JSON.stringify({ dict: FINAL, names: NAMES, people: PEOPLE, static: STATIC }).replace(/<\//g, '<\\/');
const LOADER = fs.readFileSync(path.join(DIR, 'loader.js'), 'utf8').trim();
let rest = html.slice(s1 + 9);
rest = rest.replace(/^\s*<script id="i18n-en" type="application\/json">[\s\S]*?<\/script>/, '').replace(/^\s*<script id="i18n-loader">[\s\S]*?<\/script>/, '');
const outHtml = html.slice(0, s0) + OPEN + src + '</script>\n<script id="i18n-en" type="application/json">' + payload + '</script>\n<script id="i18n-loader">\n' + LOADER + '\n</script>' + rest;
if (problems.length) { console.error(problems.join('\n')); console.error(`\n${problems.length} problème(s) : index.html n'a pas été modifié.`); process.exit(1); }
fs.writeFileSync(FILE, outHtml);
if (process.argv.includes('--missing')) fs.writeFileSync(path.join(DIR, 'missing.txt'), missing.join('\n'));
console.log(`${units.length - missing.length}/${units.length} chaînes traduites · ${missing.length} manquantes · ${stale.length} entrées obsolètes · ${hits.length} remplacements`);
