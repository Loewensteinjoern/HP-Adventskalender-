// Rauchtest Woche 4, Teil 2: Q21 Die Krone des Winterkönigs – komplett zu Fuß (echte Türen):
// Morgenfilm mit Gandalfs Brief, Skarn im Innenhof fliegt zum Thronsaal, Wand vor den Splittern noch leer,
// acht Erinnerungssplitter in Thronsaal, Säulengang, Ruinenhof (einer von Frostschatten bewacht, mit Kampf) und
// Nordstollen, Erinnerungswand (von Hand ein falscher Splitter, abgebrochen, dann alle acht per Tasten in richtiger
// Reihenfolge), Heimflug mit Skarn, Nacht und Haken 21.
// Aufruf: node tests/smoke_woche4b.js [ordner-für-bilder]
'use strict';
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
    while (q.length) { const a = q.shift(); if (a === ziel) break; (MAPS[a].doors || []).forEach(d => { if (!d.geheim && !(d.to in prev)) { prev[d.to] = { a, d }; q.push(d.to); } }); }
    if (!(ziel in prev)) return null;
    let k = ziel; while (prev[k].a !== von) k = prev[k].a;
    return prev[k].d;
  };
  let gedecktZahl = 0;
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
      let art = 'schneeball', zz = z;
      if (k.funkeMax && k.lauer >= 0 && !k.gedeckt && ok('decken')) { art = 'decken'; gedecktZahl++; }
      else if (k.waerme <= 4 && ok('kakao')) art = 'kakao';
      else if (k.custodia && !k.kuppel && ok('zaubern') && k.zauber.indexOf('custodia') >= 0 && !k.eingefroren) { art = 'zaubern'; zz = 'custodia'; }
      else if (k.kakao === 0 && ok('kochen')) art = 'kochen';
      else if (ok('abschuetteln')) art = 'abschuetteln';
      else if (k.eingefroren) art = 'bellen';
      else if (ok('zaubern') && k.weit && k.weit[t]) { art = 'zaubern'; zz = 'advoco'; }
      else if (ok('zaubern') && k.zauber.indexOf(z) >= 0) art = 'zaubern';
      else if (ok('kakao') && k.energie < 2) art = 'kakao';
      for (let n = 0; n < 12; n++) { const kk = await kb(), i = kk.aktionen.indexOf(art); if (kk.sel === i) break; if ((kk.sel ^ 1) === i) await key('ArrowRight', 1, 90); else await key('ArrowDown', 1, 90); }
      await key('Enter', 1, 200);
      if (art === 'zaubern') { for (let i = 0; i < 8 && (await kb()).zauber[(await kb()).zsel] !== zz; i++) await key('ArrowDown', 1, 90); await key('Enter', 1, 200); }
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

  const ex = () => page.evaluate(() => window.__extra());

  const hatFolger = async c => (await st()).followers.some(f => f.char === c);

  // --- Tag 21: Q21 Die Krone des Winterkönigs ---
  await startClean(21);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 21) errors.push('Testsprung: Tag 21 erwartet');
  await drain();
  await expect('q21_auftakt', 'Q21: Morgenfilm läuft nicht');
  if (!(await hatFolger('joern')) || !(await hatFolger('diego'))) errors.push('Q21: Jörn und Diego sind nicht dabei');
  await shot('q21a_morgen');

  // Zu Fuß in den Innenhof: Skarn wartet
  await reise('innenhof'); await wait(600); await drain(); await wait(400); await drain();
  await expect('q21_skarn_da', 'Q21: Skarn wartet nicht im Innenhof');
  await shot('q21b_innenhof');
  await walk(11, 7); await key('ArrowRight', 1, 300); await key('Enter', 1, 250); await drain(); await wait(600); await drain();
  await expect('q21_flug_hin', 'Q21: Skarn fliegt nicht zu den Ruinen');
  if ((await st()).map !== 'thronsaal') errors.push('Q21: nicht im Thronsaal gelandet (' + (await st()).map + ')');
  await shot('q21c_thronsaal');

  // Die Wand ohne Splitter: noch kein Rätsel
  await walk(3, 2); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); await wait(300);
  if ((await st()).mode === 'mini') errors.push('Q21: Wand startet das Rätsel ohne Splitter');
  await drain();

  // Splitter einsammeln (Fund durch Danebenstehen)
  const hat = async id => !!(await st()).flags['q21_s_' + id];
  const hole = async (id, x, y) => { await walk(x, y); await drain(); await wait(300); await drain(); if (!(await hat(id))) errors.push('Q21: Splitter ' + id + ' nicht gefunden'); };
  await hole('vergessen', 5, 9);
  await hole('thron', 13, 10);
  await reise('saeulengang');
  await hole('erwachen', 2, 6);
  await hole('abschied', 6, 4);
  await reise('ruinenhof'); await drain();
  await hole('tanz', 6, 5);
  if (await page.evaluate(() => window.__secret('q21_splitter_kind'))) errors.push('Q21: bewachter Splitter vor dem Kampf findbar');
  await drain();
  // Die Schatten wandern umher: zu mehreren Stellen bei ihnen gehen, bis einer angreift.
  // Kampf ist ~90 % gewinnbar; nach einer Niederlage geht es kurz davor weiter – dann wie eine Spielerin noch einmal.
  for (let versuch = 0; versuch < 3 && !(await st()).flags.q21_schatten_sieg; versuch++) {
    for (const [x, y] of [[14, 7], [15, 8], [16, 6], [14, 8], [17, 7]]) {
      if ((await st()).mode === 'kampf') break;
      await walk(x, y);
      for (let i = 0; i < 20 && (await st()).mode !== 'kampf'; i++) { if ((await st()).dialog) await drain(); else await wait(150); }
    }
    await wartenAufKampf('Q21 Schatten am Splitter');
    await drain();
  }
  await expect('q21_schatten_sieg', 'Q21: Kampf gegen die Schatten nicht gewonnen');
  await hole('kind', 16, 7);
  await hole('tuer', 13, 7);
  await reise('nordstollen');
  await hole('fruehling', 5, 5);
  await wait(400); await drain();
  await expect('q21_alle_da', 'Q21: Meldung „alle acht“ fehlt');

  // Erinnerungswand: erst ein falscher Splitter, abbrechen, dann alles per Tasten
  await reise('thronsaal');
  const wand = async () => {
    await walk(3, 2); await key('ArrowUp', 1, 300); await key('Enter', 1, 250);
    for (let i = 0; i < 60 && (await st()).mode !== 'mini'; i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(150); }
  };
  const mi = () => page.evaluate(() => window.__mini());
  await wand();
  if ((await st()).mode !== 'mini' || (await mi()).type !== 'erinnerung') errors.push('Q21: Erinnerungswand startet nicht');
  else {
    await wait(400); await shot('q21d_wand');
    await key('Enter', 1, 400);
    if ((await mi()).erinnerung.fehl !== 1) errors.push('Q21: falscher erster Splitter wird nicht abgelehnt');
    await wait(500); await shot('q21e_wand_fehler');
    await key('Escape', 1, 400); await drain();
    if ((await st()).mode === 'mini') errors.push('Q21: Wand lässt sich nicht abbrechen');
    await expectNot('q21_bilder', 'Q21: Abbruch zählt als gelöst');
    await wand();
    const P = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'puzzles.json'), 'utf8')).q21_erinnerung;
    const reihe = P.teile.map(t => t.id);
    for (const id of reihe) {
      for (let i = 0; i < 20 && (await mi()).erinnerung.phase !== 'wahl'; i++) await wait(150);
      const ziel = P.anzeige.indexOf(id);
      for (let i = 0; i < 10 && (await mi()).erinnerung.sel !== ziel; i++) await key('ArrowRight', 1, 90);
      await key('Enter', 1, 350);
      if (id === 'kind') await shot('q21f_wand_halb');
    }
    const m = await mi();
    if (!m || m.erinnerung.gelegt.length !== 8 || m.erinnerung.fehl !== 0) errors.push('Q21: Wand nicht vollständig (' + JSON.stringify(m && m.erinnerung) + ')');
    await wait(800); await shot('q21g_wand_ganz');
    for (let i = 0; i < 40 && (await st()).mode === 'mini'; i++) await wait(200);
    await drain(); await wait(400); await drain();
  }
  await expect('q21_bilder', 'Q21: Erinnerungswand nicht gelöst');
  await shot('q21h_wand_bild');

  // Skarn bringt alle heim
  await walk(11, 5); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); await drain(); await wait(600); await drain();
  await expect('q21_heim', 'Q21: Heimflug fehlt');
  if ((await st()).map !== 'innenhof') errors.push('Q21: Skarn fliegt nicht heim in den Innenhof (' + (await st()).map + ')');
  if ((await st()).done.indexOf('Q21') < 0) errors.push('Q21 nicht abgeschlossen');

  await reise('gemeinschaftsraum'); await drain();
  await tagEnde('haken_21');
  await expect('gesehen_haken_21', 'Haken 21 nicht als gesehen gemerkt');
  await expect('q21_eiskrone', 'Haken 21: Eisblume mit Krone am Fenster fehlt');
  await shot('q21i_haken');

  await browser.close();
  if (errors.length) { console.error('Q21-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q21-Test ok: Morgenfilm mit Gandalfs Brief, Skarn im Innenhof, Flug zum Thronsaal, leere Wand, acht Splitter in vier Räumen (bewachter Splitter mit Kampf), Erinnerungswand (Fehler, Abbruch, alle acht per Tasten), Heimflug, Nacht und Haken 21.');
})().catch(e => { console.error(e); process.exit(1); });
