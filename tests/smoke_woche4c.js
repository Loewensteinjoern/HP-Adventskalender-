// Rauchtest Woche 4, Teil 3: Q22 Der letzte Geheimgang – komplett zu Fuß (echte Türen):
// Morgenfilm, Sternwald in der Großen Halle, Platte vor dem Vers noch zu, Diegos Spur mit Pfotenlauf zu den vier
// Statuen, Vers, Platte öffnet sich, Phönixstiege hinab, sieben Sperren im Gang der Gründer (eine erst mit falschem
// Zauber), Kampf um die Tafel der Hüterinnen, Sternwald lehrt Phoenix Hiemis (vier Durchgänge, ein Fehler),
// Siegel der Gründer (sechs Ringe, ein falscher Code), Tor zum Heiligtum, Heimweg, Nacht und Haken 22.
// Aufruf: node tests/smoke_woche4c.js [ordner-für-bilder]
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

  // --- Tag 22: Q22 Der letzte Geheimgang ---
  await startClean(22);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 22) errors.push('Testsprung: Tag 22 erwartet');
  await drain();
  await expect('q22_auftakt', 'Q22: Morgenfilm läuft nicht');
  if (!(await hatFolger('joern')) || !(await hatFolger('diego'))) errors.push('Q22: Jörn und Diego sind nicht dabei');
  await shot('q22a_morgen');

  // Zu Fuß in die Große Halle, Sternwald erklärt
  await reise('grosse_halle'); await drain();
  if ((await page.evaluate(() => window.__npcs())).indexOf('sternwald') < 0) errors.push('Q22: Sternwald steht nicht in der Großen Halle');
  await walk(13, 5); await key('ArrowLeft', 1, 300); await key('Enter', 1, 250); await drain();
  await expect('q22_halle', 'Q22: Sternwald erklärt nichts');
  // Platte ohne Vers: bleibt zu, Tür dahinter unerreichbar
  await walk(10, 11); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); await drain();
  await expectNot('q22_offen', 'Q22: Platte öffnet sich ohne Runensteine');
  if ((await st()).map !== 'grosse_halle') errors.push('Q22: Treppe vor dem Öffnen betretbar');
  await shot('q22b_halle');
  // Diego schnüffelt (B) – die Spur auf dem Läufer
  await key('x', 1, 1400); await drain();
  await walk(12, 8); await drain(); await wait(400); await drain(); await wait(400); await drain();
  await expect('q22_gabel', 'Q22: Diegos Spur auf dem Läufer nicht gefunden');
  await shot('q22c_pfoten');
  // Vier Statuen (Fund durch Danebenstehen)
  for (const [id, x, y] of [['fuchs', 1, 5], ['vogel', 21, 6], ['hirsch', 21, 10], ['baer', 1, 9]]) {
    await walk(x, y); await drain(); await wait(300); await drain();
    if (!(await st()).flags['q22_st_' + id]) errors.push('Q22: Statue ' + id + ' gibt nichts her');
  }
  await wait(500); await drain();
  await expect('q22_vers', 'Q22: Vers wird nicht zusammengesetzt');
  // Platte unter der ewigen Kerze öffnet sich
  await walk(10, 11); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); await drain(); await wait(400); await drain();
  await expect('q22_offen', 'Q22: Platte öffnet sich nicht');
  await shot('q22d_platte');
  await walk(10, 10); await wait(900); await drain();
  if ((await st()).map !== 'phoenixstiege') errors.push('Q22: Treppe führt nicht in die Phönixstiege (' + (await st()).map + ')');
  await shot('q22e_stiege');
  await walk(4, 11); await wait(900); await drain(); await wait(400); await drain();
  if ((await st()).map !== 'gruendergang') errors.push('Q22: Stiege führt nicht in den Gang der Gründer (' + (await st()).map + ')');
  await expect('q22_gang_gesehen', 'Q22: Ankunft im dunklen Gang fehlt');
  await shot('q22f_gang');

  // Sieben Sperren (die erste zuerst mit falschem Zauber)
  const sperre = async (z, y, falsch) => {
    await walk(7, y + 1); await key('ArrowUp', 1, 300);
    if (falsch) { await key('Enter', 1, 250); await zaubern(falsch); if ((await st()).flags['q22_z_' + z]) errors.push('Q22: falscher Zauber öffnet ' + z); }
    await key('Enter', 1, 250); await zaubern(z); await wait(300); await drain();
    if (!(await st()).flags['q22_z_' + z]) errors.push('Q22: Sperre ' + z + ' bleibt zu');
  };
  await walk(7, 30); if ((await st()).pos.y < 32) errors.push('Q22: Finsternis lässt Charly durch');
  await sperre('luxa', 31, 'flammula');
  await shot('q22g_fackeln');
  await sperre('flammula', 27);
  await sperre('clavis', 24);
  await sperre('restauro', 21);
  await walk(7, 20);
  await sperre('levitas', 19);
  await sperre('advoco', 16);
  await sperre('custodia', 13);
  await shot('q22h_sperren');

  // Kammer der Hüterinnen: Tafel bewacht, Kampf
  await walk(7, 12); await drain();
  for (let versuch = 0; versuch < 3 && !(await st()).flags.q22_schatten_sieg; versuch++) {
    for (const [x, y] of [[6, 10], [5, 8], [9, 8], [8, 10], [4, 10], [10, 10]]) {
      if ((await st()).mode === 'kampf') break;
      await walk(x, y);
      for (let i = 0; i < 20 && (await st()).mode !== 'kampf'; i++) { if ((await st()).dialog) await drain(); else await wait(150); }
    }
    await wartenAufKampf('Q22 Schatten an der Tafel');
    await drain();
  }
  await expect('q22_schatten_sieg', 'Q22: Kampf um die Tafel nicht gewonnen');
  await walk(7, 8); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); await drain(); await wait(400); await drain();
  await expect('q22_tafel', 'Q22: Tafel der Hüterinnen nicht genommen');
  if ((await page.evaluate(() => window.__npcs())).indexOf('sternwald') < 0) errors.push('Q22: Sternwald kommt nicht in die Kammer');
  await shot('q22i_kammer');

  // Siegel vor dem Zauber: kein Schloss
  await walk(7, 6); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); await wait(300);
  if ((await st()).mode === 'mini') errors.push('Q22: Siegel startet vor Phoenix Hiemis');
  await drain();

  // Phoenix Hiemis: Sternwald spielt vor, Charly spielt auf den Glutschalen nach (ein Fehler im 2. Durchgang)
  const an = async v => { await walk(1 + 2 * v, 10); await key('ArrowUp', 1, 220); await key('Enter', 1, 220); };
  let fehlerGemacht = false;
  for (let runde = 0; runde < 4; runde++) {
    await walk(8, 9); await key('ArrowUp', 1, 250); await key('Enter', 1, 200);
    let d = null;
    for (let i = 0; i < 40 && !(d = await page.evaluate(() => window.__demo())); i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(100); }
    if (!d || d.id !== 'q22_phoenix') { errors.push('Q22: Sternwald spielt nichts vor'); break; }
    await drain();
    const r0 = (await st()).flags.q22_phoenix_runde || 0;
    await wait(d.folge.length * 750 + 500);
    if (!fehlerGemacht && runde === 1) {
      fehlerGemacht = true;
      await an(d.folge[0] === 1 ? 2 : 1); await drain();
      if (((await st()).flags.q22_phoenix_runde || 0) !== r0) errors.push('Q22: falsche Schale zählt trotzdem');
      await wait(d.folge.length * 750 + 900); await drain();
    }
    for (const v of d.folge) await an(v);
    await wait(500); await drain();
    if (runde < 3 && ((await st()).flags.q22_phoenix_runde || 0) !== r0 + 1) { errors.push('Q22: Durchgang ' + (r0 + 1) + ' nicht geschafft'); break; }
  }
  await wait(800); await drain(); await wait(600); await drain();
  await expect('q22_phoenix', 'Q22: Phoenix Hiemis nicht gelernt');
  await expect('zauber_phoenix', 'Q22: Zauber Phoenix Hiemis fehlt');
  await shot('q22j_phoenix');

  // Siegel der Gründer: sechs Ringe (erst ein falscher Code)
  await walk(7, 6); await key('ArrowUp', 1, 300); await key('Enter', 1, 250);
  for (let i = 0; i < 30 && (await st()).mode !== 'mini'; i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(150); }
  await shot('q22k_siegel');
  await schloss(6, 'Q22 Siegel');
  await wait(400); await drain();
  await expect('q22_siegel', 'Q22: Siegel nicht geöffnet');

  // Tor zum Heiligtum
  await walk(7, 2); await key('ArrowUp', 1, 300); await shot('q22l_tor'); await key('Enter', 1, 250); await drain(); await wait(800); await drain();
  await expect('q22_heim', 'Q22: Am Tor geht es nicht heim');
  if ((await st()).map !== 'gemeinschaftsraum') errors.push('Q22: nicht im Gemeinschaftsraum angekommen (' + (await st()).map + ')');
  if ((await st()).done.indexOf('Q22') < 0) errors.push('Q22 nicht abgeschlossen');

  await tagEnde('haken_22');
  await expect('gesehen_haken_22', 'Haken 22 nicht als gesehen gemerkt');
  await shot('q22m_haken');

  await browser.close();
  if (errors.length) { console.error('Q22-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q22-Test ok: Morgenfilm, Sternwald in der Halle, Platte erst mit dem Vers, Diegos Pfotenlauf zu vier Statuen, Phönixstiege, sieben Sperren mit sieben Zaubern (falscher Zauber wirkt nicht), Kampf um die Tafel, Phoenix Hiemis (vier Durchgänge mit Fehler), Siegel mit sechs Ringen (mit falschem Code), Tor, Heimweg, Nacht und Haken 22.');
})().catch(e => { console.error(e); process.exit(1); });
