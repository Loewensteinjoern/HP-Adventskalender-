// Rauchtest Woche 4, Teil 5: Q24 Die Reise zum Winterphönix – komplett zu Fuß (echte Türen):
// Morgenfilm, Innenhof, Glutball (Abbruch, verlorenes Drittel, Steuerung von Hand, dann Mitspieler, Zuschauen), Weg ins Heiligtum,
// Tor mit sechs Aufgaben (ein Fehler, Abbruch), Nest, ganzes Lied (falsche Zeile, sechs Strophen), Phoenix Hiemis (falscher
// Zauber, daneben, fünf Runden), Weihnachtsfest mit fünf Stationen, Gravur, Heimweg, Nacht, Liedzeile 24, Abspann, Morgen danach.
// Aufruf: node tests/smoke_woche4e.js [ordner-für-bilder|-] [1|2]   (1 = bis zum offenen Tor, 2 = ab dem Tor; ohne Angabe beides)
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const FILE = 'file://' + path.join(__dirname, '..', 'docs', 'index.html');
const SHOTS = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null, TEIL = process.argv[3] || '12';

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
  const zaubern = async z => {
    for (let i = 0; i < 20 && (await st()).mode !== 'zauber'; i++) { const s = await st(); if (s.dialog) await key('Enter', 1, 150); else await wait(100); }
    if ((await st()).mode !== 'zauber') { errors.push('Zaubermenü öffnet sich nicht (' + z + ')'); return; }
    await page.evaluate(n => window.__pickSpell(n), z); await key('Enter', 1, 250); await drain();
  };

  const ex = () => page.evaluate(() => window.__extra());


  const mini = () => page.evaluate(() => window.__mini());
  const wartMini = async typ => { for (let i = 0; i < 60; i++) { const m = await mini(); if (m && m.type === typ && (await st()).mode === 'mini') return true; if ((await st()).dialog) await key('Enter', 1, 90); else await wait(120); } errors.push('Q24: Minispiel ' + typ + ' startet nicht'); return false; };
  const wartFrage = async () => { for (let i = 0; i < 60; i++) { const f = await page.evaluate(() => window.__frage()); if (f && (await st()).mode === 'frage') return f; if ((await st()).dialog) await key('Enter', 1, 90); else await wait(120); } return null; };
  const waehle = async text => { const f = await wartFrage(); if (!f) { errors.push('Q24: keine Auswahl für ' + text); return; } const n = f.opts.indexOf(text); if (n < 0) { errors.push('Q24: Antwort fehlt: ' + text); return; } await key('ArrowDown', n, 90); await key('Enter', 1, 200); };
  const ruhe = async () => { for (let i = 0; i < 4; i++) { await wait(350); await drain(); } };
  const moos = async () => { await walk(9, 8); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); };
  const npcs = () => page.evaluate(() => window.__npcs());

  await startClean(24); await ruhe();
  if (!(await st()).followers.some(f => f.char === 'mailo')) errors.push('Q24: Mailo läuft nicht von Anfang an mit');
  if (TEIL.indexOf('1') >= 0) {
    if ((await tag()).tag !== 24) errors.push('Testsprung: Tag 24 erwartet');
    await expect('q24_auftakt', 'Q24: Morgenfilm läuft nicht');

    // Vor dem Spiel: Tor im Vorhof bleibt zu
    await reise('innenhof'); await ruhe();
    await expect('q24_innenhof', 'Q24: Szene im Innenhof fehlt'); await shot('q24a_hof');
    const da = await npcs(); ['moosbrunn', 'lotte', 'mats', 'juna', 'finn'].forEach(c => { if (da.filter(x => x === c).length !== 1) errors.push('Q24: ' + c + ' steht nicht genau einmal im Innenhof (' + da.join() + ')'); });

    // Glutball: erst „Noch nicht“, dann mitfliegen, aufgeben, verlieren (nichts tun), von Hand lenken, Rest der Mitspieler
    await moos(); await waehle('Noch nicht'); await drain(); await expectNot('q24_glutball', 'Q24: „Noch nicht“ zählt als Sieg');
    await moos(); await waehle('Ja, ich fliege mit!'); await wartMini('glutball'); await wait(700); await shot('q24b_regeln');
    if (!(await mini()).glutball.tafel) errors.push('Q24 Glutball: Regeltafel fehlt');
    await key('Escape', 1, 300); if ((await st()).mode === 'mini') errors.push('Q24 Glutball: lässt sich nicht verlassen'); await drain(); await expectNot('q24_glutball', 'Q24: Aufgeben zählt als Sieg');
    await moos(); await waehle('Ja, ich fliege mit!'); await wartMini('glutball'); await wait(800); await key('Enter', 1, 200); await wait(1200); await shot('q24c_anpfiff'); await wait(1300);
    let g = (await mini()).glutball; const x0 = g.x, y0 = g.y;
    await page.keyboard.down('ArrowRight'); await page.keyboard.down('ArrowDown'); await wait(700); await page.keyboard.up('ArrowRight'); await page.keyboard.up('ArrowDown');
    g = (await mini()).glutball; if (!(g.x > x0 + 25 && g.y > y0 + 25)) errors.push('Q24 Glutball: Charly lässt sich nicht lenken (' + [x0, y0, g.x, g.y].map(Math.round) + ')');
    await shot('q24d_spiel'); await page.evaluate(() => window.__miniTempo(6)); for (let i = 0; i < 700 && (g = (await mini()).glutball).phase === 'spiel'; i++) { await wait(150); }
    let verloren = g.phase === 'aus'; await wait(500); await shot('q24e_drittel_ende');
    // Untätig verliert man das erste Drittel fast immer; sonst weiter untätig bleiben, bis eines verloren ist
    for (let k = 0; k < 2 && !verloren; k++) { await wait(6000); for (let i = 0; i < 700 && (g = (await mini()).glutball).phase === 'spiel'; i++) await wait(150); verloren = g.phase === 'aus'; }
    if (!verloren) errors.push('Q24 Glutball: Nichtstun verliert nie'); const d0 = g.drittel; await wait(3000); g = (await mini()).glutball;
    if (g.drittel !== d0 || g.versuch < 1 || !g.hilfe) errors.push('Q24 Glutball: verlorenes Drittel beginnt nicht mit Hilfe neu'); await shot('q24f_neuversuch');
    await page.evaluate(() => window.__miniBot(true)); const shots = {};
    for (let i = 0; i < 2200 && (await st()).mode === 'mini'; i++) { const m = await mini(); if (m && m.glutball && m.glutball.t > 12 && m.glutball.phase === 'spiel' && !shots[m.glutball.drittel]) { shots[m.glutball.drittel] = 1; await shot('q24g_drittel' + (m.glutball.drittel + 1)); } await wait(150); }
    await page.evaluate(() => { window.__miniBot(false); window.__miniTempo(1); }); await wait(400); await shot('q24h_sieg'); await ruhe();
    await expect('q24_glutball', 'Q24: Glutball nicht gewonnen');

    // Weg: Große Halle, Platte, Phönixstiege, Gang der Gründer, Vorhof
    await reise('grosse_halle'); await ruhe(); await walk(10, 11); await key('ArrowUp', 1, 1200); await drain();
    if ((await st()).map !== 'phoenixstiege') errors.push('Q24: Treppe führt nicht in die Phönixstiege (' + (await st()).map + ')');
    await walk(4, 11); await wait(900); await drain(); await walk(7, 2); await key('ArrowUp', 1, 1400); await ruhe();
    if ((await st()).map !== 'heiligtumsvorhof') errors.push('Q24: nicht im Vorhof (' + (await st()).map + ')');
    await expect('q24_vorhof', 'Q24: Szene mit Raureif fehlt'); await shot('q24i_vorhof');

    // Tor: Abbruch, ein Fehler mit Tipp, sechs Aufgaben
    const tor = async () => { await walk(8, 2); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); return wartMini('zahlenschloss'); };
    await tor(); await key('Escape', 1, 300); if ((await st()).mode === 'mini') errors.push('Q24 Tor: lässt sich nicht verlassen'); await drain();
    await tor(); await key('Enter', 1, 900); await shot('q24j_tor_fehler');
    for (let r = 0; r < 6; r++) {
      let z = null; for (let i = 0; i < 60; i++) { const m = await mini(); z = m && m.zahlenschloss; if (z && z.round === r && z.phase === 'frage') break; if (!m) break; await wait(120); }
      if (!z || z.round !== r) { errors.push('Q24 Tor: Aufgabe ' + (r + 1) + ' fehlt'); break; }
      const soll = String(z.code).padStart(3, '0').split('').map(Number);
      for (let i = 0; i < 3; i++) { for (let k = 0; k < 4 && (z = (await mini()).zahlenschloss).active !== i; k++) await key('ArrowRight', 1, 70); for (let k = 0; k < 10 && (z = (await mini()).zahlenschloss).digits[i] !== soll[i]; k++) await key('ArrowUp', 1, 70); }
      await shot('q24k_tor' + (r + 1)); await key('Enter', 1, 400);
    }
    await wait(1500); await ruhe(); await expect('q24_innentor', 'Q24: Tor öffnet sich nicht'); await shot('q24l_tor_offen');
  } else {
    // Teil 2 allein: Stand nach dem Tor herstellen
    await page.evaluate(() => window.__flags({ q24_innenhof: true, q24_glutball: true, q24_vorhof: true, q24_innentor: true })); await go('heiligtumsvorhof', 8, 4, 'up'); await ruhe();
  }
  if (TEIL.indexOf('2') >= 0) {
    await walk(8, 2); await key('ArrowUp', 1, 1400); await ruhe();
    if ((await st()).map !== 'heiligtum') errors.push('Q24: Tor führt nicht ins Heiligtum (' + (await st()).map + ')');
    await expect('q24_nest', 'Q24: Szene am Nest fehlt'); await shot('q24m_heiligtum');

    // Das ganze Lied: Abbruch, falsche Zeile (Strophe von vorn), sechs Strophen von Hand
    const nest = async () => { await walk(8, 6); await key('ArrowUp', 1, 300); await key('Enter', 1, 250); };
    await nest(); await wartMini('finallied'); await key('Escape', 1, 300); if ((await st()).mode === 'mini') errors.push('Q24 Lied: lässt sich nicht verlassen'); await drain();
    await nest(); await wartMini('finallied');
    const singe = async zeile => { let m; for (let k = 0; k < 10 && (m = (await mini()).finallied).wahl[m.sel] !== zeile; k++) await key('ArrowDown', 1, 70); await key('Enter', 1, 150); };
    for (let s = 0; s < 6; s++) {
      let m; for (let i = 0; i < 60 && !((m = (await mini() || {}).finallied) && m.round === s && m.phase === 'wahl'); i++) await wait(120);
      if (!m || m.round !== s) { errors.push('Q24 Lied: Strophe ' + (s + 1) + ' fehlt'); break; }
      if (s === 1) { await singe(m.soll); m = (await mini()).finallied; if (m.k !== 1) errors.push('Q24 Lied: richtige Zeile zählt nicht'); await singe(m.wahl.find(z => z !== m.soll)); m = (await mini()).finallied; if (m.k !== 0 || m.round !== 1 || m.fehl !== 1) errors.push('Q24 Lied: falsche Zeile setzt nicht nur die Strophe zurück'); await shot('q24n_lied_fehler'); await wait(1700); }
      for (let k = 0; k < 4; k++) { m = (await mini()).finallied; if (s === 3 && k === 1) await shot('q24o_lied'); if (s === 5 && k === 3) await shot('q24p_letzte_zeile'); await singe(m.soll); }
      if (s === 0) await shot('q24q_strophe');
    }
    for (let i = 0; i < 60 && ((await mini() || { finallied: {} }).finallied || {}).phase !== 'singen'; i++) await wait(120);
    await wait(3500); await shot('q24r_singen'); for (let i = 0; i < 60 && (await st()).mode === 'mini'; i++) { if (i === 8) await shot('q24s_alle_singen'); if (i === 6) await shot('q24s_skarn_singt'); await key('Enter', 1, 500); }
    await ruhe(); await expect('q24_lied', 'Q24: Lied nicht gesungen'); await shot('q24t_nest_hell');

    // Phoenix Hiemis: falscher Zauber, daneben, dann im hellsten Moment
    await nest(); await zaubern('luxa'); await wait(300); if ((await st()).mode === 'mini') errors.push('Q24: falscher Zauber weckt den Phönix'); await drain();
    await nest(); await zaubern('phoenix'); await wartMini('phoenixruf'); await wait(850); await key('Enter', 1, 200);
    if ((await mini()).phoenixruf.fehl !== 1 || (await mini()).phoenixruf.round !== 0) errors.push('Q24 Phönixruf: zu früher Druck wird nicht abgewiesen'); await shot('q24u_ruf_daneben');
    for (let i = 0; i < 4000 && (await st()).mode === 'mini'; i++) { const m = (await mini() || {}).phoenixruf; if (m && m.hell > 0.9) { if (m.round === 3) await shot('q24v_ruf'); else await key('Enter', 1, 60); if (m.round === 3) { await page.evaluate(() => window.__miniBot(true)); await wait(5200); await page.evaluate(() => window.__miniBot(false)); } } await wait(16); }
    let bild = false; for (let i = 0; i < 500 && !(await st()).flags.q24_fest_da; i++) { const s = await st(); if (s.flags.q24_phoenix && !s.flags.q24_nest_leer && !bild && s.dialog && s.map === 'heiligtum') { bild = true; await wait(1500); await shot('q24w_phoenix'); } if (s.dialog) await key('Enter', 1, 90); else await wait(100); }
    await ruhe(); await expect('q24_phoenix', 'Q24: Der Phönix kommt nicht'); await expect('q24_fest', 'Q24: Fest beginnt nicht');
    if ((await st()).map !== 'grosse_halle') errors.push('Q24: Fest nicht in der Großen Halle (' + (await st()).map + ')'); await shot('q24x_fest');
    const gaeste = await npcs(); ['pit', 'grete', 'mailo_reiter', 'lotte', 'raureif_frei', 'sternwald', 'juna', 'finn', 'oskar', 'mats'].forEach(c => { if (gaeste.filter(x => x === c).length !== 1) errors.push('Q24 Fest: ' + c + ' ist nicht genau einmal da (' + gaeste.join() + ')'); });

    if ((await st()).followers.some(f => f.char === 'mailo')) errors.push('Q24 Fest: Mailo läuft doppelt herum');
    // Sechs Stationen zu Fuß
    for (const [x, y, d, f] of [[9, 8, 'ArrowUp', 'pit'], [13, 14, 'ArrowRight', 'grete'], [8, 10, 'ArrowUp', 'mailo'], [12, 7, 'ArrowRight', 'lotte'], [6, 3, 'ArrowUp', 'skarn']]) {
      await walk(x, y); await key(d, 1, 300); await key('Enter', 1, 250); if (f === 'skarn') await shot('q24y_skarn'); await drain(); await expect('q24_f_' + f, 'Q24 Fest: Station ' + f + ' geht nicht');
    }
    await expectNot('q24_gravur', 'Q24: Spieluhr kommt zu früh');
    await walk(10, 14); await key('ArrowLeft', 1, 300); await shot('q24y_raureif'); await key('Enter', 1, 250);
    let grav = false; for (let i = 0; i < 400 && !(await st()).flags.q24_heim; i++) { const s = await st(), v = await page.evaluate(() => window.__voll()); if (v === 'gravur') { if (!grav) { grav = true; await key('Enter', 1, 100); if ((await page.evaluate(() => window.__voll())) !== 'gravur') errors.push('Q24 Gravur: verschwindet zu schnell'); await wait(2300); await shot('q24z_gravur'); } await key('Enter', 1, 300); } else if (s.dialog) await key('Enter', 1, 90); else await wait(100); }
    await ruhe(); await expect('q24_f_raureif', 'Q24 Fest: Raureif'); if (!grav) errors.push('Q24: Gravur wird nicht gezeigt'); await expect('q24_heim', 'Q24: Es geht nicht heim'); await expectNot('q24_fest', 'Q24: Fest endet nicht');
    if ((await st()).map !== 'gemeinschaftsraum' || (await st()).done.indexOf('Q24') < 0) errors.push('Q24 nicht abgeschlossen (' + (await st()).map + ')');

    for (const [m, x, y, id] of [['heiligtum', 8, 8, 'glut_heiligtum'], ['heiligtum', 8, 8, 'geheim_heiligtum']]) { await go(m, x, y, 'up'); await wait(400); await secret(id); }
    await shot('q24_a_nest_leer');

    // Nacht, Zeile 24, Abspann (A gehalten = schneller), Morgen danach
    await go('gemeinschaftsraum', 14, 4, 'up'); await key('Enter', 1, 300); if (!(await tag()).frage) errors.push('Kamin fragt nicht nach dem Tagesende'); await key('Enter', 1, 300);
    for (let i = 0; i < 120 && (await st()).mode !== 'lied'; i++) await key('Enter', 1, 120);
    if ((await st()).mode !== 'lied') errors.push('Q24: Liedseite mit Zeile 24 fehlt'); await wait(3000); await shot('q24_b_lied24'); await key('Enter', 1, 300); if ((await st()).mode === 'lied') { await wait(400); await key('Enter', 1, 300); }
    for (let i = 0; i < 80 && (await page.evaluate(() => window.__voll())) !== 'abspann'; i++) await wait(120);
    if ((await page.evaluate(() => window.__voll())) !== 'abspann') errors.push('Q24: Abspann startet nicht');
    await wait(9000); await shot('q24_c_abspann'); await page.keyboard.down('Enter'); await wait(4500); await shot('q24_d_abspann'); await wait(5500); await shot('q24_e_abspann');
    for (let i = 0; i < 200 && !(await page.evaluate(() => window.__voll(true))); i++) await wait(150); await page.keyboard.up('Enter'); await wait(2400); await shot('q24_f_schluss');
    if ((await page.evaluate(() => window.__voll())) !== 'abspann') errors.push('Q24: Schlussbild wartet nicht auf A'); await key('Enter', 1, 300);
    let schnee = false; for (let i = 0; i < 300; i++) { const s = await st(); if (!busy(s)) break; if (s.flags.schnee24_da && !schnee) { schnee = true; await wait(2300); await shot('q24_g_schneemann'); } if (s.dialog) await key('Enter', 1, 90); else await wait(120); }
    await ruhe(); await expect('gesehen_haken_24', 'Abspann nicht als gesehen gemerkt'); await expect('schnee24_da', 'Q24: Raureifs Schneemann fehlt'); await expect('q24_ende', 'Q24: Ende nicht gemerkt');

    // Danach: Raureif im Innenhof, noch eine Partie Glutball (nur zuschauen)
    await go('innenhof', 10, 12, 'up'); await wait(600); await drain(); await shot('q24_h_danach');
    const n2 = await npcs(); ['raureif_frei', 'moosbrunn', 'mats', 'oskar'].forEach(c => { if (n2.filter(x => x === c).length !== 1) errors.push('Danach: ' + c + ' nicht genau einmal im Innenhof (' + n2.join() + ')'); });
    await moos(); await waehle('Nein, ich schaue zu'); await ruhe(); if ((await st()).mode !== 'play') errors.push('Danach: Zuschauen endet nicht');
    await page.reload(); await wait(700); await key('Enter', 1, 600); await drain(); if ((await st()).done.indexOf('Q24') < 0 || !(await st()).flags.q24_ende) errors.push('Spielstand nach Q24 geht beim Neustart verloren');
  }

  await browser.close();
  if (errors.length) { console.error('Q24-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Q24-Test ok (Teil ' + TEIL.split('').join(' und ') + '): Morgenfilm, Glutball (drei Drittel), Weg, Tor (sechs Aufgaben), Nest, ganzes Lied, Phoenix Hiemis, Fest mit sechs Stationen, Gravur, Nacht, Zeile 24, Abspann, Morgen danach.');
})().catch(e => { console.error(e); process.exit(1); });
