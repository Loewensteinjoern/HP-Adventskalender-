// Rauchtest N14: Weihnachtsgeschenke für alle (Rätsel, sechs Freunde zu Fuß, Belohnung)
// Aufruf: node tests/smoke_woche3f.js [ordner-für-bilder]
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

  // --- Tag 23: Nebenaufgabe N14 Weihnachtsgeschenke ---
  const mini = () => page.evaluate(() => (window.__mini() || {}).pakete);
  await startClean(23); await drain(); await wait(600); await drain();
  await walk(5, 6); await shot('n14a_finn');
  await npc('finn'); await expect('n14_auftrag', 'N14: Finn vergibt den Auftrag nicht');
  await npc('finn'); let m = await mini(); if (!m) errors.push('N14: Päckchen-Rätsel startet nicht');
  else {
    await key('Enter', 1, 200); if ((await mini()).phase !== 'offen') errors.push('N14: leere Namen werden nicht gemeldet'); await wait(600);
    // Erst falsch (die ersten beiden vertauscht), dann abbrechen, wiederkommen und richtig
    const setze = async ziel => { for (let i = 0; i < ziel.length; i++) { for (let k = 0; k < 8 && (await mini()).sel !== i; k++) await key('ArrowRight', 1, 90); for (let k = 0; k < 8 && (await mini()).wahl[i] !== ziel[i]; k++) await key('ArrowDown', 1, 90); } };
    const Z = m.ziel; await setze([Z[1], Z[0]].concat(Z.slice(2))); await shot('n14b_raetsel'); await key('Enter', 1, 250); await shot('n14c_falsch');
    m = await mini(); if (!m || m.phase !== 'falsch' || m.fehl !== 1) errors.push('N14: falsche Verteilung wird nicht erkannt'); await wait(2800); await shot('n14d_tipp');
    await key('Escape', 1, 300); await drain(); if (await mini()) errors.push('N14: Rätsel lässt sich nicht verlassen'); await expectNot('n14_sortiert', 'N14: Abbruch zählt als gelöst');
    await npc('finn'); m = await mini(); if (!m || m.wahl[0] !== Z[1]) errors.push('N14: Zuordnung ist nach dem Abbruch weg');
    await setze(Z); await key('Enter', 1, 400); await shot('n14e_richtig'); await wait(1800); await drain();
  }
  await expect('n14_sortiert', 'N14: Rätsel zählt nicht');
  await npc('finn'); await expectNot('n14_fertig', 'N14: fertig ohne Verteilen');
  // Sechs Päckchen zu Fuß durch Schloss und Dorf
  for (const [ort, wer] of [['bibliothek', 'ida'], ['uhrenturm', 'pendel'], ['schlosskern', 'knarz'], ['innenhof', 'oskar'], ['wildhuetterhuette', 'moosbrunn'], ['teestube', 'grete']]) {
    await reise(ort); await drain(); if (wer === 'knarz') await shot('n14f_knarz'); await npc(wer); await expect('n14_' + wer, 'N14: ' + wer + ' nimmt das Päckchen nicht');
  }
  await reise('gemeinschaftsraum'); await drain(); await walk(5, 6); await shot('n14g_siebtes');
  const g0 = (await page.evaluate(() => window.__warm())).glut.length; await npc('finn'); await expect('n14_fertig', 'N14: Finn schließt nicht ab');
  if ((await page.evaluate(() => window.__warm())).glut.length !== g0 + 1) errors.push('N14: kein Glutsplitter als Belohnung');
  await expect('schmuck_paeckchen', 'N14: Baumschmuck fehlt'); if ((await st()).done.indexOf('N14') < 0) errors.push('N14 nicht abgeschlossen');
  await page.evaluate(() => window.__go('grosse_halle', 13, 14, 'up')); await wait(1200); await drain(); await shot('n14h_baum');

  await browser.close();
  if (errors.length) { console.log('N14-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('N14-Test ok: Finn, Päckchen-Rätsel (leer, falsch, Abbruch, richtig), sechs Freunde zu Fuß, siebtes Päckchen, Glutsplitter und Baumschmuck.');
})();
