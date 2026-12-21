// Rauchtest Woche 3, Teil 4: Q17 Die Karte des Baumeisters – komplett zu Fuß (echte Türen):
// Jörn kommt im Morgenfilm zurück, Bogensteins Geständnis, Bleistiftspur mit Gabelung und drei Kartenstücken,
// Frostschatten-Wache und Rechenschloss (mit Fehlversuch) im Uhrenturm, Karte mit Restauro flicken (mit falschem Zauber),
// drei Geheimgänge mit Clavis öffnen und durchlaufen, Nebenaufgabe N13, Haken 17.
// Aufruf: node tests/smoke_woche3d.js [ordner-für-bilder]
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
      else if (k.kakao === 0 && ok('kochen')) art = 'kochen';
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
  const schloss = async (n, was) => {
    let zs = null;
    for (let i = 0; i < 30 && !(zs = ((await page.evaluate(() => window.__mini())) || {}).zahlenschloss); i++) await wait(150);
    if (!zs) { errors.push(was + ': Zahlenschloss startet nicht'); return; }
    await key('Enter', 1, 250); await drain();
    if ((await page.evaluate(() => window.__mini())) === null) { errors.push(was + ': Falscher Code beendet das Schloss'); return; }
    await wait(1800);
    for (let round = 0; round < n; round++) {
      zs = ((await page.evaluate(() => window.__mini())) || {}).zahlenschloss;
      if (!zs || zs.round !== round) { errors.push(was + ': Runde ' + (round + 1) + ' fehlt'); return; }
      const zehner = Math.floor(zs.code / 10), einer = zs.code % 10;
      for (let i = 0; i < 10 && zs.digits[0] !== zehner; i++) { await key('ArrowUp', 1, 70); zs = (await page.evaluate(() => window.__mini())).zahlenschloss; }
      await key('ArrowRight', 1, 100);
      for (let i = 0; i < 10 && zs.digits[1] !== einer; i++) { await key('ArrowUp', 1, 70); zs = (await page.evaluate(() => window.__mini())).zahlenschloss; }
      await key('Enter', 1, 250); await wait(1800); await drain();
    }
    await drain();
  };
  const gang = async (nr, raum, vorX, ziel, ausX, ausY) => {
    await reise(raum); await drain();
    // einen Schritt vor dem Zeichen anhalten, dann heran: das funkelnde Zeichen meldet sich von selbst
    await walk(vorX, 4); await drain();
    await key('ArrowUp', 1, 600);
    await zaubern('clavis'); await wait(900); await drain(); await wait(600); await drain();
    await expect('q17_gang_' + nr, 'Q17: Geheimgang ' + nr + ' öffnet sich nicht mit Clavis');
    await shot('q17g' + nr + '_offen');
    await key('ArrowUp', 1, 900); await wait(700); await drain();
    if ((await st()).map === raum) errors.push('Q17: Gang ' + nr + ' lässt sich nicht betreten');
    await walk(ausX, ausY - 1); await key('ArrowDown', 1, 900); await wait(700); await drain();
    if ((await st()).map !== ziel) errors.push('Q17: Gang ' + nr + ' führt nicht nach ' + ziel + ' (' + (await st()).map + ')');
  };

  // --- Tag 17: Q17 Die Karte des Baumeisters ---
  await startClean(17);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 17) errors.push('Testsprung: Tag 17 erwartet');
  await drain();
  if (!(await hatFolger('joern'))) errors.push('Q17: Jörn kommt im Morgenfilm nicht als Begleiter zurück');
  if (!(await hatFolger('diego'))) errors.push('Q17: Diego ist nicht dabei');
  if (await hatFolger('lotte')) errors.push('Q17: Lotte läuft fälschlich mit');
  await expectNot('joern_eis', 'Q17: Jörn gilt noch als erstarrt');
  if ((await page.evaluate(() => window.__npcs())).indexOf('joern') >= 0) errors.push('Q17: Jörn steht nach dem Morgenfilm doppelt im Raum');
  await shot('q17a_morgen');

  // Galerie: Bogenstein gesteht
  await reise('portraetgalerie'); await drain();
  await walk(2, 3); await key('ArrowUp', 1, 300); await talk();
  await expect('q17_gestaendnis', 'Q17: Bogensteins Geständnis (q17_gestaendnis) läuft nicht');
  if (!(await ex()).objs.some(o => o.indexOf('bleistift@') === 0)) errors.push('Q17: Kein Bleistiftstrich in der Galerie');
  await shot('q17b_gestaendnis');

  // Bleistiftspur zu Fuß: Ahnengang → Treppenhaus, Gabel, drei Kartenstücke
  await reise('treppenhaus'); await drain();
  await walk(5, 12); await drain();
  await expect('q17_gabel_gesehen', 'Q17: Die Gabelung der Spur meldet sich nicht');
  await walk(2, 8); await drain();
  await expect('q17_stueck_1', 'Q17: Kartenstück 1 (Nische) nicht gefunden');
  await walk(10, 4); await drain();
  await expect('q17_stueck_2', 'Q17: Kartenstück 2 (Galerie oben) nicht gefunden');
  await shot('q17c_spur');
  await walk(11, 13); await drain();
  await expect('q17_stueck_3', 'Q17: Kartenstück 3 (rechts unten) nicht gefunden');

  // Uhrenturm: Frostschatten bewachen die Kiste
  await reise('uhrenturm'); await drain();
  await walk(11, 7);
  const ks = await wartenAufKampf('Q17: Frostschatten-Wache');
  if (ks && (ks.gegner.length !== 2 || ks.gegner.some(g => g.id !== 'frostschatten'))) errors.push('Q17: Wache hat nicht zwei Frostschatten');
  await expect('q17_wache_sieg', 'Q17: Frostschatten-Wache nicht besiegt');
  await walk(13, 8); await key('ArrowDown', 1, 300); await key('Enter', 1, 200); await drain();
  await schloss(6, 'Q17: Bogensteins Kiste');
  await expect('q17_mitte', 'Q17: Kiste nicht geöffnet');
  await shot('q17d_kiste');

  // Galerie: Karte flicken – erst falscher Zauber, dann Restauro
  await reise('portraetgalerie'); await drain();
  await walk(2, 3); await key('ArrowUp', 1, 300); await key('Enter', 1, 200);
  await zaubern('luxa'); await drain();
  await expectNot('q17_karte', 'Q17: Falscher Zauber flickt die Karte trotzdem');
  await key('Enter', 1, 200); await zaubern('restauro'); await drain();
  await expect('q17_karte', 'Q17: Karte wird mit Restauro nicht heil');
  if (!(await ex()).objs.some(o => o.indexOf('bauplan@') === 0)) errors.push('Q17: Bauplan liegt nicht auf dem Tisch');
  await shot('q17e_karte');

  // Drei Geheimgänge öffnen und durchlaufen
  await gang(1, 'gemeinschaftsraum', 12, 'grosse_halle', 7, 5);
  await gang(2, 'bibliothek', 18, 'innenhof', 6, 6);
  // Gang 3 absichtlich von der anderen Seite (Eulenturm) öffnen – jeder Gang geht von beiden Enden auf
  await gang(3, 'eulenturm', 6, 'uhrenturm', 1, 5);
  await shot('q17f_zinnen');
  if ((await st()).done.indexOf('Q17') < 0) errors.push('Q17 nicht abgeschlossen');

  // Nebenaufgabe N13: Pits Seiten
  await reise('gemeinschaftsraum'); await drain();
  await npc('pit'); await expect('n13_auftrag', 'N13: Pit gibt keinen Auftrag');
  await walk(3, 11); await drain();
  await expect('n13_seite_1', 'N13: Seite im Gemeinschaftsraum nicht gefunden');
  // Bibliothek von Hand: Im Lesesessel liegt auch das alte Geheimnis „lose Buchseite“ – es darf Pits Seite nicht verdecken
  await go('bibliothek', 16, 11, 'right'); await wait(600); await drain();
  for (let i = 0; i < 4 && !(await st()).flags.n13_seite_2; i++) { await key('Enter', 1, 300); await drain(); }
  await expect('n13_seite_2', 'N13: Seite im Lesesessel der Bibliothek lässt sich nicht einsammeln');
  for (const [m, x, y, id] of [['treppenhaus', 12, 11, 'n13_seite_3'], ['grosse_halle', 7, 13, 'n13_seite_4']]) {
    await go(m, x, y, 'up'); await wait(600); await drain(); await secret(id);
    await expect(id, 'N13: ' + id + ' nicht gefunden');
  }
  await go('gemeinschaftsraum', 6, 4, 'up'); await wait(600); await drain();
  const g0 = (await page.evaluate(() => window.__warm())).glut.length;
  await npc('pit'); await expect('n13_fertig', 'N13: Pit bedankt sich nicht');
  if ((await page.evaluate(() => window.__warm())).glut.length !== g0 + 1) errors.push('N13: kein Glutsplitter als Belohnung');

  await tagEnde('haken_17');
  await expect('gesehen_haken_17', 'Haken 17 nicht als gesehen gemerkt');
  await expect('blaugang17_da', 'Haken 17: Die blaue Linie erscheint nicht auf der Karte');
  await shot('q17g_haken');

  await browser.close();
  if (errors.length) { console.error('Q17-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q17-Test ok: Jörn kommt im Morgenfilm zurück, Bogensteins Geständnis, Bleistiftspur zu Fuß mit Gabelung und drei Kartenstücken, Frostschatten-Wache, Rechenschloss (mit Fehlversuch), Karte mit Restauro (nach falschem Zauber), drei Geheimgänge geöffnet und durchlaufen, N13, Haken 17 mit blauer Linie, keine Konsolenfehler.');
})().catch(e => { console.error(e); process.exit(1); });
