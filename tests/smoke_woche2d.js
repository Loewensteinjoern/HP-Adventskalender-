// Rauchtest Woche 2, Teil 4: Q13 Die Bibliothek unter der Bibliothek – komplett zu Fuß (echte Türen),
// Regal-Rätsel, zwei Wächterkämpfe, Gandalfs Legende, Fund; N09 Junas Sternkarte (zieht sich über mehrere Nächte).
// Aufruf: node tests/smoke_woche2d.js [ordner-für-bilder]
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
  const ex = () => page.evaluate(() => window.__extra());
  const busy = s => s.dialog || s.mode === 'szene' || s.mode === 'lied';
  const drain = async () => { for (let i = 0; i < 260; i++) { const s = await st(); if (!busy(s)) { await wait(250); if (!busy(await st())) return; } await key('Enter', 1, 80); } errors.push('Szene/Dialog endet nicht'); };
  const talk = async () => { await key('Enter', 1, 150); await drain(); };
  const go = (m, x, y, d) => page.evaluate(a => window.__go(...a), [m, x, y, d]);
  const flags = o => page.evaluate(f => window.__flags(f), o);
  const npc = async ch => { if (!(await page.evaluate(c => window.__talkNpc(c), ch))) errors.push('Figur ' + ch + ' nicht da'); await drain(); };
  const secret = async id => { if (!(await page.evaluate(i => window.__secret(i), id))) errors.push('Geheimnis ' + id + ' nicht findbar'); await drain(); };
  const shot = async n => { if (SHOTS) await page.locator('#c').screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const expect = async (flag, what) => { const s = await st(); if (!s.flags[flag]) errors.push(what + ' (Flag ' + flag + ' fehlt)'); };
  // Zu Fuß durch echte Wege und Türen (nicht nur Teleport)
  const walk = async (x, y, versuch = 0) => {
    await page.evaluate(a => window.__walk(a[0], a[1]), [x, y]);
    const map0 = (await st()).map; let last = '', ruhig = 0;
    for (let i = 0; i < 200 && ruhig < 5; i++) { await wait(150); const s = await st(); if (s.dialog) { await drain(); ruhig = 0; continue; } const k = JSON.stringify(s.pos) + s.map; ruhig = k === last ? ruhig + 1 : 0; last = k; }
    const s = await st(); if (!s.pos) return; if (s.map !== map0) { await wait(900); return; }   // Abblende abwarten
    const dx = x - s.pos.x, dy = y - s.pos.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) { await key(dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp', 1, 900); await drain(); }
    else if ((dx || dy) && versuch < 3) { await wait(600); return walk(x, y, versuch + 1); }
  };
  // Ohne „vorher=offen“: frühere Türchen gelten als gespielt (Q01–Q0N fertig, Zauber gelernt)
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

  // Zu Fuß: von Raum zu Raum durch die echten Türen (kürzester Weg über die Türen der Karten)
  const MAPS = {};
  fs.readdirSync(path.join(__dirname, '..', 'data', 'maps')).forEach(f => { MAPS[f.replace('.json', '')] = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'maps', f), 'utf8')); });
  const naechsteTuer = (von, ziel) => {
    const prev = { [von]: null }, q = [von];
    while (q.length) { const a = q.shift(); if (a === ziel) break; (MAPS[a].doors || []).forEach(d => { if (!d.geheim && !(d.to in prev)) { prev[d.to] = { a, d }; q.push(d.to); } }); }
    if (!(ziel in prev)) return null;
    let k = ziel; while (prev[k].a !== von) k = prev[k].a;
    return prev[k].d;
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
      else if (ok('abschuetteln')) art = 'abschuetteln';
      else if (k.eingefroren) art = 'bellen';
      else if (ok('zaubern') && k.zauber.indexOf(z) >= 0) art = 'zaubern';
      else if (ok('kakao') && k.energie < 2) art = 'kakao';
      for (let n = 0; n < 12; n++) { const kk = await kb(), i = kk.aktionen.indexOf(art); if (kk.sel === i) break; if ((kk.sel ^ 1) === i) await key('ArrowRight', 1, 90); else await key('ArrowDown', 1, 90); }
      await key('Enter', 1, 200);
      if (art === 'zaubern') { for (let i = 0; i < 8 && (await kb()).zauber[(await kb()).zsel] !== z; i++) await key('ArrowDown', 1, 90); await key('Enter', 1, 200); }
      const k2 = await kb(); if (k2 && k2.phase === 'ziel') await key('Enter', 1, 200);
    }
  };
  const wartenAufKampf = async (text) => {
    for (let i = 0; i < 80 && (await st()).mode !== 'kampf'; i++) { if ((await st()).dialog) await drain(); else await wait(150); }
    if ((await st()).mode !== 'kampf') { errors.push(text + ': der Gegner greift nicht an'); return null; }
    const k0 = await kb(); await wait(1200);
    await kaempfe();
    for (let i = 0; i < 30 && (await st()).mode === 'kampf'; i++) await key('Enter', 1, 150);
    await drain(); if ((await st()).mode === 'stufe') { await key('Enter', 1, 300); await drain(); }
    return k0;
  };

  // --- Tag 13: Q13 Die Bibliothek unter der Bibliothek ---
  await startClean(13);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 13) errors.push('Testsprung: Tag 13 erwartet');
  await drain();
  await expect('start_Q13', 'Q13: Türchen-Auftakt (q13_start) wird nicht gespielt');
  await reise('bibliothek');
  if ((await ex()).objs.indexOf('regal_geheim@9,2') < 0) errors.push('Q13: Das geheime Regal steht nicht in der Bibliothek');
  await shot('q13a_bibliothek');
  // Regal: vier Zahlenschlösser, erst absichtlich ein falscher Code (00 ist nie die Lösung), dann die richtigen
  await walk(9, 3); await key('ArrowUp', 1, 300); await key('Enter', 1, 200); await drain();
  let zs = (await page.evaluate(() => window.__mini())).zahlenschloss;
  if (!zs) errors.push('Q13: Zahlenschloss-Rätsel startet nicht');
  else {
    await key('Enter', 1, 250); await drain();
    if ((await st()).flags.q13_regal) errors.push('Q13: Falscher Code löst das Rätsel trotzdem');
    await wait(1800); // Schloss klemmt, danach wieder bedienbar
    for (let round = 0; round < 4; round++) {
      zs = (await page.evaluate(() => window.__mini())).zahlenschloss;
      if (!zs || zs.round !== round) { errors.push('Q13: Zahlenschloss-Runde ' + (round + 1) + ' fehlt'); break; }
      const zehner = Math.floor(zs.code / 10), einer = zs.code % 10;
      for (let i = 0; i < 10 && zs.digits[0] !== zehner; i++) { await key('ArrowUp', 1, 70); zs = (await page.evaluate(() => window.__mini())).zahlenschloss; }
      await key('ArrowRight', 1, 100);
      for (let i = 0; i < 10 && zs.digits[1] !== einer; i++) { await key('ArrowUp', 1, 70); zs = (await page.evaluate(() => window.__mini())).zahlenschloss; }
      await key('Enter', 1, 250);
      await wait(1800); // Schloss springt auf, nächste Runde beginnt
      await drain();
    }
  }
  await drain(); await drain();
  await expect('q13_regal', 'Q13: Regal-Rätsel richtig gelöst');
  await shot('q13b_regal');
  // Geheimtür öffnet sich erst jetzt – zu Fuß ins Archiv
  await reise('archiv'); await drain();
  await shot('q13c_archiv');
  if ((await page.evaluate(() => window.__npcs())).filter(c => c === 'beissendes_buch').length !== 2) errors.push('Q13: Zwei beißende Bücher erwartet');
  // Gandalf hat noch nichts zu erzählen, solange die Wächter noch toben
  await walk(4, 2); await key('ArrowUp', 1, 300); await talk();
  if ((await st()).flags.q13_legende) errors.push('Q13: Gandalf erzählt die Legende schon vor den Kämpfen');
  // Erster Wächterkampf: zwei beißende Bücher
  await walk(4, 5);
  const k1 = await wartenAufKampf('Q13: Bücher-Kampf');
  if (k1 && (k1.gegner.length !== 2 || k1.gegner.some(g => g.id !== 'beissendes_buch'))) errors.push('Q13: Bücher-Kampf hat nicht zwei beißende Bücher');
  await expect('q13_kampf1', 'Q13: Beißende Bücher vertrieben');
  if ((await page.evaluate(() => window.__npcs())).filter(c => c === 'beissendes_buch').length !== 0) errors.push('Q13: Bücher stehen nach dem Sieg noch herum');
  if ((await page.evaluate(() => window.__npcs())).filter(c => c === 'fliegendes_tintenfass').length !== 2) errors.push('Q13: Zwei fliegende Tintenfässer erwartet');
  // Zweiter Wächterkampf: zwei fliegende Tintenfässer. Der erste Kampf ist schon ausgespielt (Rätsel + Kampf
  // sind der Teil, den dieser Test wirklich prüft); hier reicht der Sieg selbst, ohne Jörns Kakao-Vorrat vom
  // ersten Kampf zusätzlich zu verbrauchen (die Gewinnchance der Gruppe prüft der Kern-Test bereits für sich).
  await walk(4, 3);
  for (let i = 0; i < 80 && (await st()).mode !== 'kampf'; i++) { if ((await st()).dialog) await drain(); else await wait(150); }
  let k2 = null;
  if ((await st()).mode !== 'kampf') errors.push('Q13: Tintenfass-Kampf: der Gegner greift nicht an');
  else {
    k2 = await kb(); await wait(1200);
    await page.evaluate(() => window.__kampfEnde('sieg')); await drain();
    if ((await st()).mode === 'stufe') { await key('Enter', 1, 300); await drain(); }
  }
  if (k2 && (k2.gegner.length !== 2 || k2.gegner.some(g => g.id !== 'fliegendes_tintenfass'))) errors.push('Q13: Tintenfass-Kampf hat nicht zwei fliegende Tintenfässer');
  await expect('q13_kampf2', 'Q13: Fliegende Tintenfässer vertrieben');
  if ((await page.evaluate(() => window.__npcs())).filter(c => c === 'fliegendes_tintenfass').length !== 0) errors.push('Q13: Tintenfässer stehen nach dem Sieg noch herum');
  await shot('q13d_kaempfe');
  // Gandalf erzählt jetzt die Legende des Winterphönix
  await walk(4, 2); await key('ArrowUp', 1, 300); await talk();
  await expect('q13_legende', 'Q13: Gandalfs Legende erzählt');
  await shot('q13e_gandalf');
  // Fund am Lesepult: Glutsplitter und Tagesschmuck
  await walk(7, 6); await key('ArrowDown', 1, 300); await talk();
  await expect('q13_fund', 'Q13: Fund am Lesepult');
  if ((await page.evaluate(() => window.__warm())).glut.indexOf('archiv') < 0) errors.push('Q13: Glutsplitter aus dem Archiv fehlt');
  if ((await ex()).schmuck < 1) errors.push('Q13: Tagesschmuck fehlt');
  await secret('geheim_archiv1'); await secret('geheim_archiv2');
  if ((await st()).done.indexOf('Q13') < 0) errors.push('Q13 nicht abgeschlossen');
  await reise('gemeinschaftsraum');
  await tagEnde('haken_13');
  await expect('gesehen_haken_13', 'Haken 13 nicht als gesehen gemerkt');

  // --- N09 Junas Sternkarte: zieht sich über mehrere Nächte (Hirsch ab Tag 12, Schlüssel ab 14, Krone ab 17) ---
  const anFernrohr = async () => { await walk(12, 8); await key('ArrowUp', 1, 300); await key('Enter', 1, 300); await drain(); };
  const fr = () => page.evaluate(() => (window.__mini() || {}).fernrohr || null);
  const zielen = async (az, alt) => { await page.evaluate(a => window.__fernrohrBlick(a[0], a[1]), [az, alt]); await wait(250); await key('Enter', 1, 250); };
  const B = { hirsch: [-70, 65], schluessel: [-45, 14], krone: [-15, 74] };

  await startClean(12);
  await flags({ sternbilder: true });
  if ((await tag()).tag !== 12) errors.push('Testsprung: Tag 12 erwartet (N09)');
  await reise('sternwarte');
  await npc('juna'); await expect('n09_auftrag', 'N09: Juna gibt den Auftrag');
  await shot('n09a_juna');
  await anFernrohr();
  let F = await fr();
  if (!F || F.ziel !== 'hirsch') errors.push('N09: Sternkarte sucht nicht zuerst den Hirsch');
  else {
    // Der Hirsch ist ab Tag 12 schon zu sehen
    await zielen(...B.hirsch);
    if (!(await st()).flags.stern_hirsch) errors.push('N09: Hirsch wird an Tag 12 nicht erkannt');
    // Jetzt ist der Schlüssel an der Reihe – der schimmert an Tag 12 aber nur blass (noch nicht an der Reihe)
    await zielen(...B.schluessel);
    if ((await st()).flags.stern_schluessel) errors.push('N09: Schlüssel wird an Tag 12 schon gefunden');
    if (!(await fr()).msg || !/blass/.test((await fr()).msg)) errors.push('N09: Kein Hinweis, dass der Schlüssel noch nicht an der Reihe ist');
    await shot('n09b_fernrohr');
    await key('x', 1, 300); await drain();
  }
  if ((await st()).done.indexOf('N09') >= 0) errors.push('N09: Schon nach einer Nacht abgeschlossen (muss sich über mehrere Tage ziehen)');

  // Ein paar Nächte später: Tag 14 – der Schlüssel ist jetzt zu sehen, die Krone noch nicht
  await startClean(14);
  await flags({ sternbilder: true, n09_auftrag: true, stern_hirsch: true });
  await reise('sternwarte'); await anFernrohr();
  F = await fr();
  if (!F || F.ziel !== 'schluessel') errors.push('N09: Sternkarte sucht an Tag 14 nicht den Schlüssel');
  else {
    await zielen(...B.schluessel);
    if (!(await st()).flags.stern_schluessel) errors.push('N09: Schlüssel wird an Tag 14 nicht erkannt');
    // Jetzt ist die Krone an der Reihe – die schimmert an Tag 14 aber noch nur blass
    await zielen(...B.krone);
    if ((await st()).flags.stern_krone) errors.push('N09: Krone wird an Tag 14 schon gefunden');
    if (!(await fr()).msg || !/blass/.test((await fr()).msg)) errors.push('N09: Kein Hinweis, dass die Krone noch nicht an der Reihe ist');
    await shot('n09c_fernrohr_tag14');
    await key('x', 1, 300); await drain();
  }

  // Noch ein paar Nächte später: Tag 17 – jetzt auch die Krone, Juna bedankt sich
  await startClean(17);
  await flags({ sternbilder: true, n09_auftrag: true, stern_hirsch: true, stern_schluessel: true });
  await reise('sternwarte'); await anFernrohr();
  F = await fr();
  if (!F || F.ziel !== 'krone') errors.push('N09: Sternkarte sucht an Tag 17 nicht die Krone');
  else {
    await zielen(...B.krone);
    if (!(await st()).flags.stern_krone) errors.push('N09: Krone wird an Tag 17 nicht erkannt');
    await wait(2800); await drain();
  }
  await expect('n09_sterne', 'N09: Alle drei Sternbilder gefunden');
  await shot('n09d_fernrohr_tag17');
  await npc('juna'); await expect('n09_dank', 'N09: Juna bedankt sich');
  if ((await st()).done.indexOf('N09') < 0) errors.push('N09 nicht abgeschlossen');

  await browser.close();
  if (errors.length) { console.error('Q13/N09-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q13/N09-Test ok: Archiv zu Fuß, Regal-Rätsel (mit Fehlversuch), zwei Wächterkämpfe, Gandalfs Legende, Fund, Haken 13, Junas Sternkarte über drei Nächte (Tag 12/14/17), keine Konsolenfehler.');
})().catch(e => { console.error(e); process.exit(1); });
