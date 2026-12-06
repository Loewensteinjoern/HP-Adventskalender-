// Rauchtest S3/S4: Woche 1 – Tagesende mit Phönixlied, Haken 1–7, Rückblicke, Nebenaufgaben N02–N06, Tagesschmuck, Kerze 4, Q05–Q07
// Aufruf: node tests/smoke_woche1.js [ordner-für-bilder]
'use strict';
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
  // Wie ein echter Spieler: schnüffeln (Diego zeigt die Spur), dann hingehen und ansprechen (A) – deckt auch Kacheln auf, auf denen mehrere Verstecke liegen
  const sniffAndFind = async () => { await key('x'); await wait(1300); if (!(await st()).trail) errors.push('Keine Spur beim Schnüffeln'); await talk(); };
  const shot = async n => { if (SHOTS) await page.locator('#c').screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const expect = async (flag, what) => { const s = await st(); if (!s.flags[flag]) errors.push(what + ' (Flag ' + flag + ' fehlt)'); };
  const cast = async z => { await key('Enter', 1, 200); if ((await st()).mode !== 'zauber') { errors.push('Zaubermenü öffnet sich nicht'); return; } await page.evaluate(n => window.__pickSpell(n), z); await key('Enter', 1, 200); };
  // Uhr-Rätsel (Porträts): Zeiger auf die richtige Zahl drehen und mit A bestätigen
  const riddle = async what => {
    let m = null;
    for (let i = 0; i < 30; i++) { m = await page.evaluate(() => window.__mini()); if (m && m.type === 'uhr' && m.phase === 'frage') break; await wait(150); }
    if (!m || m.type !== 'uhr') { errors.push((what || 'Rätsel') + ' startet nicht'); return; }
    for (let i = 0; i < 12 && (await page.evaluate(() => window.__mini())).hour !== m.ziel; i++) await key('ArrowRight', 1, 90);
    await key('Enter', 1, 200); await wait(1900);
  };
  // Charly läuft wirklich (Weg suchen, Schritt für Schritt); steht sie neben dem Ziel, noch ein Schritt darauf
  const walk = async (x, y, versuch = 0) => {
    await page.evaluate(a => window.__walk(a[0], a[1]), [x, y]);
    const map0 = (await st()).map; let last = '', ruhig = 0;
    for (let i = 0; i < 200 && ruhig < 5; i++) { await wait(150); const s = await st(); if (s.dialog) { await drain(); ruhig = 0; continue; } const k = JSON.stringify(s.pos) + s.map; ruhig = k === last ? ruhig + 1 : 0; last = k; }
    const s = await st(); if (!s.pos) return; if (s.map !== map0) { await wait(900); return; }   // Abblende abwarten
    const dx = x - s.pos.x, dy = y - s.pos.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) { await key(dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp', 1, 900); await drain(); }
    else if ((dx || dy) && versuch < 3) { await wait(600); return walk(x, y, versuch + 1); }   // jemand stand im Weg
  };
  const start = async t => { await page.goto(FILE + '?testtag=' + t + '&vorher=offen'); await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(500); await key('ArrowRight'); await key('Enter'); await wait(500); await drain(); await wait(300); await drain(); };
  // Ohne "vorher=offen": Türchen 1–4 gelten als gespielt (Q01–Q04 fertig), damit der Kamin am 5. nicht noch von Q01 blockiert wird
  const startClean = async t => { await page.goto(FILE + '?testtag=' + t); await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(500); await key('ArrowRight'); await key('Enter'); await wait(500); await drain(); await wait(300); await drain(); };

  // --- Teil 1: Tag 1 beenden → Phönixlied taut auf → Haken 1 → Hinweis aufs nächste Türchen ---
  await start(1);
  if ((await tag()).tag !== 1) errors.push('Testsprung: Tag 1 erwartet');
  if (!(await st()).flags.erklaert_schmuck) errors.push('Erster Morgen erklärt den Baumschmuck nicht');
  if (!(await st()).flags.gesehen_tor_1) errors.push('Startszene am Tor lief am ersten Morgen nicht');
  // Q01: Daune am Kamin erschnüffeln, dann zu Jörn umdrehen (antippen = nur drehen) und ihn fragen
  await go('gemeinschaftsraum', 15, 4, 'up'); await key('x'); await wait(1300); await key('Enter', 1, 200); await drain();
  await expect('q01_daune', 'Q01: Daune am Kamin');
  let jo = false;
  for (const d of ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp']) {
    await key(d, 1, 200); await key('Enter', 1, 200);
    const s1 = await st(); if (s1.dialog) jo = true; await drain(); if (jo) break;
  }
  if (!jo) errors.push('Q01: Zu Jörn umdrehen und ansprechen klappt nicht');
  // Zu Fuß der Raureif-Spur nach: Gemeinschaftsraum → Kellergang → Schlosskern
  await go('gemeinschaftsraum', 15, 4, 'right'); await walk(17, 2);
  if ((await st()).map !== 'kellergang') errors.push('Q01: Weg in den Kellergang klappt nicht (' + (await st()).map + ')');
  await walk(14, 2); await walk(14, 1);
  if ((await st()).map !== 'schlosskern') errors.push('Q01: Weg in den Schlosskern klappt nicht (' + (await st()).map + ')');
  await walk(6, 9); await shot('w0_spurgabel');
  // Diego zeigt hier nur die drei Quest-Spuren
  await key('x'); await wait(1400);
  if ((await ex()).spuren !== 3) errors.push('Q01: Diego zeigt im Schlosskern nicht genau die drei Quest-Spuren (' + (await ex()).spuren + ')');
  // Jedes Spurende ablaufen: das Wort wird beim Hingehen gefunden (ohne A)
  for (const [x, y, f] of [[8, 4, 'q01_wort_1'], [19, 5, 'q01_wort_2'], [12, 12, 'q01_wort_3']]) {
    await walk(x, y); await drain();
    await expect(f, 'Q01: Wort am Spurende (' + f + ') beim Hingehen gefunden');
  }
  await expect('q01_echt', 'Q01: Wörter zusammengesetzt');
  // Zu Fuß in den Innenhof, dort führt Diego zum Brunnen
  await walk(10, 14); await walk(10, 15);
  if ((await st()).map !== 'arkadengang') errors.push('Q01: Weg in den Arkadengang (' + (await st()).map + ')');
  await walk(19, 3); await walk(20, 3);
  if ((await st()).map !== 'innenhof') errors.push('Q01: Weg in den Innenhof (' + (await st()).map + ')');
  await key('x'); await wait(1400);
  if ((await ex()).spuren !== 1) errors.push('Q01: Diego zeigt im Innenhof nicht genau die Brunnen-Spur');
  await walk(14, 10); await drain();
  await expect('q01_brunnen', 'Q01: Brunnen über Diegos Spur gefunden');
  // Brunnen: erst ohne Glutsplitter (geht nicht), dann mit
  if ((await st()).flags.q01_feder) errors.push('Q01: Feder ohne Glutsplitter aufgetaut');
  await go('innenhof', 14, 9, 'up');
  await talk(); if ((await st()).flags.q01_feder) errors.push('Q01: Feder taut ohne Glutsplitter');
  await go('gemeinschaftsraum', 13, 9, 'up'); await secret('glut_sofa');
  if ((await ex()).glut < 1) errors.push('Q01: Glutsplitter unter dem Sofa fehlt');
  await go('innenhof', 14, 9, 'up'); await talk(); await expect('q01_feder', 'Q01: Feder mit Glutsplitter aufgetaut');
  await go('grosse_halle', 17, 9, 'up'); await talk(); await expect('q01_lotte', 'Q01: Lotte');

  if ((await st()).done.indexOf('Q01') < 0) errors.push('Q01 ohne „Weck Diego“ nicht abschließbar');
  await go('gemeinschaftsraum', 14, 4, 'up'); await key('Enter', 1, 300);
  if (!(await tag()).frage) errors.push('Kamin fragt nicht nach dem Tagesende');
  await key('Enter', 1, 300);
  for (let i = 0; i < 80 && (await st()).mode !== 'lied'; i++) { await key('Enter', 1, 120); }
  if ((await st()).mode !== 'lied') errors.push('Phönixlied-Seite erscheint nicht am Abend');
  else {
    if ((await ex()).lied !== 1) errors.push('Falsche neue Zeile im Phönixlied');
    await wait(1400); await shot('w01_lied_taut'); await wait(2400); await shot('w02_lied_fertig');
    await key('Enter', 1, 300);
  }
  let sah = false;
  for (let i = 0; i < 30; i++) { const t = await tag(); if (t.szene === 'haken_1') { sah = true; break; } await wait(150); }
  if (!sah) errors.push('Haken 1 startet nicht nach dem Phönixlied');
  await wait(4200); await shot('w03_haken1');
  await drain(); await drain();
  const t2 = await tag();
  if (t2.tag !== 1 || !t2.tagEnde) errors.push('Nach Haken 1 ist Tag 1 nicht beendet (Tag ' + t2.tag + ')');
  if (((await st()).flags || {}).gesehen_haken_1 !== true) errors.push('Haken 1 nicht als gesehen gemerkt');
  if ((await st()).map !== 'gemeinschaftsraum') errors.push('Nach Haken 1 nicht im Gemeinschaftsraum');
  if ((await ex()).hide) errors.push('Charly bleibt nach dem Haken unsichtbar');

  // --- Teil 2: alle Haken, Rückblicke, Nebenaufgaben, Schmuck (Tag 4) ---
  await start(4);
  // Ohne Versteck für die Tagesquest im Raum: nur die Spur zum nächsten Versteck
  await go('gemeinschaftsraum', 8, 9, 'up'); await key('x'); await wait(1400);
  if ((await ex()).spuren !== 1) errors.push('Ohne Quest-Versteck sollte Diego genau eine Spur zeigen (' + (await ex()).spuren + ')');
  await flags({ q01_daune: true, q01_echt: true, q01_brunnen: true, q01_feder: true });
  for (const h of ['haken_1', 'haken_2', 'haken_3', 'haken_4']) {
    await page.evaluate(id => window.__szene(id), h);
    await wait(h === 'haken_4' ? 7000 : 3600); await shot('w1_' + h);
    const e = await ex(); if (!e.nacht) errors.push(h + ': keine Nacht');
    await drain();
    const s = await st(); if (s.map !== 'gemeinschaftsraum' || s.mode !== 'play') errors.push(h + ': danach falscher Ort/Modus (' + s.map + ', ' + s.mode + ')');
  }
  // Startszene als Rückblick: Raureifs Schrift am Tor, Lehrerinnen, Versteck
  await page.evaluate(() => window.__szene('tor_1'));
  for (let i = 0; i < 40; i++) { const t = await tag(); if ((await ex()).objs && (await st()).map === 'vorhalle' && i > 22) break; await key('Enter', 1, 260); }
  await shot('w1_tor_schrift');
  await drain();
  if ((await st()).map !== 'gemeinschaftsraum') errors.push('Startszene endet nicht im Gemeinschaftsraum');
  // Kerze 4 ist nach Haken 2 aus und lässt sich mit Luxa wieder anzünden
  await flags({ zauber_luxa: true, q02_kerzen: true });
  await go('grosse_halle', 18, 10, 'up');
  if (!(await ex()).objs.some(o => o === 'raureif@12,14')) errors.push('Raureif-Spur zur Tür fehlt nach Haken 2');
  await cast('luxa'); await drain();
  if ((await st()).flags.kerze4_aus) errors.push('Kerze 4 lässt sich nicht wieder anzünden');
  // Rückblicke im Menü
  const rb = (await ex()).rueck;
  ['haken_0', 'tor_1', 'haken_1', 'haken_2', 'haken_3', 'haken_4'].forEach(h => { if (rb.indexOf(h) < 0) errors.push('Rückblick fehlt: ' + h); });
  await key('Escape'); await key('ArrowDown', 3); await key('Enter', 1, 250);
  if ((await st()).mode !== 'rueck') errors.push('Menü „Rückblicke“ öffnet sich nicht');
  await shot('w2_rueckblicke'); await key('ArrowDown', 2); await key('Enter', 1, 300);
  if ((await tag()).szene !== 'haken_1') errors.push('Rückblick spielt nicht den gewählten Haken');
  await drain();

  // N02 Oskars Schneemann – Oskar trägt ein goldenes „!“, solange er eine Aufgabe hat
  await go('innenhof', 8, 13, 'up');
  if ((await ex()).marken.indexOf('oskar') < 0) errors.push('N02: kein „!“ über Oskar');
  await shot('w3_oskar_marke');
  await npc('oskar'); await expect('oskar_auftrag', 'N02: Auftrag');
  await key('Escape'); await key('Enter'); await wait(250); await shot('w3_questlog_neben'); await key('Escape'); await key('Escape');
  await go('grosse_halle', 17, 14, 'up'); await key('Enter', 1, 150); await drain(); await expect('oskar_karotte', 'N02: Karotte (A unter den schwebenden Kerzen)');
  await go('grosse_halle', 4, 4, 'up'); await key('Enter', 1, 150); await drain(); await expect('kohle_halle', 'N02: Kohle Halle');
  await go('gemeinschaftsraum', 14, 4, 'up'); await key('Enter', 1, 150); await drain(); await expect('kohle_gemein', 'N02: Kohle Gemeinschaftsraum');
  // Diego: Spur der laufenden Nebenaufgabe hat Vorrang vor einem näheren Glutsplitter
  await go('vorhalle', 9, 7, 'down'); await key('x'); await wait(1400);
  { const e = await ex(); if (e.ziele.join() !== 'kohle_vorhalle') errors.push('N02: Diego führt nicht zur Kohle, sondern zu ' + e.ziele.join()); }
  await go('vorhalle', 13, 8, 'left'); await secret('kohle_vorhalle'); await expect('kohle_vorhalle', 'N02: Kohle Vorhalle');
  await go('arkadengang', 6, 4, 'up'); await secret('schal'); await expect('oskar_schal', 'N02: Schal');
  await go('innenhof', 8, 13, 'up'); await npc('oskar'); await expect('oskar_fertig', 'N02: fertig');
  await shot('w3_schneemann');

  // N03 Idas Buch: Zimt durch drei Räume verfolgen
  await go('bibliothek', 9, 10, 'up'); await npc('ida'); await expect('ida_auftrag', 'N03: Auftrag');
  await go('treppenhaus', 5, 13, 'up'); await npc('kater'); await expect('zimt_1', 'N03: Zimt im Treppenhaus');
  await go('vorhalle', 5, 6, 'left'); await npc('kater'); await expect('zimt_2', 'N03: Zimt in der Vorhalle');
  await go('gemeinschaftsraum', 8, 9, 'up'); await npc('kater'); await expect('zimt_3', 'N03: Zimt im Gemeinschaftsraum');
  await go('gemeinschaftsraum', 3, 7, 'up'); await key('x'); await wait(1300);
  if (!(await st()).trail) errors.push('N03: Diego findet keine Spur zum Buch');
  await secret('ida_buch'); await expect('ida_buch', 'N03: Buch');
  const glut0 = (await ex()).glut;
  await go('bibliothek', 9, 10, 'up'); await npc('ida'); await expect('ida_fertig', 'N03: fertig');
  if ((await ex()).glut !== glut0 + 1) errors.push('N03: kein Glutsplitter');

  // N04 Finns Zimtsterne
  await go('gemeinschaftsraum', 4, 9, 'up'); await npc('finn'); await expect('finn_auftrag', 'N04: Auftrag');
  for (const [m, x, y, f] of [['bibliothek', 16, 7, 'stern_1'], ['treppenhaus', 13, 14, 'stern_2'], ['wendeltreppe', 9, 5, 'stern_3'], ['arkadengang', 15, 4, 'stern_4']]) {
    await go(m, x, y, 'up'); if (f === 'stern_1') await shot('w4_zimtstern'); await key('Enter', 1, 150); await drain(); await expect(f, 'N04: ' + f);
  }
  await go('innenhof', 3, 5, 'up'); await key('x'); await wait(1400); { const e = await ex(); if (e.ziele.join() !== 'stern_hof') errors.push('N04: Diego führt im Innenhof nicht zum Zimtstern (' + e.ziele.join() + ')'); } await secret('stern_hof'); await expect('stern_5', 'N04: stern_5');
  await go('gemeinschaftsraum', 14, 4, 'up'); await key('Enter', 1, 150); await drain(); await expect('finn_aufgetaut', 'N04: aufgetaut');
  await go('gemeinschaftsraum', 4, 9, 'up'); await npc('finn'); await expect('finn_fertig', 'N04: fertig');

  // Tagesschmuck Tag 1–4
  for (const [m, id] of [['kellergang', 'schmuck_fliese'], ['wendeltreppe', 'schmuck_stufe'], ['eulenstiege', 'schmuck_eule'], ['uhrenturm', 'schmuck_gloeckchen']]) { await go(m, 5, 5, 'down'); await secret(id); }
  const e2 = await ex();
  if (e2.schmuck !== 6) errors.push('Baumschmuck: ' + e2.schmuck + ' statt 6');
  await go('grosse_halle', 11, 13, 'right'); await wait(500); await shot('w5_baum');
  if (!(await ex()).objs.some(o => o.indexOf('baumschmuck') === 0)) errors.push('Kein Schmuck am Baum zu sehen');
  const s = await st();
  ['N_oskar', 'N_ida', 'N_finn'].forEach(q => { if (s.done.indexOf(q) < 0) errors.push(q + ' nicht abgeschlossen'); });
  await key('Escape'); await key('Enter'); await wait(250); await shot('w6_questlog'); await key('Escape');
  { const mk = (await ex()).marken; if (mk.join() !== 'lotte') errors.push('„!“ falsch in der Halle (nur Lotte, Q01 ist hier offen): ' + mk.join()); }
  await key('ArrowDown', 2); await key('Enter'); await wait(300); await shot('w7_lied'); await key('Escape');

  // Testsprung ohne „vorher=offen“: Türchen davor gelten als gespielt, kein erneuter Schmuck-Vortrag
  await page.goto(FILE + '?testtag=3'); await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(500);
  await key('ArrowRight'); await key('Enter'); await wait(500); await drain();
  { const s3 = await st(); if (s3.done.join() !== 'Q01,Q02' || !s3.flags.zauber_luxa || !s3.flags.erklaert_schmuck) errors.push('Testsprung Tag 3: Türchen 1–2 nicht als gespielt markiert (' + s3.done.join() + ')'); }
  // --- Teil 3: Tag 5–7 (S4) – Sternenuhr, Porträts, Spiegelsee, N05 (teilweise), N06, Haken 5–7 ---
  const tagEnde = async (haken) => {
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
  // Jeder Tag 5–7 startet unabhängig per Testsprung: frühere Türchen gelten dann als gespielt
  // (testSprung markiert sie, kalender bleibt aber auf dem Testtag stehen – kein Tagessprung innerhalb einer Sitzung).
  await startClean(5);
  if ((await tag()).tag !== 5) errors.push('Testsprung: Tag 5 erwartet');
  // Q05: erst das Bücherregal untersuchen (die Sternenuhr erscheint erst danach), Kakao, drei Sternkarten suchen,
  // UND Frieda um Starthilfe bitten (eigenständig zu erschließen: „etwas, das sich den ganzen Tag bewegt“)
  await go('gemeinschaftsraum', 3, 3, 'up'); await talk(); await expect('q05_regal', 'Q05: Bücherregal untersucht');
  await go('gemeinschaftsraum', 2, 9, 'up'); await talk(); await expect('q05_kakao', 'Q05: Kakao auf die Sternenuhr');
  await go('gemeinschaftsraum', 2, 3, 'left'); await sniffAndFind(); await expect('q05_karte_1', 'Q05: Sternkarte 1');
  await go('gemeinschaftsraum', 10, 7, 'right'); await sniffAndFind(); await expect('q05_karte_2', 'Q05: Sternkarte 2');
  // Dritte Karte liegt in Reichweite des Glutsplitter-Verstecks unter dem Sofa (andere Kachel!) – darf das nicht auslösen
  await go('gemeinschaftsraum', 14, 9, 'up'); await sniffAndFind(); await expect('q05_karte_3', 'Q05: Sternkarte 3 (nicht der Glutsplitter unter dem Sofa)');
  await go('gemeinschaftsraum', 2, 9, 'up'); await talk();
  if ((await st()).flags.q05_sternbilder) errors.push('Q05: Sternenuhr löst sich ohne Friedas Starthilfe');
  await go('gemeinschaftsraum', 17, 11, 'up'); await talk(); await expect('q05_frieda', 'Q05: Frieda gibt Starthilfe');
  await go('gemeinschaftsraum', 2, 9, 'up'); await talk(); await expect('q05_sternbilder', 'Q05: Sternbilder gelöst');
  if ((await st()).done.indexOf('Q05') < 0) errors.push('Q05 nicht abgeschlossen');
  // N05 startet erst jetzt (Belohnung für Frieda), dann die ersten vier Körner (teilweise – mehr kommen in späteren Updates)
  await go('gemeinschaftsraum', 17, 11, 'up'); await talk(); await expect('n05_start', 'N05: gestartet');
  await secret('korn_regal'); await expect('korn_1', 'N05: korn_1');
  await go('bibliothek', 5, 9, 'up'); await secret('korn_2'); await expect('korn_2', 'N05: korn_2');
  await go('vorhalle', 2, 7, 'up'); await secret('korn_3'); await expect('korn_3', 'N05: korn_3');
  await go('ahnengang', 7, 6, 'up'); await secret('korn_4'); await expect('korn_4', 'N05: korn_4');
  await go('gemeinschaftsraum', 17, 11, 'up'); await talk(); await expect('n05_trick_1', 'N05: Laufrad-Trick nach vier Körnern');
  await shot('w8_sternenuhr');
  await tagEnde('haken_5');
  await expect('gesehen_haken_5', 'Haken 5 nicht als gesehen gemerkt');

  // Q06: Treppenhaus → Ahnengang → Porträtgalerie, drei Halbsätze, dann die Reihenfolge ordnen
  // (eigener Testsprung: Tag 5 gilt jetzt als gespielt, Tag 6 ist frisch – Flammula also noch nicht gelernt)
  await startClean(6);
  if ((await tag()).tag !== 6) errors.push('Testsprung: Tag 6 erwartet');
  if ((await st()).flags.zauber_flammula) errors.push('Flammula ist vor Q06 schon bekannt');
  await go('treppenhaus', 1, 12, 'right'); await walk(0, 12);
  if ((await st()).map !== 'ahnengang') errors.push('Q06: Weg in den Ahnengang klappt nicht (' + (await st()).map + ')');
  await walk(0, 5);
  if ((await st()).map !== 'portraetgalerie') errors.push('Q06: Weg in die Porträtgalerie klappt nicht (' + (await st()).map + ')');
  await shot('w9_galerie');
  await go('portraetgalerie', 3, 3, 'up'); await key('Enter', 1, 150); await drain(); await riddle('Q06: Bogenstein'); await drain(); await expect('q06_bogenstein', 'Q06: Bogenstein');
  await go('portraetgalerie', 7, 3, 'up'); await key('Enter', 1, 150); await drain(); await riddle('Q06: Rosalind'); await drain(); await expect('q06_rosalind', 'Q06: Rosalind');
  await go('portraetgalerie', 11, 3, 'up'); await key('Enter', 1, 150); await drain(); await riddle('Q06: Ottokar'); await drain(); await expect('q06_ottokar', 'Q06: Ottokar');
  await go('portraetgalerie', 3, 3, 'up'); await key('Enter', 1, 200); await drain();
  if (!(await page.evaluate(() => window.__frage()))) errors.push('Q06: Ordnen-Rätsel startet nicht');
  for (const id of ['bogenstein', 'rosalind', 'ottokar']) {
    const rest = await page.evaluate(() => window.__ordnenRest());
    const idx = rest ? rest.indexOf(id) : -1;
    if (idx < 0) { errors.push('Q06: „' + id + '“ fehlt in der Auswahl'); break; }
    await key('ArrowDown', idx); await key('Enter', 1, 250);
  }
  await drain(); await drain();
  await expect('q06_ordnung', 'Q06: Reihenfolge gelöst');
  await expect('zauber_flammula', 'Q06: Flammula gelernt');
  if ((await st()).done.indexOf('Q06') < 0) errors.push('Q06 nicht abgeschlossen');
  // N06: drei Geschenke finden und abgeben
  await go('gemeinschaftsraum', 16, 9, 'up'); await secret('n06_kissen'); await expect('n06_kissen_gefunden', 'N06: Kissen gefunden');
  await go('bibliothek', 14, 9, 'up'); await secret('n06_spiegel'); await expect('n06_spiegel_gefunden', 'N06: Spiegel gefunden');
  await go('uhrenturm', 12, 9, 'up'); await secret('n06_bleistift'); await expect('n06_bleistift_gefunden', 'N06: Bleistift gefunden');
  await go('portraetgalerie', 11, 3, 'up'); await key('Enter', 1, 150); await drain(); await expect('n06_ottokar_dank', 'N06: Ottokar bedankt sich');
  await go('portraetgalerie', 7, 3, 'up'); await key('Enter', 1, 150); await drain(); await expect('n06_rosalind_dank', 'N06: Rosalind bedankt sich');
  await go('portraetgalerie', 3, 3, 'up'); await key('Enter', 1, 150); await drain(); await expect('n06_bogenstein_dank', 'N06: Bogenstein bedankt sich');
  if ((await st()).done.indexOf('N06') < 0) errors.push('N06 nicht abgeschlossen');
  await go('portraetgalerie', 12, 8, 'up'); await secret('schmuck_6');
  await go('portraetgalerie', 3, 8, 'up'); await secret('geheimgang_galerie');
  // Nikolaus-Geschenkkiste am Baum: wirklich zu Fuß erreichbar, Minispiel startet, Abbruch geht zurück ins Spiel
  await go('grosse_halle', 11, 14, 'up'); await key('Enter', 1, 200); await drain();
  if ((await page.evaluate(() => window.__mini() || {})).type !== 'tetris') errors.push('Nikolaus-Kiste: Minispiel startet nicht');
  await key('Escape', 1, 200); await drain();
  if ((await st()).mode !== 'play') errors.push('Nikolaus-Kiste: Abbruch kehrt nicht ins Spiel zurück');
  await tagEnde('haken_6');
  await expect('gesehen_haken_6', 'Haken 6 nicht als gesehen gemerkt');
  { const rb6 = (await ex()).rueck; if (rb6.indexOf('haken_5') < 0) errors.push('Rückblick fehlt am Ende von Tag 6: haken_5'); }

  // Q07: Innenhof → Seeweg → Spiegelsee (Kampf gegen den Frostwicht-Wächter) → Wildhüterhütte (Moosbrunn, Mailo)
  // (eigener Testsprung: Tag 5–6 gelten als gespielt, Flammula ist dadurch schon gelernt)
  await startClean(7);
  if ((await tag()).tag !== 7) errors.push('Testsprung: Tag 7 erwartet');
  if (!(await st()).flags.zauber_flammula) errors.push('Flammula sollte nach Testsprung 7 schon gelernt sein');
  await go('innenhof', 10, 14, 'down'); await walk(10, 15);
  if ((await st()).map !== 'seeweg') errors.push('Q07: Weg zum Seeweg klappt nicht (' + (await st()).map + ')');
  await walk(5, 7);
  if ((await st()).map !== 'spiegelsee') errors.push('Q07: Weg zum Spiegelsee klappt nicht (' + (await st()).map + ')');
  await shot('w10_spiegelsee');
  await walk(6, 5); await page.evaluate(d => window.__face(d), 'down');
  await key('Enter', 1, 200); for (let i = 0; i < 20 && (await st()).mode !== 'kampf'; i++) await key('Enter', 1, 150);
  if ((await st()).mode !== 'kampf') errors.push('Q07: Kampf gegen den Frostwicht-Wächter startet nicht');
  else { await page.evaluate(() => window.__kampfEnde('sieg')); await drain(); if ((await st()).mode === 'stufe') await key('Enter', 1, 300); await drain(); }
  await expect('q07_kampf', 'Q07: Frostwicht-Wächter besiegt');
  await expect('q07_mailo_ankunft', 'Q07: Mailo kommt an, Diego und Mailo begrüßen sich');
  await walk(6, 2);
  if ((await st()).map !== 'seeweg') errors.push('Q07: Rückweg zum Seeweg klappt nicht (' + (await st()).map + ')');
  await walk(11, 5);
  if ((await st()).map !== 'wildhuetterhuette') errors.push('Q07: Weg zur Wildhüterhütte klappt nicht (' + (await st()).map + ')');
  await shot('w11_huette');
  await npc('moosbrunn'); await expect('q07_mailo', 'Q07: Moosbrunn und Mailo getroffen');
  await go('wildhuetterhuette', 9, 5, 'up'); await key('Enter', 1, 150); await drain(); await expect('q07_tuch', 'Q07: Tuch über der Werkbank');
  if ((await st()).done.indexOf('Q07') < 0) errors.push('Q07 nicht abgeschlossen');
  await go('wildhuetterhuette', 10, 2, 'up'); await secret('glut_huette');
  // Beide Professoren mit dem Kakao von Moosbrunn auftauen (die beiden Eisblöcke bleiben bis dahin eingefroren)
  await go('spiegelsee', 4, 5, 'up'); await key('Enter', 1, 200); await drain();
  await expect('q07_tau_sternwald', 'Q07: Direktorin Sternwald nicht aufgetaut');
  await go('spiegelsee', 10, 5, 'up'); await key('Enter', 1, 200); await drain();
  await expect('q07_tau_wurzelgruen', 'Q07: Professor Wurzelgrün nicht aufgetaut');
  await expect('q07_such_offen', 'Q07: Mailos Suchspur-Szene (Diego und Mailo schnüffeln) nicht ausgelöst');
  // phoenixzeichen ist zauberversiegelt: __secret() öffnet das Zaubermenü direkt, also kein führendes Enter wie bei cast()
  const glutVor = (await ex()).glut;
  if (!(await page.evaluate(i => window.__secret(i), 'phoenixzeichen'))) errors.push('Geheimnis phoenixzeichen nicht findbar');
  if ((await st()).mode !== 'zauber') errors.push('Zaubermenü öffnet sich nicht bei phoenixzeichen');
  else { await page.evaluate(n => window.__pickSpell(n), 'flammula'); await key('Enter', 1, 200); }
  await drain();
  if ((await ex()).glut <= glutVor) errors.push('Glutsplitter (See) nach Flammula-Fund nicht erhalten');
  await tagEnde('haken_7');
  await expect('gesehen_haken_7', 'Haken 7 nicht als gesehen gemerkt');
  // Rückblicke: frühere Haken (schon vergangene Türchen) und der eben gesehene stehen zur Auswahl
  { const rb7 = (await ex()).rueck; ['haken_0', 'tor_1', 'haken_1', 'haken_2', 'haken_3', 'haken_4', 'haken_5', 'haken_6', 'haken_7'].forEach(h => { if (rb7.indexOf(h) < 0) errors.push('Rückblick fehlt am Ende von Tag 7: ' + h); }); }

  await browser.close();
  if (errors.length) { console.error('WOCHE-1-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Woche-1-Test ok: Phönixlied am Abend, Haken 1–7, Rückblicke, Kerze 4, Nebenaufgaben N02–N06, Tagesschmuck, Q05–Q07, keine Konsolenfehler.');
})().catch(e => { console.error(e); process.exit(1); });
