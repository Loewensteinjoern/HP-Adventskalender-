// Rauchtest Woche 3, Teil 1: Q14 Die Prüfung der vier Häuser – komplett zu Fuß (echte Türen),
// vier Haus-Prüfungen (Uhr-Rätsel, Kugel-Labyrinth, Wächterkampf, Reihenfolge), vier Flammen, Haken 14.
// Aufruf: node tests/smoke_woche3.js [ordner-für-bilder]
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
  const go = (m, x, y, d) => page.evaluate(a => window.__go(...a), [m, x, y, d]);
  const npc = async ch => { if (!(await page.evaluate(c => window.__talkNpc(c), ch))) errors.push('Figur ' + ch + ' nicht da'); await drain(); };
  const secret = async id => { if (!(await page.evaluate(i => window.__secret(i), id))) errors.push('Geheimnis ' + id + ' nicht findbar'); await drain(); };
  const shot = async n => { if (SHOTS) await page.locator('#c').screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const expect = async (flag, what) => { const s = await st(); if (!s.flags[flag]) errors.push(what + ' (Flag ' + flag + ' fehlt)'); };
  const mini = () => page.evaluate(() => window.__mini());
  // Zu Fuß durch echte Wege und Türen (nicht nur Teleport)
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

  // --- Tag 14: Q14 Die Prüfung der vier Häuser ---
  await startClean(14);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 14) errors.push('Testsprung: Tag 14 erwartet');
  await drain();
  await expect('start_Q14', 'Q14: Türchen-Auftakt (q14_start) wird nicht gespielt');

  // Vor dem Startfilm: Geheimgänge sind Wand, die Bernfuchs-Truhe prüft noch nicht
  for (const [m, x, y, d] of [['portraetgalerie', 13, 2, 'ArrowUp'], ['eulenturm', 10, 3, 'ArrowUp'], ['uhrenturm', 7, 3, 'ArrowUp']]) {
    await go(m, x, y, 'up'); await wait(300); await key(d, 1, 900); await drain();
    if ((await st()).map !== m) errors.push('Q14: Geheimgang in ' + m + ' ist schon vor dem Startfilm offen');
  }
  await go('gemeinschaftsraum', 10, 10, 'up'); await key('Enter', 1, 200);
  if (await page.evaluate(() => window.__frage())) errors.push('Q14: Bernfuchs-Truhe prüft schon vor dem Startfilm');
  await drain();
  if ((await st()).flags.q14_angekuendigt) errors.push('Q14: angekündigt, ohne in der Halle gewesen zu sein');

  // Startfilm: startet von selbst beim Betreten der Großen Halle (zu Fuß)
  await reise('grosse_halle');
  for (let i = 0; i < 40 && !(await st()).flags.q14_angekuendigt; i++) { if (busy(await st())) await drain(); else await wait(150); }
  await drain();
  await expect('q14_angekuendigt', 'Q14: Startfilm in der Großen Halle läuft nicht');
  if ((await st()).flags.q14_fest) errors.push('Q14: Festtafel bleibt nach dem Film stehen');
  await npc('sternwald');
  await shot('q14a_halle');

  // Knarz' Spur (Vorwarnung für N10, nebenbei mitgenommen)
  await reise('schlosskern'); await npc('knarz');
  await expect('q14_knarz_schraubendreher', 'Q14: Knarz vermisst seinen Schraubendreher nicht');

  // Tannenhirsch: Mut – zuerst mit Mats reden, dann der Wächter-Kampf
  await reise('tannenhirsch');
  await npc('mats');
  await expect('q14_mut_start', 'Q14: Mats schickt nicht zum Wächter');
  await shot('q14b_tannenhirsch');
  const km = await wartenAufKampf('Q14: Mutprobe');
  if (km && (km.gegner.length !== 1 || km.gegner[0].id !== 'frostwicht_jung')) errors.push('Q14: Mutprobe hat nicht den erwarteten Gegner');
  await expect('q14_flamme_tannenhirsch', 'Q14: Flamme Tannenhirsch nicht entzündet');
  await npc('mats'); // q14_mats_danach
  await secret('geheim_tannenhirsch'); await secret('glut_tannenhirsch');

  // Eisvogel: Wissen – Lottes Uhr-Rätsel, erst ein absichtlicher Fehlversuch
  await reise('eisvogel');
  await npc('lotte');
  let m = await mini();
  if (!m || m.type !== 'uhr') errors.push('Q14: Lottes Uhr-Rätsel startet nicht');
  else {
    const ziele = [4, 10, 6, 9, 8, 12];
    for (let r = 0; r < 6; r++) {
      for (let i = 0; i < 30 && (!(m = await mini()) || m.round !== r || m.phase !== 'frage'); i++) await wait(150);
      if (!m || m.round !== r) { errors.push('Q14: Uhr-Rätsel Runde ' + (r + 1) + ' fehlt'); break; }
      if (r === 0) {
        // Absichtlich ein falscher Versuch zuerst
        const falsch = ziele[0] % 12 + 1;
        for (let i = 0; i < 12 && (await mini()).hour !== falsch; i++) await key('ArrowRight', 1, 70);
        await key('Enter', 1, 250); await wait(1800);
        if ((await st()).flags.q14_flamme_eisvogel) errors.push('Q14: Falsche Stunde löst das Uhr-Rätsel trotzdem');
      }
      for (let i = 0; i < 12 && (await mini()).hour !== ziele[r]; i++) await key('ArrowRight', 1, 70);
      await key('Enter', 1, 250); await wait(1700);
    }
  }
  await drain(); await drain();
  await expect('q14_flamme_eisvogel', 'Q14: Flamme Eisvogel nicht entzündet');
  await shot('q14c_eisvogel');
  await secret('geheim_eisvogel'); await secret('glut_eisvogel');

  // Sternbär: Geduld – Junas Kugel-Labyrinth, bei der ersten Falle ein absichtlicher Fehlversuch
  await reise('sternbaer');
  await npc('juna');
  let lab = ((await mini()) || {}).labyrinth;
  if (!lab) errors.push('Q14: Junas Kugelbahn startet nicht');
  else {
    const ARROW = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
    // Kürzester sicherer Weg über die Bahn (wie src/core/labyrinth.js), daraus die Richtung je Feld
    const wegDurch = rows => {
      const S = {}, Z = {}; rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'S') Object.assign(S, { x, y }); if (ch === 'Z') Object.assign(Z, { x, y }); }));
      const k = p => p.x + ',' + p.y, prev = new Map([[k(S), null]]), q = [S];
      while (q.length) { const p = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = { x: p.x + dx, y: p.y + dy }, ch = (rows[n.y] || '')[n.x]; if ((ch === '.' || ch === 'Z') && !prev.has(k(n))) { prev.set(k(n), p); q.push(n); } } }
      const weg = []; for (let p = Z; p; p = prev.get(k(p))) weg.unshift(p); return weg;
    };
    const richtung = (a, b) => b.x > a.x ? 'right' : b.x < a.x ? 'left' : b.y > a.y ? 'down' : 'up';
    const absturz = async (dir, erwartet, text) => {
      await key(ARROW[dir], 1, 60); let m = null;
      for (let i = 0; i < 80; i++) { m = (await mini()).labyrinth; if (m && m.phase === 'fail') break; await wait(60); }
      if (!m || m.phase !== 'fail' || m.result !== erwartet) errors.push('Q14: ' + text);
      await wait(300); await shot('q14d_fall_' + erwartet);
      for (let i = 0; i < 60; i++) { m = (await mini()).labyrinth; if (m && m.phase === 'spiel' && !m.dir) break; await wait(80); }
    };
    for (let level = 0; level < 4; level++) {
      lab = ((await mini()) || {}).labyrinth;
      if (!lab || lab.level !== level) { errors.push('Q14: Kugelbahn-Ebene ' + (level + 1) + ' fehlt'); break; }
      if (level === 0) await absturz('up', 'ab', 'Kugel fällt nicht vom Rand der Bahn');
      if (level === 1) await absturz('right', 'loch', 'Kugel fällt nicht ins Loch');
      const weg = wegDurch(lab.ebene), idx = new Map(weg.map((p, i) => [p.x + ',' + p.y, i]));
      await key(ARROW[richtung(weg[0], weg[1])], 1, 30);
      for (let t = 0; t < 1500; t++) {
        if (t === 60) await shot('q14d_bahn' + level);
        const m = ((await mini()) || {}).labyrinth;
        if (!m || m.level !== level || m.phase !== 'spiel') break;
        const i = m.next ? idx.get(m.next.x + ',' + m.next.y) : undefined;
        if (i !== undefined && i + 1 < weg.length && !m.queue.length) {
          const soll = richtung(weg[i], weg[i + 1]);
          if (soll !== m.dir) await key(ARROW[soll], 1, 10);
        }
        await wait(25);
      }
      let m = ((await mini()) || {}).labyrinth;
      if (m && m.phase === 'fail') { errors.push('Q14: Kugelbahn Ebene ' + (level + 1) + ': auf dem richtigen Weg heruntergefallen'); break; }
      for (let i = 0; i < 40; i++) { m = ((await mini()) || {}).labyrinth; if (!m || m.level > level) break; await wait(80); }
    }
  }
  await drain(); await drain();
  await expect('q14_flamme_sternbaer', 'Q14: Flamme Sternbär nicht entzündet');
  await shot('q14d_sternbaer');
  await secret('geheim_sternbaer'); await secret('glut_sternbaer');

  // Bernfuchs: Freundschaft – Finns Hinweis, dann die Erinnerungstruhe (Reihenfolge)
  await reise('gemeinschaftsraum');
  await npc('finn');
  await expect('q14_finn_hinweis', 'Q14: Finns Hinweis fehlt');
  await go('gemeinschaftsraum', 10, 10, 'up'); await key('Enter', 1, 200); await drain();
  if (!(await page.evaluate(() => window.__frage()))) errors.push('Q14: Erinnerungstruhe startet kein Ordnen-Rätsel');
  else {
    // Absichtlich eine falsche Reihenfolge zuerst (rückwärts, nie die richtige)
    for (let n = 0; n < 4; n++) {
      const rest = await page.evaluate(() => window.__ordnenRest());
      await key('ArrowDown', rest ? rest.length - 1 : 0); await key('Enter', 1, 250);
    }
    await drain();
    if ((await st()).flags.q14_flamme_bernfuchs) errors.push('Q14: Falsche Reihenfolge löst die Truhe trotzdem');
    await go('gemeinschaftsraum', 10, 10, 'up'); await key('Enter', 1, 200); await drain();
    for (const id of ['ein_freund', 'nicht_der', 'sondern_der', 'aufsteht']) {
      const rest = await page.evaluate(() => window.__ordnenRest());
      const idx = rest ? rest.indexOf(id) : -1;
      if (idx < 0) { errors.push('Q14: „' + id + '“ fehlt in der Auswahl'); break; }
      await key('ArrowDown', idx); await key('Enter', 1, 250);
    }
    await drain(); await drain();
  }
  await expect('q14_flamme_bernfuchs', 'Q14: Flamme Bernfuchs nicht entzündet');
  await shot('q14e_bernfuchs');

  // Abschlussfeier läuft von selbst, vor dem Haken
  for (let i = 0; i < 60 && !(await st()).flags.q14_feier; i++) { if (busy(await st())) await drain(); else await wait(150); }
  await drain();
  await expect('q14_feier', 'Q14: Abschlussfeier in der Großen Halle läuft nicht');
  if ((await st()).map !== 'grosse_halle') errors.push('Q14: Feier spielt nicht in der Großen Halle');
  await shot('q14e2_feier');
  if ((await st()).done.indexOf('Q14') < 0) errors.push('Q14 nicht abgeschlossen');
  await tagEnde('haken_14');
  await expect('gesehen_haken_14', 'Haken 14 nicht als gesehen gemerkt');
  await expect('q14_blau', 'Q14: Die blaue Flamme (Raureif) wird nicht gesetzt');
  await shot('q14f_haken');

  await browser.close();
  if (errors.length) { console.error('Q14-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q14-Test ok: Startfilm, Geheimgänge vorher zu, alle vier Häuser zu Fuß durch die Geheimgänge, Abschlussfeier, Uhr-Rätsel und Kugelbahn (Absturz am Rand und ins Loch, dann zu Ende gesteuert), Wächterkampf, Ordnen-Rätsel (mit Fehlversuch), vier Flammen, Haken 14, keine Konsolenfehler.');
})().catch(e => { console.error(e); process.exit(1); });
