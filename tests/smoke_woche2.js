// Rauchtest S5: Woche 2 Start (Tag 8–10) – Q08 Die Winterrose, Q09 Die Kreidekrone,
// Q10 Die Eulenbotschaft, N08 Pimpernells verlorene Federn.
// Aufruf: node tests/smoke_woche2.js [ordner-für-bilder]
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

  // --- Tag 8: Q08 Die Winterrose (Gewächshaus-Garten + Wärmekammer) ---
  await startClean(8);
  if ((await tag()).tag !== 8) errors.push('Testsprung: Tag 8 erwartet');
  if ((await st()).flags.zauber_advoco) errors.push('Advoco ist vor Q08 schon bekannt');
  await expect('q08_auftakt', 'Q08: Mailo stürmt zu Beginn des Tages herein');
  if ((await st()).followers.some(f => f.char === 'mailo')) errors.push('Q08: Mailo läuft hinterher statt vorweg');
  // Mailo führt wie Wurzelgrün im Prolog: läuft vor, wartet vor der richtigen Tür, Charly folgt ihm zu Fuß durch jede Tür
  for (const raum of ['gemeinschaftsraum', 'kellergang', 'schlosskern', 'arkadengang', 'innenhof', 'glashausgang']) {
    let t = null;
    for (let i = 0; i < 80; i++) { t = await page.evaluate(() => window.__tour()); if (t.guide && t.guide.tuer && t.guide.rest === 0 && !t.guide.moving) break; await wait(150); }
    const s = await st();
    if (s.map !== raum) { errors.push('Q08-Führung: erwartet ' + raum + ', Charly ist in ' + s.map); break; }
    if (!t.guide || !t.guide.tuer) { errors.push('Q08-Führung: Mailo wartet in ' + raum + ' nicht vor einer Tür'); break; }
    if (raum === 'kellergang') await shot('w11_mailo_fuehrt');
    await walk(t.guide.tuer.x, t.guide.tuer.y);
  }
  if ((await st()).map !== 'gewaechshaus') errors.push('Q08: Mailo führt nicht bis ins Gewächshaus (' + (await st()).map + ')');
  await drain();   // Ankunftsszene: Mailo rennt zu Wurzelgrün und kommt dann mit
  await shot('w13_gewaechshaus');
  await expect('q08_ankunft', 'Q08: Ankunftsszene bei Wurzelgrün spielt nicht');
  if (!(await st()).followers.some(f => f.char === 'mailo')) errors.push('Q08: Mailo begleitet Charly nach der Ankunft nicht');
  if ((await page.evaluate(() => window.__tour())).guide) errors.push('Q08: Mailo führt nach der Ankunft immer noch');
  await go('glashausgang', 2, 2, 'down'); await shot('w12_glashausgang');
  await go('gewaechshaus', 6, 5, 'right');
  await npc('wurzelgruen'); await expect('zauber_advoco', 'Q08: Advoco bei Wurzelgrün gelernt');
  await npc('wurzelgruen');   // Hinweis auf die Wärmekammer
  await go('gewaechshaus', 12, 5, 'right'); await walk(13, 5);
  if ((await st()).map !== 'gewaechshaus_kammer') errors.push('Q08: Weg in die Wärmekammer klappt nicht (' + (await st()).map + ')');
  await shot('w13b_waermekammer');
  await go('gewaechshaus_kammer', 2, 2, 'up'); await cast('advoco'); await drain(); await expect('q08_waermestein', 'Q08: Wärmestein gerufen');
  await go('gewaechshaus_kammer', 7, 2, 'up'); await cast('advoco'); await drain(); await expect('q08_mondmoos', 'Q08: Mondmoos gerufen');
  await go('gewaechshaus_kammer', 4, 7, 'up'); await talk(); await expect('q08_schreck', 'Q08: erste Blüte aufgetaut, Wurzelgrün erschrickt');
  // Blüten-Lauf wie der Dino-Lauf: echte Tasten, gespielt von einem Mitspieler im Browser (springt mit Enter, hält x zum Ducken).
  // Beim ersten Hindernis tut er absichtlich nichts: dann muss der Durchgang von vorn beginnen.
  await npc('wurzelgruen');   // Erklärung, danach startet das Minispiel
  if (((await page.evaluate(() => window.__mini())) || {}).type !== 'lauf') errors.push('Q08: Blüten-Lauf startet nicht');
  await page.evaluate(() => {
    const down = k => window.dispatchEvent(new KeyboardEvent('keydown', { key: k })), up = k => window.dispatchEvent(new KeyboardEvent('keyup', { key: k }));
    let duck = false, sprungT = 0; window.__botSchlaf = true; window.__botLog = { fehl: 0, sprung: 0, duck: 0, maxHoehe: 0, runden: 0 };
    const tick = () => {
      const m = window.__mini();
      if (!m || m.type !== 'lauf') { if (duck) up('x'); return; }
      const B = window.__botLog;
      if (m.phase === 'lauf' && !window.__botSchlaf) {
        const S = m.lauf.S, st = m.lauf.strecke, lead = 0.12 * S.tempo, o = st.hind.find(h => h.x + h.w > S.x);
        let willDucken = false; B.maxHoehe = Math.max(B.maxHoehe, S.hoehe); if (S.duck) B.duck++;
        if (o) {
          const ab = o.x - (S.x + (S.duck ? 22 : 16));
          if (o.y > 0) willDucken = ab <= lead + 6;
          else if (S.boden && ab <= lead && performance.now() > sprungT) { down('Enter'); setTimeout(() => up('Enter'), 40); sprungT = performance.now() + 250; B.sprung++; }
        }
        if (willDucken !== duck) { (willDucken ? down : up)('x'); duck = willDucken; }
      } else {
        if (duck) { up('x'); duck = false; }
        if (m.phase === 'fail') { window.__botSchlaf = false; B.fehl = m.lauf.fehl; }
        if (m.phase === 'ok') B.runden = m.round + 1;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  let geduckt = false, gesprungen = false;
  for (let i = 0; i < 1800; i++) {
    const m = await page.evaluate(() => window.__mini());
    if (!m || m.type !== 'lauf') break;
    const S = m.lauf.S;
    if (m.phase === 'lauf' && S.duck && !geduckt && m.round === 1) { geduckt = true; await shot('w14_lauf_ducken'); }
    if (m.phase === 'lauf' && S.hoehe > 45 && !gesprungen && m.round === 1) { gesprungen = true; await shot('w14_lauf_springen'); }
    await wait(100);
  }
  const bot = await page.evaluate(() => window.__botLog);
  if (bot.fehl < 1) errors.push('Q08: Berührung eines Hindernisses startet den Durchgang nicht neu');
  if (!(bot.maxHoehe > 60 && bot.duck > 0 && bot.sprung >= 30)) errors.push('Q08: Springen/Ducken im Blüten-Lauf wirkt nicht (' + JSON.stringify(bot) + ')');
  if ((await page.evaluate(() => window.__mini()))) errors.push('Q08: Blüten-Lauf endet nicht');
  await drain();
  await expect('q08_lauf', 'Q08: Blüten-Lauf durch den Schnee geschafft');
  if ((await st()).done.indexOf('Q08') < 0) errors.push('Q08 nicht abgeschlossen');
  await go('glashausgang', 2, 2, 'down'); await secret('glut_glashausgang'); await secret('geheim_glashausgang');
  await go('gewaechshaus', 5, 5, 'down'); await secret('schmuck_8'); await secret('glut_gewaechshaus');
  await go('gewaechshaus_kammer', 2, 7, 'down'); await secret('frost_kammer'); await secret('mondstaub_kammer');
  // Zurück im Gemeinschaftsraum bleibt Mailo dabei, solange Charly weiterspielt …
  await go('gemeinschaftsraum', 14, 4, 'up'); await page.evaluate(() => window.__next()); await drain();
  if (!(await st()).followers.some(f => f.char === 'mailo') || (await st()).flags.q08_mailo_bleibt) errors.push('Q08: Mailo geht schon vor dem Tagesende ins Körbchen');
  // … und rollt sich erst beim Tagesende mit Diego im Körbchen zusammen (und bleibt dort)
  await tagEnde('haken_8');
  await expect('q08_mailo_bleibt', 'Q08: Mailo rollt sich zum Tagesende zu Diego ins Körbchen');
  if ((await st()).followers.some(f => f.char === 'mailo')) errors.push('Q08: Mailo bleibt nach der Nacht Begleiter statt im Körbchen');
  if ((await st()).followers.some(f => f.pose)) errors.push('Q08: Diego liegt nach der Nacht noch im Körbchen, obwohl Charly weiterspielt');
  if ((await st()).map === 'gemeinschaftsraum') {
    const korb = (await page.evaluate(() => window.__npcInfo())).find(n => n.char === 'mailo');
    if (!korb || korb.pose !== 'schlaf') errors.push('Q08: Mailo liegt nach der Nacht nicht schlafend im Körbchen');
    await shot('w14b_mailo_koerbchen');
  }
  await expect('gesehen_haken_8', 'Haken 8 nicht als gesehen gemerkt');

  // --- Tag 9: Q09 Die Kreidekrone (Ostflügelgang + Klassenzimmer) ---
  await startClean(9);
  if ((await tag()).tag !== 9) errors.push('Testsprung: Tag 9 erwartet');
  if ((await st()).flags.zauber_levitas) errors.push('Levitas ist vor Q09 schon bekannt');
  await go('schlosskern', 7, 13, 'up'); await talk(); await expect('q09_knarz', 'Q09: Knarz erzählt von den Sägespänen');
  // Echter Weg: Eulenturm → Ostflügelgang (neuer Übergangsraum) → Klassenzimmer
  await go('eulenturm', 9, 6, 'right'); await walk(11, 6);
  if ((await st()).map !== 'ostfluegelgang') errors.push('Q09: Weg zum Ostflügelgang klappt nicht (' + (await st()).map + ')');
  await shot('w15_ostfluegelgang');
  await npc('federleicht'); await expect('zauber_levitas', 'Q09: Levitas bei Federleicht gelernt');
  await go('ostfluegelgang', 3, 3, 'right'); await cast('levitas'); await drain(); await expect('q09_fallen_weg', 'Q09: Eiszapfen weggeschwebt');
  await walk(8, 3);
  if ((await st()).map !== 'wasserbecken') errors.push('Q09: Weg ins Wasserbecken klappt nicht (' + (await st()).map + ')');
  await shot('w15b_wasserbecken');
  // Schollenweg wie Crossy Road: echte Tasten (Steuerkreuz), gespielt von einem Mitspieler im Browser,
  // der je Reihe die nächste freie Scholle sucht und mit dem Steuerkreuz dorthin hüpft.
  await go('wasserbecken', 3, 3, 'right'); await key('Enter', 1, 150); await drain();
  if (((await page.evaluate(() => window.__mini())) || {}).type !== 'schollen') errors.push('Q09: Schollenweg startet nicht');
  await page.evaluate(() => {
    const down = k => window.dispatchEvent(new KeyboardEvent('keydown', { key: k })), up = k => window.dispatchEvent(new KeyboardEvent('keyup', { key: k }));
    window.__schollenLog = { fehl: 0, maxRow: 0 };
    let cd = 0;
    const tick = () => {
      const m = window.__mini();
      if (!m || m.type !== 'schollen') return;
      const B = window.__schollenLog, S = m.schollen;
      B.fehl = S.fehl; B.maxRow = Math.max(B.maxRow, S.row); B.lanes = S.lanes;
      cd--;
      if (cd <= 0 && m.phase === 'spiel') {
        const frei = S.frei, col = Math.round(S.x); let k = null;
        if (!S.istScholle || !frei || frei[col]) k = 'ArrowUp';
        else for (let d = 1; d < frei.length && !k; d++) {
          if (col + d < frei.length && frei[col + d]) k = 'ArrowRight';
          else if (col - d >= 0 && frei[col - d]) k = 'ArrowLeft';
        }
        if (k) { down(k); setTimeout(() => up(k), 40); cd = 13; }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  for (let i = 0; i < 2600; i++) { const m = await page.evaluate(() => window.__mini()); if (!m || m.type !== 'schollen') break; await wait(80); }
  const schollenBotLog = await page.evaluate(() => window.__schollenLog);
  if (!(schollenBotLog.maxRow >= 6)) errors.push('Q09: Schollenweg kommt kaum vom Ufer weg (' + JSON.stringify(schollenBotLog) + ')');
  if ((await page.evaluate(() => window.__mini()))) errors.push('Q09: Schollenweg endet nicht');
  await drain();
  await expect('q09_wasserbecken', 'Q09: Schollenweg übers Wasserbecken geschafft');
  await walk(8, 3);
  if ((await st()).map !== 'klassenzimmer') errors.push('Q09: Weg ins Klassenzimmer klappt nicht (' + (await st()).map + ')');
  await shot('w16_klassenzimmer');
  await go('klassenzimmer', 3, 1, 'right'); await key('Enter', 1, 150); await drain();
  for (let r = 0; r < 6; r++) {
    let m = null;
    for (let i = 0; i < 30; i++) { m = await page.evaluate(() => window.__mini()); if (m && m.round === r && m.phase === 'frage') break; await wait(150); }
    if (!m || m.type !== 'uhr') { errors.push('Q09: Tafel-Rätsel nicht gestartet'); break; }
    for (let i = 0; i < 12 && (await page.evaluate(() => window.__mini())).hour !== m.ziel; i++) await key('ArrowRight', 1, 90);
    await key('Enter', 1, 200); await wait(1900);
  }
  await drain(); await drain(); await expect('q09_tafel', 'Q09: Tafel-Rätsel gelöst'); await shot('w17_tafel');
  if ((await st()).done.indexOf('Q09') < 0) errors.push('Q09 nicht abgeschlossen');
  await go('ostfluegelgang', 4, 2, 'down'); await secret('geheim_ostfluegel'); await secret('glut_ostfluegel');
  await go('wasserbecken', 2, 2, 'down'); await secret('geheim_wasserbecken'); await secret('glut_wasserbecken');
  await go('klassenzimmer', 5, 5, 'down'); await secret('schmuck_9'); await secret('glut_klassenzimmer');
  await tagEnde('haken_9');
  await expect('gesehen_haken_9', 'Haken 9 nicht als gesehen gemerkt');

  // --- Tag 10: Q10 Die Eulenbotschaft + N08 Pimpernells verlorene Federn ---
  await startClean(10);
  if ((await tag()).tag !== 10) errors.push('Testsprung: Tag 10 erwartet');
  if (!(await st()).flags.zauber_levitas) errors.push('Levitas sollte nach Testsprung 10 schon gelernt sein');
  if (!(await st()).flags.zauber_restauro) errors.push('Restauro sollte nach Testsprung 10 schon gelernt sein');
  await page.evaluate(() => window.__kampfChance(0));

  // Q10 zu Fuß: von Raum zu Raum durch die echten Türen (kürzester Weg über die Türen der Karten)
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
    errors.push('Q10: Weg nach ' + ziel + ' klappt nicht (' + (await st()).map + ')'); return false;
  };
  const schnueffeln = async () => { await key('x', 1, 200); await wait(1100); return (await ex()).ziele; };
  const zaubern = async z => {
    // Der Hinweis kommt beim Herantreten; steht Charly schon da, öffnet A (Enter) ihn noch einmal
    for (let i = 0; i < 20 && (await st()).mode !== 'zauber'; i++) { const s = await st(); if (s.dialog || (i === 10 && s.mode === 'play')) await key('Enter', 1, 150); else await wait(100); }
    if ((await st()).mode !== 'zauber') { errors.push('Q10: Zaubermenü öffnet sich nicht (' + z + ')'); return; }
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

  // Vor Pimpernells Geschichte findet Diego noch keinen Splitter
  if ((await st()).map !== 'gemeinschaftsraum') errors.push('Q10: Tag beginnt nicht im Gemeinschaftsraum');
  if ((await schnueffeln()).indexOf('q10_rune_raum') >= 0) errors.push('Q10: Splitter schon vor Pimpernells Geschichte zu finden');
  await reise('eulenturm');
  if ((await ex()).marken.indexOf('pimpernell') < 0) errors.push('Q10: Pimpernell trägt kein goldenes „!“');
  await walk(5, 5); await key('ArrowUp', 1, 300); await talk();
  await expect('q10_erzaehlt', 'Q10: Pimpernell erzählt die Geschichte der Runensplitter');
  await shot('w18a_pimpernell_geschichte');

  // Ostflügel: stockdunkle Nische – erst falscher Zauber (Stelle bleibt offen), dann Luxa
  await reise('ostfluegelgang');
  if ((await schnueffeln()).indexOf('q10_rune_ost') < 0) errors.push('Q10: Diego wittert den Splitter im Ostflügel nicht');
  await walk(2, 3);
  if (!(await st()).dialog && (await st()).mode !== 'zauber') errors.push('Q10: An der dunklen Nische kommt kein Hinweis');
  await zaubern('flammula');
  if ((await st()).flags.q10_rune_ost) errors.push('Q10: Falscher Zauber holt den Splitter trotzdem');
  await key('Enter', 1, 250); await zaubern('luxa');
  await expect('q10_rune_ost', 'Q10: Splitter im Ostflügel mit Luxa');

  // Spiegelsee: im Eis eingefroren – Flammula
  await reise('spiegelsee');
  if ((await ex()).objs.indexOf('eisrune@9,6') < 0) errors.push('Q10: Eisbuckel auf dem See fehlt');
  if ((await schnueffeln()).indexOf('q10_rune_see') < 0) errors.push('Q10: Diego wittert den Splitter im Eis nicht');
  await walk(9, 5); await shot('w18b_eisbuckel'); await zaubern('flammula');
  await expect('q10_rune_see', 'Q10: Splitter im Eis mit Flammula');

  // Bibliothek: oben auf dem hohen Bücherschrank – Levitas
  await reise('bibliothek');
  if ((await schnueffeln()).indexOf('q10_rune_bib') < 0) errors.push('Q10: Diego wittert den Splitter auf dem Schrank nicht');
  await walk(15, 11); await zaubern('levitas');
  await expect('q10_rune_bib', 'Q10: Splitter vom Schrank mit Levitas');

  // Ahnengang: eine schwere Rüstung hält den Splitter und kommt auf Charly zu (nur sie, die vier alten stehen heute nicht)
  await reise('ahnengang'); await drain();
  const ruest = await page.evaluate(() => window.__npcs());
  if (ruest.filter(c => c === 'ruestung').length) errors.push('Q10: Die alten Rüstungen stehen trotzdem im Ahnengang');
  if (ruest.indexOf('ruestung_stark') < 0) errors.push('Q10: Wächter-Rüstung fehlt im Ahnengang');
  for (let i = 0; i < 60 && (await st()).mode !== 'kampf'; i++) { if ((await st()).dialog) await drain(); else await wait(150); }
  if ((await st()).mode !== 'kampf') errors.push('Q10: Wächter-Rüstung greift nicht an');
  else { await shot('w18c_waechter'); await kaempfe(); }
  for (let i = 0; i < 30 && (await st()).mode === 'kampf'; i++) await key('Enter', 1, 150);
  await drain(); if ((await st()).mode === 'stufe') { await key('Enter', 1, 300); await drain(); }
  await expect('q10_rune_ahnen', 'Q10: Splitter nach dem Sieg über die Wächter-Rüstung');

  // Große Halle: irgendwo im Durcheinander der Tafel – Advoco
  await reise('grosse_halle');
  if ((await schnueffeln()).indexOf('q10_rune_halle') < 0) errors.push('Q10: Diego wittert den Splitter auf der Tafel nicht');
  await walk(17, 10); await zaubern('advoco');
  await expect('q10_rune_halle', 'Q10: Splitter auf der Tafel mit Advoco');

  // Gemeinschaftsraum: Diego findet ihn einfach so
  await reise('gemeinschaftsraum');
  if ((await schnueffeln()).indexOf('q10_rune_raum') < 0) errors.push('Q10: Diego wittert den Splitter im Gemeinschaftsraum nicht');
  await walk(8, 9); await drain();
  await expect('q10_rune_raum', 'Q10: Splitter im Gemeinschaftsraum');

  // Zurück zu Pimpernell: sechs Splitter zur Botschaft ordnen
  await reise('eulenturm');
  if ((await ex()).marken.indexOf('pimpernell') < 0) errors.push('Q10: Pimpernell trägt beim Ordnen kein goldenes „!“');
  await walk(5, 5); await key('ArrowUp', 1, 300); await key('Enter', 1, 200);
  for (let i = 0; i < 30 && !(await page.evaluate(() => window.__frage())); i++) { if ((await st()).dialog) await key('Enter', 1, 150); else await wait(100); }
  if (!(await page.evaluate(() => window.__frage()))) errors.push('Q10: Ordnen-Rätsel startet nicht');
  for (const id of ['feder', 'nest', 'sturm', 'schatten', 'suchen', 'ruft']) {
    const rest = await page.evaluate(() => window.__ordnenRest());
    const idx = rest ? rest.indexOf(id) : -1;
    if (idx < 0) { errors.push('Q10: „' + id + '“ fehlt in der Auswahl'); break; }
    await key('ArrowDown', idx); await key('Enter', 1, 250);
  }
  await drain(); await drain();
  await expect('q10_ordnen', 'Q10: Runen geordnet'); await shot('w18_pimpernell_runen');
  if ((await st()).flags.q10_versiegelt) errors.push('Q10: Siegel ohne Glutsplitter schon fertig');
  await npc('pimpernell'); if ((await st()).flags.q10_versiegelt) errors.push('Q10: Siegel öffnet sich ohne Glutsplitter');
  await reise('innenhof'); await secret('glut_innenhof');
  await reise('eulenturm');
  await npc('pimpernell'); await expect('q10_versiegelt', 'Q10: Siegel mit Glutsplitter aufgetaut');
  if ((await st()).done.indexOf('Q10') < 0) errors.push('Q10 nicht abgeschlossen');
  if ((await ex()).glut < 1) errors.push('Q10: Glutsplitter fehlt');

  // N08: vier leicht erreichbare Federn plus die zauberversiegelte ganz oben im Turm
  await go('eulenstiege', 2, 8, 'down'); await secret('eulenfeder'); await expect('eulenfeder_1', 'N08: Feder 1 (Eulenstiege)');
  await go('eulenstiege', 7, 5, 'down'); await secret('eulenfeder_2'); await expect('eulenfeder_2', 'N08: Feder 2');
  await go('eulenstiege', 7, 12, 'down'); await secret('eulenfeder_3'); await expect('eulenfeder_3', 'N08: Feder 3');
  await go('innenhof', 19, 5, 'down'); await secret('eulenfeder_5'); await expect('eulenfeder_5', 'N08: Feder 5 (Innenhof)');
  await go('eulenturm', 5, 5, 'up');
  // phoenixzeichen-artig zauberversiegelt: __secret() öffnet das Zaubermenü direkt
  if (!(await page.evaluate(i => window.__secret(i), 'feder_oben'))) errors.push('N08: Feder ganz oben nicht findbar');
  if ((await st()).mode !== 'zauber') errors.push('N08: Zaubermenü öffnet sich nicht bei der Feder ganz oben');
  else { await page.evaluate(n => window.__pickSpell(n), 'levitas'); await key('Enter', 1, 200); }
  await drain();
  await expect('feder_oben', 'N08: Feder ganz oben mit Levitas');
  await npc('pimpernell'); await expect('n08_dank', 'N08: Pimpernell dankt für alle Federn');
  if ((await st()).done.indexOf('N08') < 0) errors.push('N08 nicht abgeschlossen');
  await shot('w19_pimpernell_dank');
  await tagEnde('haken_10');
  await expect('gesehen_haken_10', 'Haken 10 nicht als gesehen gemerkt');

  await browser.close();
  if (errors.length) { console.error('WOCHE-2-TEST FEHLER:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('Woche-2-Test ok: Q08–Q10, N08, Haken 8–10, neue Übergangsräume, keine Konsolenfehler.');
})().catch(e => { console.error(e); process.exit(1); });
