// Rauchtest Woche 3, Teil 6: Q19 Die letzte Glut – komplett zu Fuß (echte Türen):
// Morgenfilm (Feder singt, Pimpernells Zettel), Feder am Kamin, Sternwald in der Sternwarte, Bahnen im Fernrohr
// (Köderstern als Fehler, dann sechs Kurven), Abend, Spiegelsee bei Nacht, Nest mit Flammula (nach falschem Zauber),
// Feder singt im Nest, Frostschatten tragen den Funken fort, Besenflug (von Hand angespielt, abgebrochen, dann
// alle drei Abschnitte), Frostschatten am Funken (Niederlage → Neuversuch,
// dann Sieg mit Diego, der den Funken deckt), Nachtszene, Haken 19 (Funke fliegt nach Norden, „Danke.“).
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
  // Sternwalds Bahnen: erst von Hand ein Köderstern (Fehler, Tipp) und der erste richtige Stern, dann der Mitspieler
  const kurven = async was => {
    let m = null;
    for (let i = 0; i < 30 && !((m = await page.evaluate(() => window.__mini())) && m.type === 'kurven'); i++) await wait(150);
    if (!m || m.type !== 'kurven') { errors.push(was + ': Fernrohr zeigt keine Bahnen'); return; }
    await wait(400);
    await key('ArrowLeft', 4, 90); await key('ArrowDown', 1, 90); await key('Enter', 1, 250);
    m = await page.evaluate(() => window.__mini());
    if (!m || m.fehl !== 1 || m.gew !== 0) errors.push(was + ': Köderstern (−4|−1) zählt nicht als Fehler');
    await key('ArrowUp', 4, 90); await key('Enter', 1, 250);
    m = await page.evaluate(() => window.__mini());
    if (!m || m.gew !== 1) errors.push(was + ': Richtiger Stern (−4|3) lässt sich nicht verbinden');
    await shot('q19b2_bahnen');
    await page.evaluate(() => window.__miniBot(true));
    for (let i = 0; i < 200 && (await page.evaluate(() => window.__mini())); i++) await wait(250);
    await page.evaluate(() => window.__miniBot(false));
    if (await page.evaluate(() => window.__mini())) errors.push(was + ': Bahnen enden nicht');
    await drain();
  };

  // Besenflug: erst selbst ein paar Wellen fliegen (Treffer zählen), abbrechen, dann mit dem Mitspieler durch alle Abschnitte
  const flug = async () => {
    const besen = async () => { await walk(9, 9); await key('ArrowRight', 1, 250); await key('Enter', 1, 250); await drain(); };
    await besen();
    let m = await page.evaluate(() => window.__mini());
    if (!m || m.type !== 'flug') { errors.push('Q19: Besen startet keinen Flug'); return; }
    if (m.herzen !== 3 || m.abschnitt !== 0) errors.push('Q19: Flug beginnt nicht mit drei Herzen im ersten Abschnitt');
    await wait(4500); await shot('q19e_flug');
    m = await page.evaluate(() => window.__mini());
    if (!m || m.phase !== 'flug') errors.push('Q19: Flug läuft nicht an (' + (m && m.phase) + ')');
    for (let i = 0; i < 8; i++) { await key(i % 2 ? 'ArrowDown' : 'ArrowUp', 1, 300); }
    await key('Escape', 1, 300); await drain();
    if (await page.evaluate(() => window.__mini())) errors.push('Q19: Flug lässt sich nicht abbrechen');
    await expectNot('q19_flug', 'Q19: Abgebrochener Flug zählt als geschafft');
    await page.evaluate(() => window.__miniBot(true));
    await besen();
    let seen = new Set();
    for (let i = 0; i < 400 && (m = await page.evaluate(() => window.__mini())); i++) { seen.add(m.abschnitt); if (m.abschnitt === 2 && !seen.has('shot')) { seen.add('shot'); await wait(9000); await shot('q19e2_flug_wolken'); } await wait(500); }
    await page.evaluate(() => window.__miniBot(false));
    if (!seen.has(2)) errors.push('Q19: Flug erreicht den dritten Abschnitt nicht');
    if (m) errors.push('Q19: Flug endet nicht');
    await drain(); await wait(500); await drain();
  };

  // --- Tag 19: Q19 Die letzte Glut ---
  await startClean(19);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 19) errors.push('Testsprung: Tag 19 erwartet');
  await drain();
  await expect('q19_auftakt', 'Q19: Morgenfilm läuft nicht');
  if (!(await hatFolger('joern')) || !(await hatFolger('diego'))) errors.push('Q19: Jörn und Diego sind nicht dabei');
  if ((await ex()).objs.indexOf('goldfeder@16,3') < 0) errors.push('Q19: Goldene Feder liegt nicht am Kamin');
  await shot('q19a_morgen');
  // Feder am Kamin nehmen
  await walk(16, 4); await key('ArrowUp', 1, 300); await talk();
  await expect('q19_feder', 'Q19: Feder lässt sich nicht nehmen');
  if ((await ex()).objs.indexOf('goldfeder@16,3') >= 0) errors.push('Q19: Feder liegt nach dem Nehmen noch da');

  // Zu Fuß in die Sternwarte
  await reise('sternwarte'); await drain();
  if ((await page.evaluate(() => window.__npcs())).indexOf('sternwald') < 0) errors.push('Q19: Sternwald ist nicht in der Sternwarte');
  await walk(10, 8); await npc('sternwald');
  await expect('q19_sternwald', 'Q19: Sternwald erklärt nichts');
  await shot('q19b_sternwarte');
  await walk(12, 8); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); await drain();
  await kurven('Q19 Bahnen');
  for (let i = 0; i < 20 && !(await st()).flags.q19_abend; i++) { await wait(300); await drain(); }
  await expect('q19_rechnung', 'Q19: Bahnen nicht gezeichnet');
  await expect('q19_abend', 'Q19: Abend bricht nicht an');
  if ((await page.evaluate(() => window.__npcs())).indexOf('sternwald') >= 0) errors.push('Q19: Sternwald bleibt nach der Rechnung in der Sternwarte');

  // Zu Fuß an den Spiegelsee
  await reise('seeweg'); await shot('q19c_seeweg_nacht');
  await reise('spiegelsee'); await wait(600); await drain(); await wait(400); await drain();
  await expect('q19_see', 'Q19: Ankunftsfilm am See läuft nicht');
  if ((await page.evaluate(() => window.__npcs())).indexOf('sternwald') < 0) errors.push('Q19: Sternwald wartet nicht am See');
  await shot('q19d_see');
  // Nest: erst falscher Zauber, dann Flammula
  await walk(6, 8); await key('ArrowUp', 1, 300); await key('Enter', 1, 200);
  await zaubern('luxa'); await drain();
  await expectNot('q19_nest', 'Q19: Falscher Zauber taut das Nest trotzdem auf');
  await key('Enter', 1, 200); await zaubern('flammula'); await wait(800); await drain(); await wait(400); await drain();
  await expect('q19_nest', 'Q19: Flammula taut das Nest nicht auf');
  // Besen liegt erst da, wenn der Funke fort ist
  if ((await ex()).objs.some(o => o.indexOf('besen@') === 0)) errors.push('Q19: Besen liegt schon vor dem Ruf am Ufer');
  // Feder ins Nest: sie singt, der Funke steigt auf und wird fortgetragen
  await walk(6, 8); await key('ArrowUp', 1, 300); await key('Enter', 1, 250);
  for (let i = 0; i < 120 && !(await st()).flags.q19_funke_weg; i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(150); }
  await expect('q19_feder_gelegt', 'Q19: Feder lässt sich nicht ins Nest legen');
  await expect('q19_funke_weg', 'Q19: Frostschatten tragen den Funken nicht fort');
  await wait(1500); await shot('q19e0_funke_fort'); await drain(); await wait(800); await drain();
  if (!(await ex()).objs.some(o => o.indexOf('besen@10,9') === 0)) errors.push('Q19: Besen liegt nicht am Ufer');
  await flug();
  await expect('q19_flug', 'Q19: Flug nicht geschafft');
  await expect('q19_funke_da', 'Q19: Funke ist nach dem Flug nicht zurück im Nest');

  // Kampf: erst eine Niederlage (Funke erlischt) → Neuversuch am See, dann Sieg
  for (let i = 0; i < 150 && (await st()).mode !== 'kampf'; i++) { if ((await st()).dialog) await drain(); else await wait(150); }
  if ((await st()).mode !== 'kampf') errors.push('Q19: Die Frostschatten greifen nicht an');
  else {
    const k0 = await kb();
    if (!k0.funkeMax || k0.gegner.length !== 2 || k0.gegner.some(g => g.id !== 'frostschatten')) errors.push('Q19: Kampf hat nicht zwei Frostschatten und einen Funken');
    if (k0.aktionen.indexOf('decken') < 0) errors.push('Q19: Diego kann den Funken nicht decken');
    await wait(1200); await shot('q19f_kampf');
    await page.evaluate(() => window.__kampfEnde('funke')); await wait(1500); await drain(); await wait(600); await drain();
    await expect('q19_gerettet', 'Q19: Nach erloschenem Funken kein Rettungsfilm');
    if ((await st()).map !== 'spiegelsee') errors.push('Q19: Nach der Niederlage nicht am See');
    await expectNot('q19_kampf', 'Q19: Niederlage zählt als Sieg');
  }
  await wartenAufKampf('Q19: Frostschatten (zweiter Versuch)');
  await wait(800); await drain(); await wait(600); await drain();
  await expect('q19_kampf', 'Q19: Kampf am Funken nicht gewonnen');
  if (!gedecktZahl) errors.push('Q19: Diego hat im Kampf nie gedeckt (Schatten schleichen nicht?)');
  if ((await st()).done.indexOf('Q19') < 0) errors.push('Q19 nicht abgeschlossen');
  await shot('q19g_sieg');

  // Zu Fuß zurück und Tagesende
  await reise('gemeinschaftsraum'); await drain();
  if ((await st()).map !== 'gemeinschaftsraum') errors.push('Q19: Rückweg zum Gemeinschaftsraum klappt nicht');
  await tagEnde('haken_19');
  await expect('gesehen_haken_19', 'Haken 19 nicht als gesehen gemerkt');
  await expect('q19_funke_fort', 'Haken 19: Funke fliegt nicht fort');
  await shot('q19h_haken');

  await browser.close();
  if (errors.length) { console.error('Q19-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q19-Test ok: Morgenfilm, Feder am Kamin, Sternwald, Sternwalds Bahnen im Fernrohr (Köder, dann sechs Kurven), Abend, Spiegelsee bei Nacht, Nest mit Flammula, Feder singt, Funke fortgetragen, Besenflug (drei Abschnitte, mit Abbruch), Niederlage und Neuversuch, Sieg mit Diego (' + gedecktZahl + '× gedeckt), Nacht und Haken 19.');
})().catch(e => { console.error(e); process.exit(1); });
