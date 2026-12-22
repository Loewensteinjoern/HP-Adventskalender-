// Rauchtest im Headless-Browser: startet das Spiel, spielt ein paar Schritte, sammelt Konsolenfehler.
// Aufruf: node tests/smoke.js [ordner-für-bilder]
'use strict';
const path = require('path');
const { chromium } = require('playwright');

const FILE = 'file://' + path.join(__dirname, '..', 'docs', 'index.html');
const SHOTS = process.argv[2] || null;

async function run() {
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true });
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  const key = async (k, n = 1, wait = 120) => { for (let i = 0; i < n; i++) { await page.keyboard.down(k); await page.waitForTimeout(40); await page.keyboard.up(k); await page.waitForTimeout(wait); } };
  const hold = async (k, ms) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); await page.waitForTimeout(150); };
  const shot = async name => { if (SHOTS) await page.locator('#c').screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const state = () => page.evaluate(() => window.__wp && window.__wp());
  // A drücken und Dialog bis zum Ende weiterklicken
  const talk = async (first = true) => {
    if (first) await key('Enter', 1, 150);
    for (let i = 0; i < 60 && (await state()).dialog; i++) await key('Enter', 1, 90);
  };

  // 1) Testtag 1: Testsprung (Prolog übersprungen), Morgen am Kamin, Q01 bis Jörn
  await page.goto(FILE + '?testtag=1');
  await page.waitForTimeout(600);
  await shot('01_titel');
  await key('ArrowRight'); await key('Enter');   // Test: Tag 1
  await page.waitForTimeout(1500);
  await shot('02_morgen');
  for (let i = 0; i < 120; i++) { const z = await state(); if (!z.dialog && z.mode !== 'szene') { await page.waitForTimeout(300); const z2 = await state(); if (!z2.dialog && z2.mode !== 'szene') break; } await key('Enter', 1, 90); }
  await page.waitForTimeout(400);
  await shot('03_raum');
  let s = await state();
  if (!s.followers.some(f => f.char === 'diego')) errors.push('Diego ist nach dem Testsprung nicht dabei');
  if (!s.flags.start_Q01) errors.push('Q01 wurde nach dem Morgen nicht gestartet');
  await key('x');                     // schnüffeln
  await page.waitForTimeout(1500);
  await shot('04_schnueffeln');
  s = await state();
  if (!s.trail) errors.push('Keine Pfotenspur nach dem Schnüffeln');
  // zur Feder: Charly steht auf (13,4); Ziel (15,3) vom Feld (16,3) aus nach links
  await key('ArrowDown', 1, 250); await key('ArrowRight', 3, 250); await key('ArrowUp', 2, 250); await key('ArrowLeft', 1, 250);
  await talk();
  s = await state();
  if (!s.flags.q01_daune) errors.push('Daune am Kamin nicht gefunden, Position ' + JSON.stringify(s.pos));
  // Jörn ansprechen: er steht direkt hinter Charly
  const j = s.followers.find(f => f.char === 'joern');
  const dir = j.x > s.pos.x ? 'ArrowRight' : j.x < s.pos.x ? 'ArrowLeft' : j.y > s.pos.y ? 'ArrowDown' : 'ArrowUp';
  await page.evaluate(d => window.__face(d), dir.replace('Arrow', '').toLowerCase());
  await talk();
  s = await state();
  if (s.mode !== 'play') errors.push('Jörn-Gespräch hängt');
  await shot('05_nach_joern');
  // Menü und Questlog
  await key('Escape'); await page.waitForTimeout(200); await shot('06_menue');
  await key('Enter'); await page.waitForTimeout(200); await shot('07_questlog');
  await key('x'); await key('ArrowDown'); await key('Enter'); await page.waitForTimeout(300); await shot('08_karte');
  await key('x'); await key('ArrowDown'); await key('Enter'); await page.waitForTimeout(200); await shot('08_lied');
  await key('x'); await key('x');
  // Durch die Tür in den Kellergang
  await page.evaluate(() => window.__teleport(17, 3, 'up'));
  await hold('ArrowUp', 300); await page.waitForTimeout(900);
  s = await state();
  if (s.map !== 'kellergang') errors.push('Kartenwechsel in den Kellergang hat nicht geklappt');
  await shot('09_kellergang');
  await page.reload(); await page.waitForTimeout(600);
  s = await state();
  if (!s.hasSave) errors.push('Spielstand nach Neuladen nicht vorhanden');

  // 2) Echter Modus vor dem 1.12. darf den Testspeicher nicht berühren
  const keys = await page.evaluate(() => Object.keys(localStorage));
  if (keys.indexOf('winterphoenix_save') >= 0) errors.push('Testmodus hat den echten Spielstand angelegt');
  await page.goto(FILE + '?testtag=0'); await page.waitForTimeout(500);
  await shot('10_titel_vorher');

  // Musik spielt wirklich: nach einer Berührung läuft das Titelstück als vorberechnete Schleife
  await page.goto(FILE + '?testtag=1'); await page.waitForTimeout(300);
  await page.mouse.click(600, 400); await page.waitForTimeout(2500);
  const au = await page.evaluate(() => window.__audio());
  if (au.song !== 'titel') errors.push('Titelmusik läuft nicht: ' + JSON.stringify(au));
  if (au.rate < 44000) errors.push('Falsche Abtastrate: ' + au.rate);
  console.log('  Ton: ' + JSON.stringify(au));

  // Ton hängt (wie auf dem iPad beobachtet): Wächter merkt es, ein Tippen legt die Ausgabe neu an
  await page.evaluate(() => window.__probeInstall());
  await page.evaluate(() => window.__breakAudio());
  await page.waitForTimeout(3500);
  await page.mouse.click(600, 400); await page.waitForTimeout(2500);
  const au2 = await page.evaluate(() => window.__audio());
  if (au2.song !== 'titel' || au2.state !== 'running' || au2.neu !== true) errors.push('Ton erholt sich nicht: ' + JSON.stringify(au2));
  console.log('  Ton nach Neuanlage: ' + JSON.stringify(au2));

  // Musik: nicht übersteuert, keine Knackser, hörbar
  await page.goto(FILE + '?testtag=1'); await page.waitForTimeout(300);
  for (const song of ['kamin', 'titel', 'flur', 'schloss', 'halle', 'hof', 'turm', 'kampf', 'frost', 'dorf', 'heiligtum', 'finale', 'glutball']) {
    const r = await page.evaluate(n => window.__audioCheck(n), song);
    if (r.peak > 0.95) errors.push('Musik ' + song + ' übersteuert (Spitze ' + r.peak.toFixed(2) + ')');
    if (r.jump > 0.08) errors.push('Musik ' + song + ' knackt (Sprung ' + r.jump.toFixed(3) + ')');
    if (r.rms < 0.02) errors.push('Musik ' + song + ' zu leise (' + r.rms.toFixed(3) + ')');
    console.log('  Musik ' + song + ': Spitze ' + r.peak.toFixed(2) + ', Sprung ' + r.jump.toFixed(3) + ', Pegel ' + r.rms.toFixed(3));
  }

  // 3) iPhone quer und hoch
  const ph = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true });
  ph.on('pageerror', e => errors.push('iPhone: ' + e));
  await ph.goto(FILE + '?testtag=1'); await ph.waitForTimeout(500);
  if (SHOTS) await ph.screenshot({ path: path.join(SHOTS, '11_iphone_quer.png') });
  await ph.setViewportSize({ width: 390, height: 844 }); await ph.waitForTimeout(400);
  if (SHOTS) await ph.screenshot({ path: path.join(SHOTS, '12_iphone_hoch.png') });
  if (SHOTS) { await page.goto(FILE + '?testtag=1'); await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOTS, '00_ipad_ganz.png') }); }

  await browser.close();
  if (errors.length) { console.error('RAUCHTEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Rauchtest ok: keine Konsolenfehler, Q01-Anfang, Schnüffeln, Kartenwechsel und Speichern funktionieren.');
}
run().catch(e => { console.error(e); process.exit(1); });
