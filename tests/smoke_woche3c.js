// Rauchtest Woche 3, Teil 3: Q16 Die goldene Feder – komplett zu Fuß (echte Türen),
// Linde im Krankenflügel, Gandalfs Hinweis, Rüstungswache, Balken-Ordnen-Rätsel, Frostwicht-Wache,
// Feder mit Advoco, Heilung Jörns, Haken 16.
// Aufruf: node tests/smoke_woche3c.js [ordner-für-bilder]
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const FILE = 'file://' + path.join(__dirname, '..', 'docs', 'index.html');
const SHOTS = process.argv[2] || null;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  const wait = ms => page.waitForTimeout(ms);
  const key = async (k, n = 1, w = 110) => { for (let i = 0; i < n; i++) { await page.keyboard.down(k); await wait(35); await page.keyboard.up(k); await wait(w); } };
  const st = () => page.evaluate(() => window.__wp());
  const tag = () => page.evaluate(() => window.__tag());
  const busy = s => s.dialog || s.mode === 'szene' || s.mode === 'lied';
  const drain = async () => { for (let i = 0; i < 260; i++) { const s = await st(); if (!busy(s)) { await wait(250); if (!busy(await st())) return; } await key('Enter', 1, 80); } errors.push('Szene/Dialog endet nicht'); };
  const talk = async () => { await key('Enter', 1, 150); await drain(); };
  const npc = async ch => { if (!(await page.evaluate(c => window.__talkNpc(c), ch))) errors.push('Figur ' + ch + ' nicht da'); await drain(); };
  const secret = async id => { if (!(await page.evaluate(i => window.__secret(i), id))) errors.push('Geheimnis ' + id + ' nicht findbar'); await drain(); };
  const go = (m, x, y, d) => page.evaluate(a => window.__go(...a), [m, x, y, d]);
  const shot = async n => { if (SHOTS) await page.locator('#c').screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const expect = async (flag, what) => { const s = await st(); if (!s.flags[flag]) errors.push(what + ' (Flag ' + flag + ' fehlt)'); };
  const expectNot = async (flag, what) => { const s = await st(); if (s.flags[flag]) errors.push(what + ' (Flag ' + flag + ' gesetzt)'); };
  const walk = async (x, y, versuch = 0) => {
    await page.evaluate(a => window.__walk(a[0], a[1]), [x, y]);
    const map0 = (await st()).map; let last = '', ruhig = 0;
    for (let i = 0; i < 200 && ruhig < 5; i++) { await wait(150); const s = await st(); if (s.dialog) { await drain(); ruhig = 0; continue; } const k = JSON.stringify(s.pos) + s.map; ruhig = k === last ? ruhig + 1 : 0; last = k; }
    const s = await st(); if (!s.pos) return; if (s.map !== map0) { await wait(900); return; }
    const dx = x - s.pos.x, dy = y - s.pos.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) { await key(dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp', 1, 900); await drain(); }
    else if ((dx || dy) && versuch < 3) { await wait(600); return walk(x, y, versuch + 1); }
  };
  const startClean = async t => { await page.goto(FILE + '?testtag=' + t); await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(500); await key('ArrowRight'); await key('Enter'); await wait(500); await drain(); await wait(300); await drain(); };
  const tagEnde = async haken => {
    await go('gemeinschaftsraum', 14, 4, 'up'); await key('Enter', 1, 300);
    if (!(await tag()).frage) errors.push('Kamin fragt nicht nach dem Tagesende (' + haken + ')');
    await key('Enter', 1, 300);
    for (let i = 0; i < 80 && (await st()).mode !== 'lied'; i++) { await key('Enter', 1, 120); }
    if ((await st()).mode === 'lied') {
      await wait(1400); await key('Enter', 1, 300);
      if ((await st()).mode === 'lied') { await wait(400); await key('Enter', 1, 300); }
    }
    let sah = false;
    for (let i = 0; i < 60; i++) { if ((await tag()).szene === haken) { sah = true; break; } await wait(150); }
    await wait(3200); await drain(); await wait(400); await drain(); await wait(400); await drain();
    if (!sah && !(await st()).flags['gesehen_' + haken]) errors.push(haken + ' startet nicht');
  };

  const MAPS = {};
  fs.readdirSync(path.join(__dirname, '..', 'data', 'maps')).forEach(f => { MAPS[f.replace('.json', '')] = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'maps', f), 'utf8')); });
  const naechsteTuer = (von, ziel) => {
    const prev = { [von]: null }, q = [von];
    while (q.length) { const a = q.shift(); if (a === ziel) break; (MAPS[a].doors || []).forEach(d => { if (!(d.to in prev)) { prev[d.to] = { a, d }; q.push(d.to); } }); }
    if (!(ziel in prev)) return null;
    let k = ziel; while (prev[k].a !== von) k = prev[k].a;
    return prev[k].d;
  };
  const kb = () => page.evaluate(() => window.__kampf());
  const kaempfe = async () => {
    for (let r = 0; r < 60; r++) {
      let k = null;
      for (let i = 0; i < 120; i++) {
        if ((await st()).dialog) { await key('Enter', 1, 80); continue; }
        k = await kb(); if (!k || k.phase === 'menu') break;
        if (k.phase === 'ev' || k.phase === 'ende') await key('Enter', 1, 120); else await wait(120);
      }
      if (!k) return;
      const ok = a => k.ok[k.aktionen.indexOf(a)];
      const t = k.gegner.findIndex(g => g.kraft > 0), z = k.schwaeche[t];
      let art = 'schneeball';
      if (k.waerme <= 4 && ok('kakao')) art = 'kakao';
      else if (k.eingefroren) art = 'bellen';
      else if (ok('zaubern') && k.zauber.indexOf(z) >= 0) art = 'zaubern';
      else if (ok('kakao') && k.energie < 2) art = 'kakao';
      for (let n = 0; n < 12; n++) { const kk = await kb(), i = kk.aktionen.indexOf(art); if (kk.sel === i) break; if ((kk.sel ^ 1) === i) await key('ArrowRight', 1, 90); else await key('ArrowDown', 1, 90); }
      await key('Enter', 1, 200);
      if (art === 'zaubern') { for (let i = 0; i < 8 && (await kb()).zauber[(await kb()).zsel] !== z; i++) await key('ArrowDown', 1, 90); await key('Enter', 1, 200); }
      const k2 = await kb(); if (k2 && k2.phase === 'ziel') await key('Enter', 1, 200);
    }
  };
  const kampfWeg = async () => {
    for (let i = 0; i < 8; i++) {
      const s = await st();
      if (s.mode === 'kampf') { await wait(1300); await page.evaluate(() => window.__kampfEnde('sieg')); await drain(); if ((await st()).mode === 'stufe') await key('Enter', 1, 300); await drain(); }
      else if (s.dialog) await drain(); else return;
    }
  };
  const reise = async ziel => {
    for (let i = 0; i < 16; i++) {
      await kampfWeg();
      const s = await st(); if (s.map === ziel) return true;
      const d = naechsteTuer(s.map, ziel); if (!d) break;
      await walk(d.x, d.y); await kampfWeg();
    }
    errors.push('Weg nach ' + ziel + ' klappt nicht (' + (await st()).map + ')'); return false;
  };
  const wartenAufKampf = async (text) => {
    for (let i = 0; i < 150 && (await st()).mode !== 'kampf'; i++) { if ((await st()).dialog) await drain(); else await wait(150); }
    if ((await st()).mode !== 'kampf') { errors.push(text + ': der Gegner greift nicht an'); return null; }
    const k0 = await kb(); await wait(1200);
    await kaempfe();
    for (let i = 0; i < 30 && (await st()).mode === 'kampf'; i++) await key('Enter', 1, 150);
    await drain(); if ((await st()).mode === 'stufe') { await key('Enter', 1, 300); await drain(); }
    return k0;
  };
  const zaubern = async z => {
    for (let i = 0; i < 20 && (await st()).mode !== 'zauber'; i++) { const s = await st(); if (s.dialog) await key('Enter', 1, 150); else await wait(100); }
    if ((await st()).mode !== 'zauber') { errors.push('Zaubermenü öffnet sich nicht (' + z + ')'); return; }
    await page.evaluate(n => window.__pickSpell(n), z); await key('Enter', 1, 250); await drain();
  };

  // --- Tag 16: Q16 Die goldene Feder ---
  await startClean(16);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 16) errors.push('Testsprung: Tag 16 erwartet');
  for (let i = 0; i < 40 && !(await st()).flags.q16_auftakt; i++) { if (busy(await st())) await drain(); else await wait(150); }
  await drain();
  await expect('q16_auftakt', 'Q16: Auftaktfilm (Krankenflügel-Vorschau, Lotte) läuft nicht');
  if ((await st()).followers.some(f => f.char === 'joern')) errors.push('Q16: Jörn ist heute fälschlich dabei');
  if ((await st()).followers.some(f => f.char === 'diego')) errors.push('Q16: Diego läuft heute schon mit, bevor er geheilt zurückkehrt');
  if (!(await st()).followers.some(f => f.char === 'lotte')) errors.push('Q16: Lotte ist nicht dabei');
  await shot('q16a_auftakt');

  // Die Dachbodenstiege ist vor Gandalfs Hinweis verriegelt
  if (!(await reise('dachbodenstiege'))) throw new Error('Weg zur Dachbodenstiege bricht ab');
  await walk(3, 1); await key('ArrowUp', 1, 400); await drain();
  if ((await st()).map === 'dachboden') errors.push('Q16: Der Dachboden ist schon vor Gandalfs Hinweis offen');

  // Krankenflügel: Schwester Linde
  await reise('krankenfluegel'); await drain();
  // Charly geht direkt zu Jörns Bett (dort liegt es nahe, die Feder zu benutzen)
  await walk(3, 3); await key('ArrowUp', 1, 400); await drain(); await talk();
  await expect('q16_linde', 'Q16: Lindes Vorstellung (q16_linde_vorstellung) läuft nicht');
  await shot('q16b_linde');

  // Bibliothek/Archiv: Gandalf weiß von der goldenen Feder
  await reise('archiv'); await drain();
  await walk(4, 2); await key('ArrowUp', 1, 300); await talk();
  await expect('q16_gandalf', 'Q16: Gandalfs Hinweis fehlt');
  await shot('q16c_gandalf');

  // Jetzt ist die Dachbodenstiege offen
  await reise('dachboden'); await drain();

  // Rüstungswache vor dem Balkenhaufen (klug: Restauro)
  const kw = await wartenAufKampf('Q16: Rüstungswache');
  if (kw && kw.gegner.length !== 2) errors.push('Q16: Rüstungswache hat nicht zwei Gegner');
  await expect('q16_wache_sieg', 'Q16: Rüstungswache nicht besiegt');
  await shot('q16d_waechter');

  // Balken-Ordnen-Rätsel: erst eine falsche Reihenfolge, dann die richtige
  await walk(7, 5); await key('ArrowUp', 1, 400); await drain(); await talk();
  if (!(await page.evaluate(() => window.__frage()))) errors.push('Q16: Balken-Rätsel startet nicht');
  else {
    for (let n = 0; n < 4; n++) {
      const rest = await page.evaluate(() => window.__ordnenRest());
      await key('ArrowDown', rest ? rest.length - 1 : 0); await key('Enter', 1, 250);
    }
    await drain();
    if ((await st()).flags.q16_balken) errors.push('Q16: Falsche Balken-Reihenfolge löst das Rätsel trotzdem');
    await talk();
    for (const id of ['zersplittert', 'rostig', 'rund', 'bemoost']) {
      const rest = await page.evaluate(() => window.__ordnenRest());
      const idx = rest ? rest.indexOf(id) : -1;
      if (idx < 0) { errors.push('Q16: „' + id + '“ fehlt in der Balken-Auswahl'); break; }
      await key('ArrowDown', idx); await key('Enter', 1, 250);
    }
    await drain(); await drain();
  }
  await expect('q16_balken', 'Q16: Balken-Rätsel nicht gelöst');
  await shot('q16e_balken');

  // Frostwicht-Wache am Nest (klug: Flammula)
  const kf = await wartenAufKampf('Q16: Frostwicht-Wache');
  if (kf && (kf.gegner.length !== 1 || kf.gegner[0].id !== 'frostwicht_klein')) errors.push('Q16: Frostwicht-Wache hat nicht den erwarteten Gegner');
  await expect('q16_frostwichte_sieg', 'Q16: Frostwicht-Wache nicht besiegt');
  await shot('q16f_frostwicht');

  // Die goldene Feder mit Advoco sichern (korb2 ist nicht fest, darum einen Schritt vor dem Nest anhalten)
  await walk(6, 4); await key('ArrowUp', 1, 400); await drain(); await key('Enter', 1, 200);
  await zaubern('advoco');
  await expect('q16_feder', 'Q16: Die goldene Feder wird nicht gesichert');
  await shot('q16g_feder');
  await secret('glut_dachboden_fund'); await secret('geheim_dachboden'); await secret('schmuck_16');
  await expect('schmuck_16', 'Q16: Baumschmuck 16 fehlt');

  // Zurück zu Linde: Die Feder heilt Jörn
  await reise('krankenfluegel'); await drain();
  // Charly geht direkt zu Jörns Bett (dort liegt es nahe, die Feder zu benutzen)
  await walk(3, 3); await key('ArrowUp', 1, 400); await drain(); await talk();
  await expect('q16_geheilt', 'Q16: Die Heilungsszene (q16_heilung) läuft nicht');
  if (!(await st()).followers.some(f => f.char === 'diego')) errors.push('Q16: Diego kehrt nach der Heilung nicht als Begleiter zurück');
  if ((await st()).followers.some(f => f.char === 'lotte')) errors.push('Q16: Lotte bleibt fälschlich weiter dabei');
  if ((await page.evaluate(() => window.__npcs())).indexOf('diego') >= 0) errors.push('Q16: Diego liegt nach der Heilung noch als Figur im Krankenflügel');
  await shot('q16h_heilung');

  if ((await st()).done.indexOf('Q16') < 0) errors.push('Q16 nicht abgeschlossen');
  await tagEnde('haken_16');
  await expect('gesehen_haken_16', 'Haken 16 nicht als gesehen gemerkt');
  await shot('q16i_haken');

  await browser.close();
  if (errors.length) { console.error('Q16-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q16-Test ok: Auftaktfilm mit Krankenflügel-Vorschau, Dachbodenstiege vor Gandalfs Hinweis verriegelt, Linde und Gandalf zu Fuß, Rüstungswache-Kampf, Balken-Ordnen-Rätsel (mit Fehlversuch), Frostwicht-Wache-Kampf, Feder mit Advoco, Heilungsszene (Diego kehrt zurück, Lotte geht), Haken 16, keine Konsolenfehler.');
})().catch(e => { console.error(e); process.exit(1); });
