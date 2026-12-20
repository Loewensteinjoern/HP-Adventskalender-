// Rauchtest Woche 2, Teil 3: Q12 Das Lied des Nordwinds und N07 Schneeballschlacht – komplett zu Fuß (echte Türen),
// Pixie-Kampf, fünf Glocken mit selbst gewähltem Zauber, Custodia, Nordwind-Melodie, Jörns Notizbuch, Haken 12;
// N07 mit Stationen in Innenhof, Arkadengang und Bernfuchs-Raum und dem Schneeball-Minispiel.
// Aufruf: node tests/smoke_woche2c.js [ordner-für-bilder]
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
  const cast = async z => { await key('Enter', 1, 200); if ((await st()).mode !== 'zauber') { errors.push('Zaubermenü öffnet sich nicht'); return; } await page.evaluate(n => window.__pickSpell(n), z); await key('Enter', 1, 200); };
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
  // Unterwegs (z. B. Garde-Rüstungen im Arkadengang) gilt ein Kampf hier als gewonnen – getestet wird der Wächter im Ahnengang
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
  const schnueffeln = async () => { await key('x', 1, 200); await wait(1100); return (await ex()).ziele; };
  const zaubern = async z => {
    // Der Hinweis kommt beim Herantreten; steht Charly schon da, öffnet A (Enter) ihn noch einmal
    for (let i = 0; i < 20 && (await st()).mode !== 'zauber'; i++) { const s = await st(); if (s.dialog || (i === 10 && s.mode === 'play')) await key('Enter', 1, 150); else await wait(100); }
    if ((await st()).mode !== 'zauber') { errors.push('Zaubermenü öffnet sich nicht (' + z + ')'); return; }
    await page.evaluate(n => window.__pickSpell(n), z); await key('Enter', 1, 250); await drain();
  };
  const kb = () => page.evaluate(() => window.__kampf());
  const kaempfe = async () => {
    for (let r = 0; r < 40; r++) {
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
      for (let n = 0; n < 12; n++) { const kk = await kb(), i = kk.aktionen.indexOf(art); if (kk.sel === i) break; if ((kk.sel ^ 1) === i) await key('ArrowRight', 1, 90); else await key('ArrowDown', 1, 90); }
      await key('Enter', 1, 200);
      if (art === 'zaubern') { for (let i = 0; i < 8 && (await kb()).zauber[(await kb()).zsel] !== z; i++) await key('ArrowDown', 1, 90); await key('Enter', 1, 200); }
      const k2 = await kb(); if (k2 && k2.phase === 'ziel') await key('Enter', 1, 200);
    }
  };

  // --- Tag 12: Q12 Das Lied des Nordwinds ---
  await startClean(12);
  await page.evaluate(() => window.__kampfChance(0));
  if ((await tag()).tag !== 12) errors.push('Testsprung: Tag 12 erwartet');
  await drain();
  if ((await st()).flags.zauber_custodia) errors.push('Q12: Custodia ist schon vor Sternwalds Unterricht bekannt');
  await reise('uhrenturm');
  if ((await ex()).objs.indexOf('turmtuer@9,2') >= 0) errors.push('Q12: Turmtür zur Sternwarte ist an Tag 12 noch zu');
  await reise('sternstiege'); await shot('q12a_sternstiege');
  await reise('sternwarte'); await drain();
  await expect('q12_ankunft', 'Q12: Ankunft auf der Sternwarte');
  if ((await page.evaluate(() => window.__npcs())).filter(c => c === 'pixie_wache').length !== 2) errors.push('Q12: Zwei Schneepixies an den Glocken erwartet');
  await shot('q12b_ankunft');
  for (let versuch = 0; versuch < 4 && !(await st()).flags.q12_kampf; versuch++) {
    for (let i = 0; i < 80 && (await st()).mode !== 'kampf'; i++) { if ((await st()).dialog) await drain(); else await wait(150); }
    if ((await st()).mode !== 'kampf') { errors.push('Q12: Die Pixies greifen nicht an'); break; }
    if (versuch === 0) {
      const k0 = await kb(); if (!k0 || k0.gegner.length !== 2 || k0.gegner.some(g => g.id !== 'schneepixie_klein')) errors.push('Q12: Kampf hat nicht zwei kleine Schneepixies');
      await wait(1200); await shot('q12c_kampf');
    }
    await kaempfe();
    for (let i = 0; i < 30 && (await st()).mode === 'kampf'; i++) await key('Enter', 1, 150);
    await drain(); if ((await st()).mode === 'stufe') { await key('Enter', 1, 300); await drain(); }
    if (!(await st()).flags.q12_kampf) console.log('Hinweis: Pixie-Kampf verloren (Versuch ' + (versuch + 1) + '), es geht kurz davor weiter');
  }
  await expect('q12_kampf', 'Q12: Pixies vertrieben');
  if ((await ex()).marken.indexOf('sternwald') < 0) errors.push('Q12: Sternwald trägt kein goldenes „!“');
  await npc('sternwald'); await expect('q12_sternwald', 'Q12: Sternwald erzählt vom Nordwind');
  // Fünf Glocken: Hinweis lesen, selbst den Zauber wählen (einmal absichtlich falsch)
  const GLOCKEN = [[3, 'flammula'], [5, 'restauro'], [7, 'levitas'], [9, 'advoco'], [11, 'clavis']];
  for (let i = 0; i < GLOCKEN.length; i++) {
    const [x, z] = GLOCKEN[i];
    await walk(x, 4); await key('ArrowUp', 1, 300);
    if (i === 0) { await zaubern('luxa'); if ((await st()).flags.q12_glocke_1) errors.push('Q12: Falscher Zauber heilt die Glocke trotzdem'); await key('Enter', 1, 250); }
    await zaubern(z); await expect('q12_glocke_' + (i + 1), 'Q12: Glocke ' + (i + 1) + ' mit ' + z);
    if (i === 1) await shot('q12d_glocken');
  }
  await npc('sternwald'); await expect('zauber_custodia', 'Q12: Sternwald lehrt Custodia');
  await walk(7, 7); await key('ArrowUp', 1, 300); await zaubern('custodia');
  await expect('q12_schutz', 'Q12: Custodia an der Wetterfahne');
  await drain(); await wait(400); await drain();
  await expect('q12_nordwind', 'Q12: Der Nordwind kommt');
  await shot('q12e_schild');
  // Melodie des Nordwinds: vier Durchgänge, ein Fehler wirft nur den Durchgang zurück
  const anGlocke = async v => { await walk(GLOCKEN[v - 1][0], 4); await key('ArrowUp', 1, 200); await key('Enter', 1, 200); };
  await walk(7, 4); await key('ArrowUp', 1, 300); await key('Enter', 1, 200);
  for (let i = 0; i < 30 && !(await page.evaluate(() => window.__demo())); i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(100); }
  const d1 = await page.evaluate(() => window.__demo());
  if (!d1 || d1.id !== 'q12_lied') errors.push('Q12: Der Nordwind singt nichts vor');
  await shot('q12f_lied');
  await wait(4000);
  let fehlerGemacht = false;
  const RUNDEN = [[5, 4, 2, 1], [1, 3, 5, 4, 2], [3, 5, 4, 2, 1, 2], [5, 3, 4, 1, 2, 4, 3, 1]];
  for (let runde = 0; runde < 4; runde++) {
    const r0 = (await st()).flags.q12_lied_runde || 0, f = RUNDEN[r0];
    await wait(Math.max(0, f.length * 750 + 400));
    if (runde === 1 && !fehlerGemacht) {
      fehlerGemacht = true;
      await anGlocke(f[0] === 1 ? 2 : 1); await drain();
      if (((await st()).flags.q12_lied_runde || 0) !== r0) errors.push('Q12: Falsche Glocke zählt trotzdem');
      await wait(f.length * 750 + 900);
    }
    for (const v of f) await anGlocke(v);
    await drain(); await wait(400);
    if (runde < 3 && ((await st()).flags.q12_lied_runde || 0) !== r0 + 1) { errors.push('Q12: Durchgang ' + (r0 + 1) + ' nicht geschafft'); break; }
  }
  await drain(); await wait(600); await drain();
  await expect('q12_lied', 'Q12: Melodie des Nordwinds nachgespielt');
  if ((await st()).done.indexOf('Q12') < 0) errors.push('Q12 nicht abgeschlossen');
  await shot('q12g_joern');
  await secret('schmuck_12'); await secret('glut_sternwarte');
  // Fernrohr: Sternkarte der Hüterin – fünf Sternbilder am Himmel suchen
  const fr = () => page.evaluate(() => (window.__mini() || {}).fernrohr || null);
  const anFernrohr = async () => { await walk(12, 8); await key('ArrowUp', 1, 300); await key('Enter', 1, 300); await drain(); };
  await anFernrohr();
  let F = await fr();
  if (!F || F.ziel !== 'phoenix') errors.push('Fernrohr: Sternkarten-Spiel startet nicht (oder sucht nicht zuerst den Phönix)');
  else {
    await page.keyboard.down('ArrowRight'); await wait(600); await page.keyboard.up('ArrowRight'); await wait(150);
    await page.keyboard.down('ArrowUp'); await wait(400); await page.keyboard.up('ArrowUp'); await wait(150);
    const F2 = await fr(); if (!(F2.az > F.az + 5) || !(F2.alt > F.alt + 3)) errors.push('Fernrohr: Steuerkreuz schwenkt das Fernrohr nicht');
    await shot('q12h_fernrohr');
    const B = {"phoenix": [10, 55], "eule": [-55, 40], "glocke": [-20, 22], "fuchs": [60, 25], "hund": [35, 45], "hirsch": [-70, 65], "laterne": [75, 55], "schluessel": [-45, 14], "krone": [-15, 74]};
    await page.evaluate(b => window.__fernrohrBlick(b[0], b[1]), [0, 6]); await wait(300);
    if ((await fr()).aktiv !== 'ruine' || !(await st()).flags.ruine_gesehen) errors.push('Fernrohr: Ruine im Norden nicht zu sehen');
    await shot('q12i_ruine');
    // zweimal ein falsches Sternbild → Tipp erscheint
    await page.evaluate(b => window.__fernrohrBlick(b[0], b[1]), B.laterne); await wait(200); await key('Enter', 1, 200);
    if ((await st()).flags.stern_phoenix) errors.push('Fernrohr: falsches Sternbild zählt trotzdem');
    await key('Enter', 1, 200); if (!(await fr()).tipp) errors.push('Fernrohr: Nach zwei Fehlern kommt kein Tipp');
    await page.evaluate(b => window.__fernrohrBlick(b[0], b[1]), B.phoenix); await wait(200); await key('Enter', 1, 300);
    if (!(await st()).flags.stern_phoenix) errors.push('Fernrohr: Phönix im Fadenkreuz wird nicht erkannt');
    // zwischendurch weggehen: Fortschritt bleibt
    await key('x', 1, 300); await drain();
    if ((await st()).mode === 'mini') errors.push('Fernrohr: B beendet den Blick nicht');
    await anFernrohr();
    if (((await fr()) || {}).ziel !== 'eule') errors.push('Fernrohr: Fortschritt nach dem Weggehen verloren');
    for (const id of ['eule', 'glocke', 'fuchs', 'hund']) {
      await page.evaluate(b => window.__fernrohrBlick(b[0], b[1]), B[id]); await wait(200); await key('Enter', 1, 300);
      if (!(await st()).flags['stern_' + id]) errors.push('Fernrohr: ' + id + ' nicht erkannt');
    }
    for (let i = 0; i < 30 && (await st()).mode === 'mini'; i++) await wait(200);
    await drain();
  }
  await expect('sternbilder', 'Fernrohr: alle fünf Sternbilder gefunden');
  if ((await page.evaluate(() => window.__warm())).glut.indexOf('fernrohr') < 0) errors.push('Fernrohr: Glutsplitter fehlt');
  if ((await ex()).schmuck < 1) errors.push('Q12: Tagesschmuck fehlt');
  await reise('sternstiege'); await secret('geheim_sternritzung'); await secret('geheim_eulenfeder_stiege');

  // --- N07 Schneeballschlacht: Innenhof → Arkadengang → Bernfuchs-Raum → Innenhof ---
  await reise('innenhof');
  if ((await ex()).marken.indexOf('mats') < 0) errors.push('N07: Mats trägt kein goldenes „!“');
  await npc('mats'); await expect('n07_auftrag', 'N07: Mats fordert heraus');
  await npc('mats'); if ((await st()).mode === 'mini') errors.push('N07: Minispiel startet ohne Fäustlinge und Finn');
  await reise('arkadengang');
  for (let v = 0; v < 4 && !(await st()).flags.n07_faeustlinge; v++) {
    if ((await st()).mode === 'kampf') { await kaempfe(); await drain(); }
    await walk(5, 4); await key('ArrowUp', 1, 300); await talk();
  }
  await expect('n07_faeustlinge', 'N07: Fäustlinge aus der Garderobe');
  await reise('gemeinschaftsraum'); await npc('finn'); await expect('n07_finn', 'N07: Finn macht mit');
  await reise('innenhof'); await page.evaluate(() => window.__talkNpc('mats'));
  for (let i = 0; i < 30 && (await st()).mode !== 'mini'; i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(100); }
  if ((await st()).mode !== 'mini') errors.push('N07: Schneeballschlacht startet nicht');
  else {
    const sb = async () => (await page.evaluate(() => window.__mini())).schneeball;
    let linksOk = false, wurfOk = false;
    for (let v = 0; v < 5 && !(linksOk && wurfOk); v++) {
      for (let i = 0; i < 60 && (await sb()).phase !== 'spiel'; i++) await wait(100);
      const m0 = await sb(); if (m0.phase !== 'spiel') continue;
      const k = m0.x > 0 ? 'ArrowLeft' : 'ArrowRight';
      await key(k, 1, 200);
      const m1 = await sb();
      if (m1.phase === 'spiel' && m1.versuch === m0.versuch && m1.x === m0.x + (k === 'ArrowLeft' ? -1 : 1)) linksOk = true;
      await key('Enter', 1, 200);
      const m2 = await sb();
      if (m2.versuch === m1.versuch && m2.geworfen === m1.geworfen + 1) wurfOk = true;
    }
    if (!linksOk) errors.push('N07: ◀▶ bewegt Charly nicht');
    if (!wurfOk) errors.push('N07: A wirft keinen Schneeball');
    await wait(1500); await shot('n07a_schneeball');
    await page.evaluate(() => window.__miniBot(true));
    for (let i = 0; i < 400 && (await st()).mode === 'mini'; i++) await wait(250);
    await page.evaluate(() => window.__miniBot(false));
    if ((await st()).mode === 'mini') errors.push('N07: Schneeballschlacht endet nicht');
    await drain();
  }
  await expect('n07_sieg', 'N07: Schneeballschlacht gewonnen');
  if ((await st()).done.indexOf('N07') < 0) errors.push('N07 nicht abgeschlossen');
  if ((await ex()).glut < 1) errors.push('N07: Glutsplitter fehlt');
  await tagEnde('haken_12');
  await expect('gesehen_haken_12', 'Haken 12 nicht als gesehen gemerkt');

  await browser.close();
  if (errors.length) { console.error('Q12/N07-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q12/N07-Test ok: Sternwarte zu Fuß, Pixie-Kampf, fünf Glocken, Custodia, Nordwind-Melodie, Fernrohr mit fünf Sternbildern und Ruine, Schneeballschlacht, Haken 12, keine Konsolenfehler.');
})().catch(e => { console.error(e); process.exit(1); });
