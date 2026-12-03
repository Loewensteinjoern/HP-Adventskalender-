// Rauchtest: Mini-Ereignis Tag 2 – zwei Schneetrolle brechen durchs Haupttor in die Vorhalle.
// Aufruf: node tests/smoke_tag2_troll.js
'use strict';
const path = require('path');
const { chromium } = require('playwright');
const FILE = 'file://' + path.join(__dirname, '..', 'docs', 'index.html');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  const wait = ms => page.waitForTimeout(ms);
  const key = async (k, n = 1, w = 110) => { for (let i = 0; i < n; i++) { await page.keyboard.down(k); await wait(35); await page.keyboard.up(k); await wait(w); } };
  const st = () => page.evaluate(() => window.__wp());
  const busy = s => s.dialog || s.mode === 'szene';
  const drain = async () => { for (let i = 0; i < 200; i++) { const s = await st(); if (!busy(s)) { await wait(250); if (!busy(await st())) return; } await key('Enter', 1, 80); } };
  const go = (m, x, y, d) => page.evaluate(a => window.__go(...a), [m, x, y, d]);
  const flags = o => page.evaluate(f => window.__flags(f), o);
  const objs = () => page.evaluate(() => window.__extra().objs);
  // Echter Türdurchgang Große Halle → Vorhalle (nur so prüft das Spiel "welt.auto" beim Betreten)
  const durchTuer = async () => { await go('grosse_halle', 11, 14, 'down'); await wait(250); await key('ArrowDown', 1, 900); await drain(); };

  await page.goto(FILE + '?testtag=2&vorher=offen'); await wait(500);
  await key('ArrowRight'); await key('Enter'); await wait(500); await drain(); await wait(300); await drain();

  // Ohne Luxa: kein Auftritt der Trolle
  await durchTuer();
  if ((await st()).map !== 'vorhalle' || (await st()).flags.tag2_troll_da) errors.push('Ohne Luxa dürfen die Trolle noch nicht auftauchen');
  if ((await objs()).some(o => o.indexOf('schneetroll_duo') === 0)) errors.push('Trolle stehen schon vor Luxa in der Vorhalle');

  // Luxa lernen (wie in Q02), dann erneut durch die Tür in die Vorhalle
  await flags({ zauber_luxa: true });
  await go('grosse_halle', 11, 14, 'up'); await wait(200);
  await durchTuer();
  const s1 = await st();
  if (!s1.flags.tag2_troll_da) errors.push('Szene "tag2_trolle" ist beim Betreten der Vorhalle nicht gestartet');
  if (!(await objs()).some(o => o.indexOf('schneetroll_duo') === 0)) errors.push('Die beiden Schneetrolle stehen nach der Szene nicht in der Vorhalle');

  // Erneutes Betreten darf die Szene nicht noch einmal auslösen
  await go('grosse_halle', 11, 14, 'up'); await wait(200);
  await durchTuer();
  if ((await st()).mode === 'szene') errors.push('Szene "tag2_trolle" läuft ein zweites Mal');

  // Gegen die Wache laufen löst den Kampf aus (bump)
  await page.evaluate(() => window.__pos(7, 7, 'up'));
  await key('ArrowUp', 1, 300); await drain();
  const kampf1 = await page.evaluate(() => window.__kampf());
  if (!kampf1 || kampf1.gegner.length !== 2 || kampf1.gegner.some(g => g.id !== 'schneetroll')) errors.push('Der Rempler gegen die Trolle startet keinen Kampf mit zwei Schneetrollen');

  // Sieg erzwingen und die Folgen prüfen (Dialog, Flag, Abspann-Szene, Wache verschwindet)
  await page.evaluate(() => window.__kampfEnde('sieg')); await wait(300); await drain();
  const s2 = await st();
  if (!s2.flags.tag2_troll_sieg) errors.push('Nach dem Sieg fehlt das Flag tag2_troll_sieg');
  if ((await objs()).some(o => o.indexOf('schneetroll_duo') === 0)) errors.push('Die Trolle blockieren nach dem Sieg immer noch den Weg');

  if (errors.length) { console.error('Fehler im Tag-2-Trolle-Test:\n' + errors.join('\n')); process.exit(1); }
  console.log('Tag-2-Trolle-Test ok: Szene nur mit Luxa, nicht doppelt, Kampf mit zwei Schneetrollen, Sieg räumt den Weg frei, keine Konsolenfehler.');
  await browser.close();
})();
