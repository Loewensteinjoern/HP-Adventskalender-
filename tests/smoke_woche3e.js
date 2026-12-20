// Rauchtest Woche 3, Teil 5: Q18 Das Eis unter Schneeweiler – komplett zu Fuß (echte Türen):
// Morgenfilm mit Mailo, Mailo führt über Seeweg und Dorfweg nach Schneeweiler, Grete in der Teestube,
// Brunnen mit Flammula (nach falschem Zauber), Brunnenschacht, starke Frostschatten (Custodia + Luxa),
// Eisgolem (Flammula), Eisorgel mit vier Durchgängen (mit Fehlversuch), Raureifs Gang mit Custodia versiegeln,
// Nebenaufgabe N11 (Lebkuchen), Nachtszene (Mailo bleibt im Korb), Haken 18 mit blauem Schnee.
// Aufruf: node tests/smoke_woche3e.js [ordner-für-bilder]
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
      let art = 'schneeball', zz = z;
      if (k.waerme <= 4 && ok('kakao')) art = 'kakao';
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
  const orgel = async (fehler) => {
    const PF = { 1: 4, 2: 6, 3: 8, 4: 10, 5: 12 };
    const an = async v => { await walk(PF[v], 5); await key('ArrowUp', 1, 220); await key('Enter', 1, 220); };
    let fehlerGemacht = !fehler;
    for (let runde = 0; runde < 4; runde++) {
      // Winterstimme singt vor
      await walk(8, 2); await key('ArrowUp', 1, 250); await key('Enter', 1, 200);
      let d = null;
      for (let i = 0; i < 40 && !(d = await page.evaluate(() => window.__demo())); i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(100); }
      if (!d || d.id !== 'q18_orgel') { errors.push('Q18: Die Winterstimme singt nichts vor'); return; }
      await drain();
      const r0 = (await st()).flags.q18_orgel_runde || 0;
      await wait(d.folge.length * 750 + 500);
      if (!fehlerGemacht && runde === 1) {
        fehlerGemacht = true;
        await an(d.folge[0] === 1 ? 2 : 1); await drain();
        if (((await st()).flags.q18_orgel_runde || 0) !== r0) errors.push('Q18: Falsche Pfeife zählt trotzdem');
        await wait(d.folge.length * 750 + 900); await drain();
      }
      for (const v of d.folge) await an(v);
      await wait(500); await drain();
      if (runde < 3 && ((await st()).flags.q18_orgel_runde || 0) !== r0 + 1) { errors.push('Q18: Durchgang ' + (r0 + 1) + ' der Eisorgel nicht geschafft'); return; }
    }
    await wait(800); await drain(); await wait(600); await drain();
  };

  // --- Tag 18: Q18 Das Eis unter Schneeweiler ---
  await startClean(18);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 18) errors.push('Testsprung: Tag 18 erwartet');
  await drain();
  await expect('q18_auftakt', 'Q18: Morgenfilm mit Mailo läuft nicht');
  if (!(await hatFolger('joern')) || !(await hatFolger('diego'))) errors.push('Q18: Jörn und Diego sind nicht dabei');
  const gd = await page.evaluate(() => window.__guide());
  if (!gd || gd.char !== 'mailo') errors.push('Q18: Mailo führt nicht voraus (Lotse)');
  if ((await page.evaluate(() => window.__npcs())).indexOf('mailo') >= 0) errors.push('Q18: Mailo steht zusätzlich noch im Korb');
  await shot('q18a_morgen');

  // Mailo führt: zu Fuß durch die Türen bis Schneeweiler
  await reise('dorfweg'); await drain();
  const gd2 = await page.evaluate(() => window.__guide());
  if (!gd2 || gd2.char !== 'mailo') errors.push('Q18: Mailo führt auf dem Dorfweg nicht mehr');
  await shot('q18b_dorfweg');
  await reise('schneeweiler'); await wait(600); await drain(); await wait(400); await drain();
  await expect('q18_dorf', 'Q18: Ankunftsfilm in Schneeweiler läuft nicht');
  if ((await page.evaluate(() => window.__npcs())).indexOf('mailo') < 0) errors.push('Q18: Mailo wartet nicht am Brunnen');
  await shot('q18c_dorf');
  // Brunnen vor dem Gespräch mit Grete: noch nichts zu machen
  await walk(10, 8); await key('ArrowUp', 1, 300); await talk();
  await expectNot('q18_brunnen', 'Q18: Brunnen öffnet sich vor dem Gespräch mit Grete');

  // Teestube: Grete
  await reise('teestube'); await drain();
  await walk(5, 5); await npc('grete');
  await expect('q18_grete', 'Q18: Grete erzählt nichts vom Brunnen');
  await npc('grete');
  await expect('n11_auftrag', 'N11: Grete gibt keinen Lebkuchen-Auftrag');
  await shot('q18d_teestube');

  // Brunnen: erst falscher Zauber, dann Flammula
  await reise('schneeweiler'); await drain();
  await walk(10, 8); await key('ArrowUp', 1, 300); await key('Enter', 1, 200);
  await zaubern('luxa'); await drain();
  await expectNot('q18_brunnen', 'Q18: Falscher Zauber taut den Brunnen trotzdem auf');
  await key('Enter', 1, 200); await zaubern('flammula'); await wait(800); await drain(); await wait(400); await drain();
  await expect('q18_brunnen', 'Q18: Flammula taut den Brunnen nicht auf');
  if (!(await hatFolger('mailo'))) errors.push('Q18: Mailo kommt am Brunnen nicht mit');
  await shot('q18e_brunnen');

  // Hinab: Brunnenschacht → Wintergewölbe
  await key('ArrowUp', 1, 900); await wait(700); await drain();
  if ((await st()).map !== 'brunnenschacht') errors.push('Q18: Der offene Brunnen führt nicht in den Schacht (' + (await st()).map + ')');
  await reise('wintergewoelbe'); await wait(600); await drain(); await wait(400); await drain();
  await expect('q18_gewoelbe', 'Q18: Film im Wintergewölbe läuft nicht');
  await shot('q18f_gewoelbe');
  const ks = await wartenAufKampf('Q18: Starke Frostschatten');
  if (ks && (ks.gegner.length !== 2 || ks.gegner.some(g => g.id !== 'frostschatten_stark'))) errors.push('Q18: Wache hat nicht zwei starke Frostschatten');
  await expect('q18_schatten_sieg', 'Q18: Starke Frostschatten nicht besiegt');
  // Eisgolem am Durchgang
  await walk(17, 7); await key('ArrowRight', 1, 300); await key('Enter', 1, 200);
  const kg = await wartenAufKampf('Q18: Eisgolem');
  if (kg && (kg.gegner.length !== 1 || kg.gegner[0].id !== 'eisgolem')) errors.push('Q18: Kein Eisgolem im Kampf');
  if (kg && kg.energie < 6) errors.push('Q18: Vor dem Eisgolem keine Verschnaufpause (Energie ' + kg.energie + ')');
  await expect('q18_golem_sieg', 'Q18: Eisgolem nicht besiegt');
  if ((await page.evaluate(() => window.__npcs())).indexOf('eisgolem') >= 0) errors.push('Q18: Eisgolem steht nach dem Sieg noch da');

  // Eisgang → Singende Halle
  await reise('singende_halle'); await wait(600); await drain(); await wait(400); await drain();
  await expect('q18_halle', 'Q18: Film in der Singenden Halle läuft nicht');
  await walk(6, 5); await key('ArrowUp', 1, 250); await talk();
  await expectNot('q18_orgel_bereit', 'Q18: Pfeifen klingen, bevor die Winterstimme gesungen hat');
  await shot('q18g_halle');
  await orgel(true);
  await expect('q18_orgel', 'Q18: Eisorgel nicht gelöst');
  await expect('schlossgang_da', 'Q18: Raureifs Gang erscheint nicht');
  await shot('q18h_orgel');
  // Raureifs Gang versiegeln: erst falscher Zauber, dann Custodia
  await walk(14, 2); await key('ArrowUp', 1, 300); await key('Enter', 1, 200);
  await zaubern('luxa'); await drain();
  await expectNot('q18_siegel', 'Q18: Falscher Zauber versiegelt den Gang trotzdem');
  await key('Enter', 1, 200); await zaubern('custodia'); await wait(900); await drain(); await wait(600); await drain();
  await expect('q18_siegel', 'Q18: Custodia versiegelt den Gang nicht');
  await drain();
  if ((await st()).done.indexOf('Q18') < 0) errors.push('Q18 nicht abgeschlossen');
  await shot('q18i_siegel');

  // Zurück zu Fuß bis in die Teestube (Weg durchs Gewölbe und den Brunnen hinauf)
  await reise('teestube'); await drain();
  if ((await st()).map !== 'teestube') errors.push('Q18: Rückweg in die Teestube klappt nicht');

  // Nebenaufgabe N11: Zutaten
  for (const [m, x, y, id] of [['gewaechshaus', 12, 7, 'n11_honig'], ['grosse_halle', 19, 13, 'n11_zimt'], ['wildhuetterhuette', 10, 3, 'n11_nuesse']]) {
    await go(m, x, y + 1, 'up'); await wait(600); await drain(); await secret(id);
    await expect(id, 'N11: ' + id + ' nicht gefunden');
  }
  await go('teestube', 5, 4, 'up'); await wait(600); await drain();
  const g0 = (await page.evaluate(() => window.__warm())).glut.length;
  await npc('grete'); await expect('n11_fertig', 'N11: Grete bedankt sich nicht');
  if ((await page.evaluate(() => window.__warm())).glut.length !== g0 + 1) errors.push('N11: kein Glutsplitter als Belohnung');

  await tagEnde('haken_18');
  await expect('gesehen_haken_18', 'Haken 18 nicht als gesehen gemerkt');
  await expect('q18_tee_eis', 'Haken 18: Gretes Tee gefriert nicht');
  await expect('blauschnee', 'Haken 18: Kein blauer Schnee');
  if (await hatFolger('mailo')) errors.push('Q18: Mailo läuft nach der Nacht noch mit');
  await shot('q18j_haken');

  await browser.close();
  if (errors.length) { console.error('Q18-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q18-Test ok: Morgenfilm, Mailo führt zu Fuß nach Schneeweiler, Grete, Brunnen mit Flammula (nach falschem Zauber), Brunnenschacht, starke Frostschatten mit Custodia-Kuppel, Eisgolem, Eisorgel (vier Durchgänge, mit Fehlversuch), Raureifs Gang mit Custodia versiegelt (nach falschem Zauber), Rückweg zu Fuß, N11, Haken 18 mit blauem Schnee, keine Konsolenfehler.');
})().catch(e => { console.error(e); process.exit(1); });
