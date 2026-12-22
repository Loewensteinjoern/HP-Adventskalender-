// Rauchtest Woche 4, Teil 4: Q23 Das Herz des Winters – komplett zu Fuß (echte Türen):
// Morgenfilm, Laterne mit den vier Hausflammen, Tor vor der Laterne zu, Gang der Gründer, Vorhof, vier Schalen
// (eine erst mit falschem Zauber), Flammen verteilen (erst falsch), Herz des Winters (Abbruch, Fehler, sieben Aufgaben),
// Raureif in vier Phasen (Niederlage + Neuversuch, Schatten, Eiswind mit verlorenem Abschnitt, Lied mit falschem Wort,
// Gespräch mit falscher Antwort), goldener Schnee, Heimweg, Nacht und Haken 23.
// Aufruf: node tests/smoke_woche4d.js [ordner-für-bilder]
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

  // --- Tag 23: Q23 Das Herz des Winters ---
  const mini = () => page.evaluate(() => window.__mini());
  const wartMini = async typ => { for (let i = 0; i < 60; i++) { const m = await mini(); if (m && m.type === typ && (await st()).mode === 'mini') return true; if ((await st()).dialog) await key('Enter', 1, 90); else await wait(120); } errors.push('Q23: Minispiel ' + typ + ' startet nicht'); return false; };
  const wartFrage = async () => { for (let i = 0; i < 60; i++) { const f = await page.evaluate(() => window.__frage()); if (f && (await st()).mode === 'frage') return f; if ((await st()).dialog) await key('Enter', 1, 90); else await wait(120); } return null; };
  const waehle = async text => { const f = await wartFrage(); if (!f) { errors.push('Q23: keine Auswahl für ' + text); return; } const n = f.opts.indexOf(text); if (n < 0) { errors.push('Q23: Antwort fehlt: ' + text); return; } await key('ArrowDown', n, 90); await key('Enter', 1, 200); };
  const raureif = async () => { await walk(8, 4); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); };
  await startClean(23);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 23) errors.push('Testsprung: Tag 23 erwartet');
  await drain();
  await expect('q23_auftakt', 'Q23: Morgenfilm läuft nicht');
  if (!(await hatFolger('joern')) || !(await hatFolger('diego'))) errors.push('Q23: Jörn und Diego sind nicht dabei');

  await reise('grosse_halle'); await drain();
  if ((await page.evaluate(() => window.__npcs())).indexOf('sternwald') < 0) errors.push('Q23: Sternwald steht nicht in der Großen Halle');
  await walk(13, 5); await shot('q23a_halle'); await key('ArrowLeft', 1, 300); await key('Enter', 1, 250); await drain(); await wait(500); await drain();
  await expect('q23_laterne', 'Q23: Flammen kommen nicht in die Laterne');
  await shot('q23b_laterne');
  await walk(10, 11); await key('ArrowUp', 1, 1200); await drain();
  if ((await st()).map !== 'phoenixstiege') errors.push('Q23: Treppe führt nicht in die Phönixstiege (' + (await st()).map + ')');
  await walk(4, 11); await wait(900); await drain();
  if ((await st()).map !== 'gruendergang') errors.push('Q23: nicht im Gang der Gründer (' + (await st()).map + ')');
  await walk(7, 2); await key('ArrowUp', 1, 300);
  if ((await st()).map !== 'gruendergang') errors.push('Q23: Tor ist schon vor dem Handauflegen offen');
  await key('Enter', 1, 250); await drain(); await wait(400); await drain();
  await expect('q23_tor', 'Q23: Tor öffnet sich nicht'); await shot('q23c_tor');
  await key('ArrowUp', 1, 1400); await drain(); await wait(600); await drain();
  if ((await st()).map !== 'heiligtumsvorhof') errors.push('Q23: Tor führt nicht in den Vorhof (' + (await st()).map + ')');
  await expect('q23_vorhof', 'Q23: Ankunftsfilm fehlt'); await shot('q23d_vorhof');

  // Raureif wartet, Herz hört noch nicht zu
  await walk(8, 9); await key('ArrowUp', 1, 250); await key('Enter', 1, 250); await wait(200); if ((await st()).mode === 'mini') errors.push('Q23: Herz startet vor den Flammen'); await drain();
  const SCH = [[1, 4, 6, 'ArrowLeft'], [2, 12, 6, 'ArrowRight'], [3, 4, 11, 'ArrowLeft'], [4, 12, 11, 'ArrowRight']];
  for (const [n, x, y, d] of SCH) {
    await walk(x, y); await key(d, 1, 300);
    if (n === 1) { await key('Enter', 1, 250); await zaubern('luxa'); await expectNot('q23_schale_1', 'Q23: falscher Zauber taut die Schale auf'); }
    await key('Enter', 1, 250); await zaubern('flammula'); await wait(300); await drain();
    await expect('q23_schale_' + n, 'Q23: Schale ' + n + ' taut nicht auf');
  }
  await wait(500); await drain(); await expect('q23_schalen_alle', 'Q23: Szene nach vier Inschriften fehlt'); await shot('q23e_schalen');
  const FL = { b: 'die Flamme des Bernfuchses', e: 'die Flamme des Eisvogels', t: 'die Flamme des Tannenhirsches', s: 'die Flamme des Sternbären' };
  await walk(12, 11); await key('ArrowRight', 1, 300); await key('Enter', 1, 250);
  for (const k of 'ebts') await waehle(FL[k]);
  await drain(); await expectNot('q23_flammen', 'Q23: falsche Verteilung zählt');
  await key('Enter', 1, 250); for (const k of 'bets') await waehle(FL[k]);
  await wait(300); await drain(); await expect('q23_flammen', 'Q23: Flammen brennen nicht'); await shot('q23f_flammen');

  // Herz des Winters: abbrechen, Fehler mit Tipp, dann alle Aufgaben von Hand
  const herzAuf = async () => { await walk(8, 9); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); return wartMini('herz'); };
  await herzAuf(); await key('Escape', 1, 300); if ((await st()).mode === 'mini') errors.push('Q23 Herz: lässt sich nicht verlassen'); await drain();
  await herzAuf(); await key('Enter', 1, 300); if ((await mini()).herz.fehl !== 1) errors.push('Q23 Herz: falsche Summe wird nicht gemerkt'); await shot('q23g_herz_fehler');
  for (let r = 0; r < 7; r++) {
    let m = (await mini() || {}).herz; if (!m || m.round !== r) { errors.push('Q23 Herz: Aufgabe ' + (r + 1) + ' fehlt'); break; }
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 4 && (m = (await mini()).herz).sel !== i; k++) await key('ArrowRight', 1, 70);
      await key(m.loesung[i] > 0 ? 'ArrowUp' : 'ArrowDown', Math.abs(m.loesung[i]), 70);
    }
    if (r === 5) await shot('q23h_herz');
    await key('Enter', 1, 500); if (r === 5) await shot('q23i_herz_ok');
    await wait(1900);
  }
  await wait(500); await drain(); await wait(500); await drain();
  await expect('q23_herz', 'Q23: Herz nicht im Gleichgewicht'); await expect('q23_mailo', 'Q23: Mailo kommt nicht');
  await shot('q23j_mailo');

  // Phase 1: erst Niederlage (kein Game Over), dann kämpfen
  await raureif(); for (let i = 0; i < 60 && (await st()).mode !== 'kampf'; i++) { if ((await st()).dialog) await key('Enter', 1, 90); else await wait(120); }
  await wait(1500); await shot('q23k_kampf'); await page.evaluate(() => window.__kampfEnde('kalt')); await wait(1500); await drain(); await wait(600); await drain();
  if ((await st()).map !== 'heiligtumsvorhof') errors.push('Q23: Niederlage führt aus dem Vorhof hinaus (' + (await st()).map + ')');
  await expectNot('q23_p1', 'Q23: Niederlage zählt als Sieg');
  for (let v = 0; v < 4 && !(await st()).flags.q23_p1; v++) { await raureif(); await wartenAufKampf('Q23 Phase 1'); await wait(800); await drain(); }
  await expect('q23_p1', 'Q23: Schatten nicht besiegt');

  // Phase 2: erst nichts tun (Abschnitt beginnt neu), dann den ersten Abschnitt von Hand, den Rest der Mitspieler
  await raureif(); await wartMini('sturm'); await wait(1500); await shot('q23l_sturm_start'); await key('Enter', 1, 200);
  for (let i = 0; i < 200 && (await mini()).sturm.fehl === 0; i++) await wait(150);
  if ((await mini()).sturm.fehl !== 1) errors.push('Q23 Eiswind: Nichtstun verliert nicht');
  let bild = false;
  for (let v = 0; v < 4 && (await mini()).sturm.abschnitt === 0; v++) {
    await wait(1500); await key('Enter', 1, 50); const f0 = (await mini()).sturm.fehl; let taste = null, a = false;
    for (let i = 0; i < 900; i++) {
      const s = (await mini()).sturm; if (s.abschnitt !== 0 || s.fehl !== f0) break;
      const w = s.phase === 'spiel' ? s.soll : { dir: null, halt: false }, k = w.dir ? { left: 'ArrowLeft', up: 'ArrowUp', right: 'ArrowRight' }[w.dir] : null;
      if (k !== taste) { if (taste) await page.keyboard.up(taste); if (k) await page.keyboard.down(k); taste = k; }
      if (w.halt !== a) { if (w.halt) await page.keyboard.down('Enter'); else await page.keyboard.up('Enter'); a = w.halt; }
      if (a && !bild) { bild = true; await wait(150); await shot('q23m_sturm'); }
      await wait(25);
    }
    if (taste) await page.keyboard.up(taste); if (a) await page.keyboard.up('Enter');
  }
  if ((await mini()).sturm.abschnitt < 1) errors.push('Q23 Eiswind: erster Abschnitt von Hand nicht geschafft');
  await page.evaluate(() => window.__miniBot(true));
  for (let i = 0; i < 900 && (await st()).mode === 'mini'; i++) await wait(150);
  await page.evaluate(() => window.__miniBot(false)); await wait(300); await drain(); await wait(500); await drain();
  await expect('q23_p2', 'Q23: Eiswind nicht überstanden'); await expect('q23_lied_eis', 'Q23: Lied friert nicht ein'); await expect('q23_spieluhr', 'Q23: Spieluhr fehlt');

  // Phase 3: Liedseite ist eingefroren, Spieluhr taut sie auf (ein falsches Wort)
  await key('Escape', 1, 300); await key('ArrowDown', 2, 120); await key('Enter', 1, 400); if ((await st()).mode !== 'lied') errors.push('Q23: Liedseite öffnet nicht'); await shot('q23n_lied_eis'); await key('Escape', 2, 300);
  if ((await st()).mode !== 'play') await key('Escape', 1, 300);
  await walk(10, 6); await key('ArrowUp', 1, 300); await shot('q23o_spieluhr'); await key('Enter', 1, 250); await wartMini('liedtau');
  for (let i = 0; i < 12; i++) {
    for (let k = 0; k < 40 && ((await mini() || { liedtau: {} }).liedtau.i !== i || (await mini()).liedtau.phase !== 'wahl'); k++) await wait(120);
    let m = (await mini()).liedtau;
    if (i === 4) { await key('ArrowDown', m.opts.indexOf(m.wort) === 0 ? 1 : 0, 80); await key('Enter', 1, 250); m = (await mini()).liedtau; if (m.i !== 4 || m.fehl !== 1) errors.push('Q23 Lied: falsches Wort wird nicht abgewiesen'); await shot('q23p_liedtau'); }
    for (let k = 0; k < 5 && (m = (await mini()).liedtau).opts[m.sel] !== m.wort; k++) await key('ArrowDown', 1, 80);
    await key('Enter', 1, 300); if (i === 11) { await wait(400); await shot('q23q_lied_fertig'); }
  }
  await wait(3200); await drain(); await expect('q23_lied', 'Q23: Lied nicht aufgetaut');

  // Phase 4: Gespräch, erste Antwort falsch
  await raureif();
  await waehle('Ein König aus dem Norden');
  for (const a of ['Ein Wintergeist, der Eisblumen malte', 'Damit du nie mehr schmilzt und niemand dich vergisst', 'Ein Schneemann mit einer Krone aus Eiszapfen']) await waehle(a);
  await wartFrage(); await shot('q23r_frage'); await waehle('Wir vergessen dich nicht.');
  let gold = false;
  for (let i = 0; i < 400 && !(await st()).flags.q23_heim; i++) { const s = await st(); if (s.flags.goldschnee && !gold && !s.dialog) { gold = true; await wait(900); await shot('q23s_gold'); } if (s.dialog) await key('Enter', 1, 90); else await wait(100); }
  await drain(); await wait(900); await drain();
  await expect('goldschnee', 'Q23: kein goldener Schnee'); await expect('q23_heim', 'Q23: Es geht nicht heim');
  if ((await st()).map !== 'gemeinschaftsraum') errors.push('Q23: nicht im Gemeinschaftsraum angekommen (' + (await st()).map + ')');
  if ((await st()).done.indexOf('Q23') < 0) errors.push('Q23 nicht abgeschlossen');
  await go('heiligtumsvorhof', 8, 6, 'up'); await wait(700); await shot('q23t_danach');
  if ((await page.evaluate(() => window.__npcs())).indexOf('raureif_frei') < 0) errors.push('Q23: Raureif ohne Krone fehlt im Vorhof');
  for (const g of ['glut_heiligtumsvorhof', 'geheim_heiligtumsvorhof']) await secret(g);

  await tagEnde('haken_23');
  await expect('gesehen_haken_23', 'Haken 23 nicht als gesehen gemerkt'); await expect('funke23_da', 'Haken 23: Funke wächst nicht');

  // Testsprung auf Tag 24: Q23 gilt als gespielt
  await startClean(24); await drain();
  if ((await st()).done.indexOf('Q23') < 0 || !(await st()).flags.goldschnee) errors.push('Testsprung Tag 24: Q23 nicht als gespielt übernommen');

  await browser.close();
  if (errors.length) { console.error('Q23-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q23-Test ok: Morgenfilm, Laterne, Tor, Vorhof, vier Schalen, Flammen, Herz (sieben Aufgaben), Raureif in vier Phasen, goldener Schnee, Heimweg, Nacht und Haken 23.');
})().catch(e => { console.error(e); process.exit(1); });
