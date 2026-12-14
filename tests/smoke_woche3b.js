// Rauchtest Woche 3, Teil 2: Q15 Die Frostnacht – komplett zu Fuß (echte Türen und Geheimgänge),
// Lotte statt Jörn, vier Kamine mit Custodia (Frostschatten-Kampf, Eisschloss, Wachkerzen-Folge), Lichtfalle gegen Klirr, Haken 15.
// Aufruf: node tests/smoke_woche3b.js [ordner-für-bilder]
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
  const zaubern = async z => {
    // Der Hinweis kommt beim Ansprechen; danach das Zaubermenü
    for (let i = 0; i < 20 && (await st()).mode !== 'zauber'; i++) { const s = await st(); if (s.dialog) await key('Enter', 1, 150); else await wait(100); }
    if ((await st()).mode !== 'zauber') { errors.push('Zaubermenü öffnet sich nicht (' + z + ')'); return; }
    await page.evaluate(n => window.__pickSpell(n), z); await key('Enter', 1, 250); await drain();
  };
  const kamin = async (x, y, z) => { await walk(x, y); await key('ArrowUp', 1, 400); await drain(); await key('Enter', 1, 200); if (z) await zaubern(z); };
  const lotteDabei = async t => { if (!(await st()).followers.some(f => f.char === 'lotte')) errors.push(t + ': Lotte ist nicht dabei'); };

  // --- Tag 15: Q15 Die Frostnacht ---
  await startClean(15);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 15) errors.push('Testsprung: Tag 15 erwartet');
  for (let i = 0; i < 40 && !(await st()).flags.q15_auftakt; i++) { if (busy(await st())) await drain(); else await wait(150); }
  await drain();
  await expect('start_Q15', 'Q15: Türchen-Auftakt (q15_start) wird nicht gespielt');
  await expect('q15_auftakt', 'Q15: Auftaktfilm (Feuer friert, Lotte kommt) läuft nicht');
  await expect('q15_dunkel', 'Q15: Frostnacht beginnt nicht');
  if ((await st()).followers.some(f => f.char === 'joern')) errors.push('Q15: Jörn ist heute fälschlich dabei');
  await lotteDabei('Q15 Auftakt');
  await shot('q15a_auftakt');

  // Startfilm in der Großen Halle (zu Fuß hin)
  await reise('grosse_halle');
  for (let i = 0; i < 60 && !(await st()).flags.q15_auftrag; i++) { if (busy(await st())) await drain(); else await wait(150); }
  await drain();
  await expect('q15_auftrag', 'Q15: Sternwalds Auftrag in der Halle läuft nicht');
  await shot('q15b_halle');

  // Bernfuchs: Klirr huscht weg, dann erst ein falscher Zauber, dann Custodia
  await reise('gemeinschaftsraum'); await drain();
  await expect('q15_bernfuchs_da', 'Q15: Bernfuchs-Film (Klirr im Kamin) läuft nicht');
  await kamin(14, 4, 'luxa');
  if ((await st()).flags.q15_kamin_bernfuchs) errors.push('Q15: falscher Zauber legt trotzdem eine Kuppel');
  await key('Enter', 1, 200); await zaubern('custodia');
  await expect('q15_kamin_bernfuchs', 'Q15: Kuppel Bernfuchs');
  await shot('q15c_kuppel_bernfuchs');

  // Tannenhirsch: zwei Frostschatten bewachen den Kamin (Kampf mit Lotte, Schwäche Luxa)
  await reise('tannenhirsch'); await drain();
  await expect('q15_tannenhirsch_da', 'Q15: Tannenhirsch-Film läuft nicht');
  await shot('q15d_schatten');
  const ks = await wartenAufKampf('Q15: Frostschatten');
  if (ks && (ks.gegner.length !== 2 || ks.gegner.some(g => g.id !== 'frostschatten'))) errors.push('Q15: Frostschatten-Kampf hat nicht die erwarteten Gegner');
  await expect('q15_schatten_sieg', 'Q15: Frostschatten nicht besiegt');
  await lotteDabei('Q15 nach dem Kampf');
  await kamin(3, 4, 'custodia');
  await expect('q15_kamin_tannenhirsch', 'Q15: Kuppel Tannenhirsch');

  // Eisvogel: Eisschloss mit sechs Aufgaben (erst ein falscher Code), dann Custodia
  await reise('eisvogel'); await drain();
  await expect('q15_eisvogel_da', 'Q15: Eisvogel-Film läuft nicht');
  await kamin(13, 4, null); await drain();
  let zs = ((await mini()) || {}).zahlenschloss;
  if (!zs) errors.push('Q15: Eisschloss startet nicht');
  else {
    if (zs.von !== 6) errors.push('Q15: Eisschloss hat nicht sechs Schlösser');
    await key('Enter', 1, 250); await drain();
    if ((await st()).flags.q15_eis_offen) errors.push('Q15: Falscher Code öffnet das Eis trotzdem');
    await wait(1800);
    for (let round = 0; round < 6; round++) {
      zs = ((await mini()) || {}).zahlenschloss;
      if (!zs || zs.round !== round) { errors.push('Q15: Eisschloss ' + (round + 1) + ' fehlt'); break; }
      if (round === 2) await shot('q15e_eisschloss');
      const zehner = Math.floor(zs.code / 10), einer = zs.code % 10;
      for (let i = 0; i < 10 && zs.digits[0] !== zehner; i++) { await key('ArrowUp', 1, 70); zs = (await mini()).zahlenschloss; }
      await key('ArrowRight', 1, 100);
      for (let i = 0; i < 10 && zs.digits[1] !== einer; i++) { await key('ArrowUp', 1, 70); zs = (await mini()).zahlenschloss; }
      await key('Enter', 1, 250); await wait(1800); await drain();
    }
  }
  await drain(); await drain();
  await expect('q15_eis_offen', 'Q15: Eis am Eisvogel-Kamin bricht nicht');
  await key('Enter', 1, 200); await zaubern('custodia');
  await expect('q15_kamin_eisvogel', 'Q15: Kuppel Eisvogel');

  // Sternbär: Klirr pustet die Wachkerzen aus – Folge in vier Durchgängen (4, 5, 6, 8), erst ein Fehler
  await reise('sternbaer'); await drain();
  await expect('q15_sternbaer_da', 'Q15: Sternbär-Film läuft nicht');
  const kx = { 1: 4, 2: 7, 3: 10, 4: 13 }, folgen = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'puzzles.json'), 'utf8')).q15_kerzen.runden;
  const tippe = async n => { await go('sternbaer', kx[n], 7, 'up'); await key('Enter', 1, 160); };
  await walk(kx[1], 7); await key('ArrowUp', 1, 300); await drain(); await key('Enter', 1, 200); await zaubern('luxa');
  await expect('q15_kerzen_bereit', 'Q15: Luxa weckt die Wachkerzen nicht');
  await wait(4000); await shot('q15f_kerzen_demo');
  await tippe(folgen[0][0] === 1 ? 2 : 1); await drain();
  if ((await st()).flags.q15_kerzen_runde) errors.push('Q15: falsche Wachkerze zählt');
  await wait(4000);
  for (let r = 0; r < 4; r++) {
    for (const n of folgen[r]) await tippe(n);
    await drain();
    if (r < 3 && (await st()).flags.q15_kerzen_runde !== r + 1) errors.push('Q15: Kerzen-Durchgang ' + (r + 1) + ' nicht geschafft');
    await wait(folgen[Math.min(r + 1, 3)].length * 750 + 800);
  }
  await drain();
  await expect('q15_kerzen', 'Q15: Wachkerzen nicht alle entzündet');
  await kamin(14, 4, 'custodia');
  await expect('q15_kamin_sternbaer', 'Q15: Kuppel Sternbär');
  for (let i = 0; i < 40 && !(await st()).flags.q15_klirr_flieht; i++) { if (busy(await st())) await drain(); else await wait(150); }
  await drain();
  await expect('q15_klirr_flieht', 'Q15: Klirrs Flucht in die Halle wird nicht gezeigt');

  // Große Halle: Lichtfalle in drei Phasen, erst ein unnützer Zug
  await reise('grosse_halle');
  for (let i = 0; i < 40 && !(await st()).flags.q15_boss_da; i++) { if (busy(await st())) await drain(); else await wait(150); }
  await drain();
  await expect('q15_boss_da', 'Q15: Klirr wartet nicht in der Halle');
  await shot('q15g_boss');
  await npc('klirr'); await drain();
  const LP = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'puzzles.json'), 'utf8')).q15_lichtfalle;
  const lf = async () => ((await mini()) || {}).lichtfalle;
  if (!(await lf())) errors.push('Q15: Lichtfalle startet nicht');
  else {
    for (let p = 0; p < LP.phasen.length; p++) {
      let m = null;
      for (let i = 0; i < 80; i++) { m = await lf(); if (m && m.phase === p && m.step === 'spiel') break; await wait(100); }
      if (!m || m.phase !== p || m.step !== 'spiel') { errors.push('Q15: Lichtfalle Phase ' + (p + 1) + ' fehlt'); break; }
      if (m.an.filter(x => !x).length !== LP.phasen[p].aus.length) errors.push('Q15: Klirr pustet in Phase ' + (p + 1) + ' nicht die richtigen Kerzen aus');
      const hin = async ziel => {
        for (let i = 0; i < 12; i++) {
          const mm = await lf(); if (mm.sel === ziel) return;
          if (mm.form !== 'gitter') await key('ArrowRight', 1, 70);
          else { const dx = ziel % mm.w - mm.sel % mm.w, dy = Math.floor(ziel / mm.w) - Math.floor(mm.sel / mm.w); await key(dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp', 1, 70); }
        }
      };
      if (p === 0) { await hin(2); await key('Enter', 1, 300); await shot('q15h_lichtfalle'); }
      for (let z = 0; z < 20; z++) {
        m = await lf(); if (!m || m.phase !== p || m.step !== 'spiel') break;
        if (!m.loesung || !m.loesung.length) break;
        await hin(m.loesung[0]); await key('Enter', 1, 250);
      }
      if (p === LP.phasen.length - 1) await shot('q15i_treffer');
      await wait(2800);
    }
  }
  for (let i = 0; i < 40 && !(await st()).flags.q15_klirr; i++) { if (busy(await st())) await drain(); else await wait(150); }
  await drain(); await drain();
  await expect('q15_klirr', 'Q15: Klirr nicht gefangen');
  if ((await st()).flags.q15_dunkel) errors.push('Q15: Frostnacht endet nach dem Sieg nicht');
  await expect('schmuck_15', 'Q15: Baumschmuck 15 fehlt');
  await shot('q15j_sieg');
  if ((await st()).done.indexOf('Q15') < 0) errors.push('Q15 nicht abgeschlossen');
  await tagEnde('haken_15');
  await expect('gesehen_haken_15', 'Haken 15 nicht als gesehen gemerkt');
  await expect('joern_eis', 'Haken 15: Jörn erstarrt nicht zu Eis');
  if ((await st()).flags.h15_nacht || (await st()).flags.h15_joern) errors.push('Haken 15: Hilfsflags bleiben stehen');
  await go('arkadengang', 10, 5, 'up'); await wait(600); await shot('q15k_arkadengang');

  await browser.close();
  if (errors.length) { console.error('Q15-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q15-Test ok: Frostnacht-Auftakt mit Lotte statt Jörn, Startfilm in der Halle, vier Kamine zu Fuß (falscher Zauber, Frostschatten-Kampf, Eisschloss mit Fehlversuch, Wachkerzen in 4 Durchgängen mit Fehler), Klirrs Flucht, Lichtfalle in drei Phasen, Haken 15, keine Konsolenfehler.');
})().catch(e => { console.error(e); process.exit(1); });
