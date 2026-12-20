// Rauchtest Woche 4, Teil 1: Q20 Die Ruinen des ersten Winters – komplett zu Fuß (echte Türen):
// Morgenfilm, Mailo führt bis zur Singenden Halle, Nordgang, Ruinenhof mit Funkenspur und Gabelung, vier Säulen mit
// Flammula (erst falscher Zauber), starke Frostschatten an der vierten Säule, Tor mit den vier Runen, Bodenplatten im
// Säulengang (von Hand eine falsche Platte, abgebrochen, dann alle drei Abschnitte), Skarns drei Fragen (mit einer
// falschen Antwort), Kettenkampf (Niederlage → Neuversuch, dann Sieg mit Diegos Nase), Heimflug auf Skarn als Ich-Sicht-Minispiel
// (von Hand lenken, abbrechen, dann drei Abschnitte), Nacht, Haken 20.
// Aufruf: node tests/smoke_woche4.js [ordner-für-bilder]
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
  // Skarns Ketten: Diego schnüffelt den Frost, dann Flammula auf genau diese Kette
  let schnueffelZahl = 0;
  const kettenKampf = async () => {
    for (let r = 0; r < 60; r++) {
      let k = null;
      for (let i = 0; i < 120; i++) {
        if ((await st()).dialog) { await key('Enter', 1, 80); continue; }
        k = await kb(); if (!k || k.phase === 'menu') break;
        if (k.phase === 'ev' || k.phase === 'ende') await key('Enter', 1, 120); else await wait(120);
      }
      if (!k) return;
      const lebend = k.gegner.filter(g => g.kraft > 0).length;
      let art = 'zaubern';
      if (k.eingefroren) art = k.kakao ? 'kakao' : 'mut';
      else if (k.energie < 2) art = k.kakao ? 'kakao' : 'kochen';
      else if (lebend > 1 && !k.erkannt[k.frost]) art = 'schnueffeln';
      if (art === 'schnueffeln') schnueffelZahl++;
      for (let n = 0; n < 12; n++) { const kk = await kb(), i = kk.aktionen.indexOf(art); if (kk.sel === i) break; if ((kk.sel ^ 1) === i) await key('ArrowRight', 1, 90); else await key('ArrowDown', 1, 90); }
      await key('Enter', 1, 200);
      if (art === 'zaubern') {
        for (let i = 0; i < 8 && (await kb()).zauber[(await kb()).zsel] !== 'flammula'; i++) await key('ArrowDown', 1, 90);
        await key('Enter', 1, 200);
        for (let i = 0; i < 6; i++) { const kk = await kb(); if (!kk || kk.phase !== 'ziel' || kk.ziel === kk.frost) break; await key('ArrowRight', 1, 120); }
        const kk = await kb(); if (kk && kk.phase === 'ziel') await key('Enter', 1, 200);
      }
    }
  };
  const antwort = async (idx, was) => {
    for (let i = 0; i < 60 && !(await tag()).frage; i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(120); }
    if (!(await tag()).frage) { errors.push(was + ': keine Auswahl'); return; }
    await key('ArrowDown', idx, 120); await key('Enter', 1, 250);
  };

  // --- Tag 20: Q20 Die Ruinen des ersten Winters ---
  await startClean(20);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 20) errors.push('Testsprung: Tag 20 erwartet');
  await drain();
  await expect('q20_auftakt', 'Q20: Morgenfilm läuft nicht');
  if (!(await hatFolger('joern')) || !(await hatFolger('diego'))) errors.push('Q20: Jörn und Diego sind nicht dabei');
  await shot('q20a_morgen');
  if ((await page.evaluate(() => window.__npcs())).indexOf('mailo') < 0 && !(await ex()).lotse) { /* Lotse wird erst unterwegs sichtbar */ }

  // Zu Fuß bis zur Singenden Halle (Mailo führt), dann durch den Nordgang
  await reise('singende_halle'); await wait(600); await drain(); await wait(400); await drain();
  await expect('q20_halle', 'Q20: Film in der Singenden Halle läuft nicht');
  await shot('q20b_halle');
  await reise('nordstollen'); await shot('q20c_nordstollen');
  await reise('ruinenhof'); await wait(600); await drain(); await wait(400); await drain();
  await expect('q20_ankunft', 'Q20: Ankunft in den Ruinen läuft nicht');
  await shot('q20d_ruinenhof');
  // Spur bis zur Gabelung
  await walk(10, 9); await walk(10, 8); await wait(500); await drain();
  await expect('q20_gabel', 'Q20: Gabelung meldet sich nicht');
  // Säule 1: erst falscher Zauber, dann Flammula
  await walk(3, 3); await key('ArrowUp', 1, 300); await key('Enter', 1, 200);
  await zaubern('luxa'); await drain();
  await expectNot('q20_saeule_1', 'Q20: Falscher Zauber taut die Säule trotzdem auf');
  await key('Enter', 1, 200); await zaubern('flammula'); await drain();
  await expect('q20_saeule_1', 'Q20: Säule 1 taut nicht auf');
  await walk(16, 3); await key('ArrowUp', 1, 300); await key('Enter', 1, 200); await zaubern('flammula'); await drain();
  await expect('q20_saeule_2', 'Q20: Säule 2 taut nicht auf');
  await walk(3, 11); await key('ArrowUp', 1, 300); await key('Enter', 1, 200); await zaubern('flammula'); await drain();
  await expect('q20_saeule_3', 'Q20: Säule 3 taut nicht auf');
  await shot('q20e_saeulen');
  // Säule 4 wird bewacht
  await page.evaluate(() => window.__walk(14, 11));
  const k0 = await wartenAufKampf('Q20: Starke Frostschatten an der vierten Säule');
  if (k0 && (k0.gegner.length !== 2 || k0.gegner.some(g => g.id !== 'frostschatten_stark'))) errors.push('Q20: Säule 4 nicht von zwei starken Frostschatten bewacht');
  await drain(); await expect('q20_schatten_sieg', 'Q20: Schattenkampf an Säule 4 nicht gewonnen');
  await walk(16, 11); await key('ArrowUp', 1, 300); await key('Enter', 1, 200); await zaubern('flammula'); await drain();
  await expect('q20_saeule_4', 'Q20: Säule 4 taut nicht auf');
  await expect('q20_runen', 'Q20: Vier Runen ergeben nicht den Vers');
  // Tor mit den Runen
  await walk(9, 2); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); await drain(); await wait(400); await drain();
  await expect('q20_tor', 'Q20: Tor öffnet sich nicht');
  await shot('q20f_tor');

  // Säulengang: Bodenplatten
  await reise('saeulengang'); await wait(600); await drain();
  await expect('q20_gang', 'Q20: Film im Säulengang läuft nicht');
  const platten = async () => { await walk(4, 10); await key('ArrowUp', 1, 300); await key('Enter', 1, 150); await drain(); };
  await platten();
  let m = await page.evaluate(() => window.__mini());
  if (!m || m.type !== 'platten') errors.push('Q20: Säulengang startet kein Plattenrätsel');
  else {
    await wait(500);
    await key('ArrowUp', 1, 350); // 19 trägt
    m = await page.evaluate(() => window.__mini());
    if (!m.platten || m.platten.y !== 4 || m.platten.fehl !== 0) errors.push('Q20: Erste Platte (19) trägt nicht');
    await key('ArrowUp', 1, 400); // 55 bricht
    await shot('q20g_platten_bruch');
    m = await page.evaluate(() => window.__mini());
    if (!m.platten || m.platten.fehl !== 1 || m.platten.y !== 5) errors.push('Q20: Platte 55 bricht nicht / kein Neustart');
    await wait(1300); await key('Escape', 1, 300); await drain();
    if (await page.evaluate(() => window.__mini())) errors.push('Q20: Plattenrätsel lässt sich nicht abbrechen');
    await expectNot('q20_platten', 'Q20: Abgebrochenes Plattenrätsel zählt als gelöst');
    await page.evaluate(() => window.__miniBot(true));
    await platten();
    let seen = new Set();
    for (let i = 0; i < 300 && (m = await page.evaluate(() => window.__mini())); i++) { seen.add(m.round); if (m.round === 2 && !seen.has('s')) { seen.add('s'); await wait(800); await shot('q20h_platten_rechnungen'); } await wait(250); }
    await page.evaluate(() => window.__miniBot(false));
    if (!seen.has(2)) errors.push('Q20: Plattenrätsel erreicht den dritten Abschnitt nicht');
    await drain();
  }
  await expect('q20_platten', 'Q20: Plattenrätsel nicht gelöst');

  // Thronsaal: Skarn
  await reise('thronsaal'); await wait(600); await drain(); await wait(400); await drain();
  await expect('q20_skarn_wach', 'Q20: Skarn erwacht nicht');
  await shot('q20i_thronsaal');
  await walk(11, 5); await key('ArrowUp', 1, 300); await key('Enter', 1, 250);
  await antwort(0, 'Skarn Frage 1 (falsch)');
  for (let i = 0; i < 30 && !(await tag()).frage; i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(120); }
  if (!/Frage 1/.test((await tag()).frage || '')) errors.push('Q20: Nach falscher Antwort kommt nicht dieselbe Frage');
  await antwort(1, 'Skarn Frage 1'); await antwort(1, 'Skarn Frage 2'); await antwort(2, 'Skarn Frage 3');
  await drain();
  await expect('q20_fragen', 'Q20: Skarns Fragen nicht beantwortet');
  // Kettenkampf: erst eine Niederlage, dann Sieg
  await walk(11, 5); await key('ArrowUp', 1, 300); await key('Enter', 1, 250);
  for (let i = 0; i < 150 && (await st()).mode !== 'kampf'; i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(150); }
  if ((await st()).mode !== 'kampf') errors.push('Q20: Kettenkampf startet nicht');
  else {
    const k1 = await kb();
    if (k1.drache !== 'skarn' || k1.gegner.length !== 3) errors.push('Q20: Kampf hat nicht Skarn mit drei Ketten');
    await wait(1300); await shot('q20j_ketten');
    await page.evaluate(() => window.__kampfEnde('kalt')); await wait(1500); await drain(); await wait(600); await drain();
    await expect('q20_niederlage', 'Q20: Nach der Niederlage kein Film');
    if ((await st()).map !== 'thronsaal') errors.push('Q20: Nach der Niederlage nicht im Thronsaal');
    await expectNot('q20_frei', 'Q20: Niederlage zählt als Sieg');
  }
  await walk(11, 5); await key('ArrowUp', 1, 300); await key('Enter', 1, 250);
  for (let i = 0; i < 150 && (await st()).mode !== 'kampf'; i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(150); }
  if ((await st()).mode !== 'kampf') errors.push('Q20: Kettenkampf (zweiter Versuch) startet nicht');
  else { await wait(1200); await kettenKampf(); for (let i = 0; i < 30 && (await st()).mode === 'kampf'; i++) await key('Enter', 1, 150); }
  for (let i = 0; i < 6; i++) { await drain(); if ((await st()).mode === 'stufe') await key('Enter', 1, 300); await wait(500); }
  await expect('q20_frei', 'Q20: Skarn nicht befreit');
  if (!schnueffelZahl) errors.push('Q20: Diego hat im Kettenkampf nie geschnüffelt');
  await expectNot('q20_heim', 'Q20: Heimflug schon vor dem Aufsteigen gesetzt');
  // Heimflug auf Skarn: aufsteigen, kurz von Hand lenken, abbrechen, dann alle drei Abschnitte
  // Skarn fragt vor dem Start, ob Charly selbst lenkt: wahl 0 = Ja (Flugspiel), 1 = Nein (Skarn fliegt allein), -1 = zurück
  let lenkFrage = false;
  const aufsteigen = async (wahl = 0) => {
    await walk(11, 5); await key('ArrowUp', 1, 300); await key('Enter', 1, 250);
    for (let i = 0; i < 60 && (await st()).mode !== 'mini'; i++) {
      if ((await st()).mode === 'frage') {
        lenkFrage = true;
        if (wahl < 0) { await key('Escape', 1, 300); return; }
        if (wahl === 1) await key('ArrowDown', 1, 200);
        await key('Enter', 1, 250); if (wahl === 1) return;
      } else if ((await st()).dialog) await key('Enter', 1, 150); else await wait(150);
    }
  };
  await aufsteigen();
  if ((await st()).mode !== 'mini' || (await page.evaluate(() => window.__mini())).type !== 'drachenflug') errors.push('Q20: Heimflug startet nicht');
  else {
    await wait(3300); await shot('q20k_flug_start');
    const d0 = (await page.evaluate(() => window.__mini())).drache;
    await page.keyboard.down('ArrowLeft'); await page.keyboard.down('ArrowUp'); await wait(700); await page.keyboard.up('ArrowLeft'); await page.keyboard.up('ArrowUp');
    const d1 = (await page.evaluate(() => window.__mini())).drache;
    if (!(d1.x < d0.x - 0.2 && d1.y > d0.y + 0.2 && d1.d > d0.d)) errors.push('Q20: Skarn lässt sich nicht lenken (' + JSON.stringify([d0, d1]) + ')');
    await wait(2500); await shot('q20k_flug_hand');
    await key('Escape', 1, 400); await drain();
    if ((await st()).mode === 'mini') errors.push('Q20: Heimflug lässt sich nicht abbrechen');
    await expectNot('q20_heim', 'Q20: Abbruch zählt als Heimflug');
    if (!lenkFrage) errors.push('Q20: Skarn fragt nicht, ob Charly selbst lenken will');
    // Frage mit „zurück“ verlassen: kein Flug, kein Heimflug
    await aufsteigen(-1); await drain();
    if ((await st()).mode === 'mini') errors.push('Q20: Zurück bei der Lenk-Frage startet trotzdem den Flug');
    await expectNot('q20_heim', 'Q20: Zurück bei der Lenk-Frage zählt als Heimflug');
    // Selbst lenken: den ganzen Flug über alle drei Abschnitte (ohne Szene danach, nur das Minispiel prüfen)
    await page.evaluate(() => window.__probeMini({ type: 'drachenflug', raetsel: 'q20_heimflug' }));
    for (let i = 0; i < 20 && (await st()).mode !== 'mini'; i++) { if ((await st()).mode === 'frage') await key('Enter', 1, 250); else await wait(150); }
    await page.evaluate(() => window.__miniBot(true));
    const seenD = new Set(); let lichtShot = false;
    for (let i = 0; i < 900 && (await st()).mode === 'mini'; i++) {
      const m = await page.evaluate(() => window.__mini()); seenD.add(m.abschnitt);
      if (m.drache && m.abschnitt === 1 && !lichtShot && m.drache.d > 12) { lichtShot = true; await shot('q20k_flug_wald'); }
      await wait(200);
    }
    await page.evaluate(() => window.__miniBot(false));
    if (!seenD.has(2)) errors.push('Q20: Heimflug erreicht den dritten Abschnitt nicht');
    if (!(await page.evaluate(() => window.__heimOk))) errors.push('Q20: Heimflug (selbst gelenkt) endet nicht als geschafft');
    await drain(); await expectNot('q20_heim', 'Q20: Probeflug hat den Heimflug gesetzt');
    // Nicht lenken: Skarn fliegt allein heim – zählt als geschafft
    await aufsteigen(1);
    if ((await st()).mode === 'mini') errors.push('Q20: „Nein“ bei der Lenk-Frage startet trotzdem das Flugspiel');
    await drain(); await wait(400); await drain();
  }
  await expect('q20_heim', 'Q20: Heimflug nicht geschafft');
  if ((await st()).map !== 'innenhof') errors.push('Q20: Skarn fliegt nicht heim in den Innenhof (' + (await st()).map + ')');
  if ((await st()).done.indexOf('Q20') < 0) errors.push('Q20 nicht abgeschlossen');
  await shot('q20k_heim');

  await reise('gemeinschaftsraum'); await drain();
  await tagEnde('haken_20');
  await expect('gesehen_haken_20', 'Haken 20 nicht als gesehen gemerkt');
  await shot('q20l_haken');

  await browser.close();
  if (errors.length) { console.error('Q20-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q20-Test ok: Morgenfilm, Mailo bis zur Singenden Halle, Nordgang, Ruinenhof mit Spur und Gabelung, vier Säulen (falscher Zauber, bewachte Säule mit Kampf), Tor, Bodenplatten (Bruch, Abbruch, drei Abschnitte), Skarns Fragen (mit Fehler), Kettenkampf (Niederlage, dann Sieg mit ' + schnueffelZahl + '× Schnüffeln), Heimflug, Nacht und Haken 20.');
})().catch(e => { console.error(e); process.exit(1); });
