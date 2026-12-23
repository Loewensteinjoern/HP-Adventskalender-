// Pflicht-Tests vor jedem Push: Daten, Spielstand/Migration, Freischaltung, Export.
// Aufruf: node tests/test.js
'use strict';
const fs = require('fs');
const path = require('path');
const { loadData, loadCore } = require('../tools/lib');

const D = loadData(), C = loadCore(D);
let fails = 0, count = 0;
const ok = (cond, name) => { count++; if (!cond) { fails++; console.error('✗ ' + name); } };
const fx = f => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
const mem = (init) => { const m = Object.assign({}, init); return { m, getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; };

// --- Datenprüfung ---
const v = C.validateData();
ok(v.errors.length === 0, 'Datenprüfung ohne Fehler: ' + v.errors.join('; '));

// --- Freischaltung (Europe/Berlin) ---
const day = iso => C.unlockedDay(new Date(iso));
ok(day('2026-11-30T12:00:00Z') === 0, '30.11. mittags: noch nichts offen');
ok(day('2026-11-30T22:59:59Z') === 0, '30.11. 23:59:59 Berlin: noch nichts offen');
ok(day('2026-11-30T23:00:00Z') === 1, '1.12. 0:00 Berlin (23:00 UTC): Tag 1 offen');
ok(day('2026-12-01T10:00:00Z') === 1, '1.12. tagsüber: Tag 1');
ok(day('2026-12-23T22:59:00Z') === 23, '23.12. 23:59 Berlin: Tag 23');
ok(day('2026-12-24T00:00:00Z') === 24, '24.12.: Tag 24');
ok(day('2026-12-25T12:00:00Z') === 24, '25.12.: alles offen');
ok(day('2027-01-15T12:00:00Z') === 24, 'Januar: alles offen');
ok(day('2026-06-01T12:00:00Z') === 0, 'Sommer davor: nichts offen');
ok(C.daysUntilStart(new Date('2026-11-18T10:00:00Z')) === 13, 'Countdown am 18.11.: 13 Tage');
ok(C.daysUntilStart(new Date('2026-11-30T22:30:00Z')) === 1, 'Countdown 30.11. spätabends: 1 Tag');
ok(C.parseTestDay('?testtag=5') === 5 && C.parseTestDay('?a=1&testtag=24') === 24, 'Testtag wird gelesen');
ok(C.parseTestDay('?testtag=25') === null && C.parseTestDay('') === null && C.parseTestDay('?testtag=x') === null, 'Ungültiger Testtag wird ignoriert');

// --- Bedingungen ---
const ctx = { flags: { a: true }, day: 1, done: [], followers: ['joern'] };
ok(C.checkCond('flag:a', ctx) && C.checkCond('!flag:b', ctx) && C.checkCond('quest:Q01', ctx) && !C.checkCond('done:Q01', ctx), 'Bedingungen');
ok(!C.checkCond('quest:Q01', Object.assign({}, ctx, { day: 0 })), 'Q01 vor dem 1.12. nicht aktiv');

// --- Spielstand: Migration ---
const gut = C.migrateSave(JSON.parse(fx('save_v1_gut.json')));
ok(gut && gut.save.x === 5 && gut.save.flags.q01_feder === true && gut.save.secrets[0] === 'zimtstern', 'Guter v1-Stand bleibt unverändert');
ok(gut.save.zukunftsfeld && gut.save.zukunftsfeld.bleibt === 'erhalten', 'Unbekannte Felder bleiben erhalten');
const alt = C.migrateSave(JSON.parse(fx('save_v0_alt.json')));
ok(alt && alt.save.v === 5 && alt.save.map === 'kellergang' && alt.save.x === 3 && alt.save.flags.diego_dabei, 'v0 wird über alle Versionen nach v5 migriert');
const schief = C.migrateSave(JSON.parse(fx('save_v1_schief.json')));
ok(schief && schief.save.map === D.welt.start.map && schief.save.flags.ok === true && !('boese<script>' in schief.save.flags), 'Schiefer Stand wird repariert, nicht verworfen');
ok(schief.save.followers.indexOf('drache') < 0 && schief.save.followers[0] === 'joern' && schief.save.seenDay === 24, 'Begleiter und Tage werden bereinigt');
ok(C.migrateSave(null) === null && C.migrateSave({ v: 'x' }) === null, 'Unsinn wird erkannt');
const neuer = C.migrateSave({ v: 7, map: 'gemeinschaftsraum', x: 5, y: 8, flags: { x: true } });
ok(neuer && neuer.save.v === 7 && neuer.save.flags.x, 'Neuerer Stand wird nicht herabgestuft');

// --- Speicher: nie löschen, Sicherung, kaputter Stand ---
const st = mem({ winterphoenix_save: fx('save_v1_gut.json') });
ok(C.storeLoad(st, 'winterphoenix_save').source === 'main', 'Laden aus dem Hauptspeicher');
const s2 = C.newSave(1); s2.flags.neu = true;
C.storeWrite(st, 'winterphoenix_save', s2);
ok(st.m.winterphoenix_save_backup === fx('save_v1_gut.json'), 'Vor dem Überschreiben wird gesichert');
const kaputt = mem({ winterphoenix_save: fx('save_kaputt.txt'), winterphoenix_save_backup: fx('save_v1_gut.json') });
const r = C.storeLoad(kaputt, 'winterphoenix_save');
ok(r.source === 'backup' && r.save.x === 5 && r.broken, 'Kaputter Stand: Sicherung wird geladen');
ok(kaputt.m.winterphoenix_save_defekt === fx('save_kaputt.txt') && kaputt.m.winterphoenix_save === fx('save_kaputt.txt'), 'Kaputter Stand wird aufgehoben, nicht gelöscht');
C.storeWrite(kaputt, 'winterphoenix_save', r.save);
ok(kaputt.m.winterphoenix_save_backup === fx('save_v1_gut.json'), 'Kaputter Stand überschreibt nie die gute Sicherung');
const leer = C.storeLoad(mem({}), 'winterphoenix_save');
ok(leer.save === null && !leer.broken, 'Ohne Spielstand: neues Spiel');
const test = mem({ winterphoenix_save: fx('save_v1_gut.json') });
C.storeWrite(test, 'winterphoenix_test', C.newSave(2));
ok(test.m.winterphoenix_save === fx('save_v1_gut.json') && !test.m.winterphoenix_save_backup, 'Testmodus berührt den echten Spielstand nicht');

// --- Export / Import ---
const code = C.exportCode(gut.save);
const back = C.importCode(code);
ok(back.save && back.save.flags.q01_feder && back.save.x === 5, 'Export-Code lässt sich wieder laden');
ok(C.importCode('  ' + code.slice(0, 40) + '\n' + code.slice(40) + ' ').save, 'Code mit Zeilenumbruch/Leerzeichen geht');
ok(C.importCode(code.slice(0, -3) + 'zzz').error, 'Veränderter Code wird abgelehnt');
ok(C.importCode('hallo').error, 'Kein Code wird abgelehnt');
ok(C.exportCode({ v: 1, flags: { ä: 1 }, name: 'Løvestein ö' }).length > 10, 'Umlaute im Export');

// --- Quests ---
const q = C.newSave(0); Object.assign(q.flags, { diego_dabei: true, q01_feder: true, q01_joern: true });
ok(C.updateQuests(q, 1).length === 0, 'Teilweise gebaute Quest wird nicht vorzeitig abgeschlossen');

// --- Spielstand v2 (Stufe S2): Wärme, Karte, Glutsplitter ---
ok(gut.save.v === 5 && gut.save.waerme === 10 && gut.save.besucht.indexOf(gut.save.map) >= 0 && gut.save.glut.length === 0 && gut.save.warm === null, 'v1-Stand bekommt Wärme, Karte und Glutsplitter dazu');
const w2 = C.migrateSave({ v: 2, map: 'innenhof', x: 5, y: 8, waerme: 99, glut: ['a', 'b', 'c', 7], warm: { map: 'gibtsnicht', x: 1, y: 1, dir: 'up' }, besucht: ['innenhof', 'quatsch'] });
ok(w2.save.waerme === 12 && w2.save.glut.length === 3 && w2.save.warm === null && w2.save.besucht.join() === 'innenhof', 'v2-Stand wird bereinigt (Wärme gedeckelt, unbekannte Orte raus)');

// --- Kampf ---
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const nie = () => 0.999, kann = (F, a) => C.kampfAktionen(F).find(x => x.art === a).ok;
ok(C.waermeMax({ glut: [] }) === 10 && C.waermeMax({ glut: ['a', 'b', 'c'] }) === 12, 'Drei Glutsplitter: mehr Wärme');
ok(C.newSave(0).kakao === 3 && C.newSave(0).energie === 6 && gut.save.kakao === 3, 'Spielstand: Kakao und Energie (auch für alte Stände)');
let F = C.kampfNeu('pixie1', { zauber: ['luxa'] });
C.kampfZug(F, { art: 'zauber', z: 'luxa', ziel: 0 }, nie);
ok(!F.ende && F.gegner[0].kraft === 8 && F.energie === 4, 'Luxa: 2 Schaden, kostet 2 Energie');
C.kampfZug(F, { art: 'zauber', z: 'luxa', ziel: 0 }, nie); C.kampfZug(F, { art: 'zauber', z: 'luxa', ziel: 0 }, nie);
ok(!F.ende && F.gegner[0].kraft === 4 && F.energie === 0 && !kann(F, 'zaubern'), 'Dreimal Luxa: Pixie noch nicht besiegt, Energie leer');
F = C.kampfNeu('wicht1', { zauber: ['flammula'], energie: 1 });
ok(!kann(F, 'zaubern') && kann(F, 'schneeball') && kann(F, 'kakao') && kann(F, 'bellen'), 'Ohne Energie: kein Zauber, aber Schneeball, Kakao und Diego');
ok(!kann(C.kampfNeu('wicht1', { energie: 0 }), 'mut') && kann(C.kampfNeu('wicht1', { energie: 1 }), 'mut'), 'Ohne Energie auch kein Mut zusprechen');
C.kampfZug(F, { art: 'kakao' }, nie);
ok(F.kakao === 2 && F.energie === 3 && kann(F, 'zaubern'), 'Kakao gibt Energie zurück und wird verbraucht');
F = C.kampfNeu('wicht1', { kakao: 0 });
ok(!kann(F, 'kakao') && kann(F, 'kochen'), 'Kakao alle: nur noch kochen');
C.kampfZug(F, { art: 'kochen' }, nie);
ok(!kann(F, 'kakao') && !kann(F, 'kochen') && !kann(F, 'mut'), 'Jörn kocht: Kakao und Mut gehen solange nicht');
C.kampfZug(F, { art: 'bellen', ziel: 0 }, nie); ok(F.kakao === 0, 'Kakao nach 2 Runden noch nicht fertig');
C.kampfZug(F, { art: 'bellen', ziel: 0 }, nie); ok(F.kakao === 2 && kann(F, 'kakao'), 'Nach 3 Runden: 2 Kakao mehr');
F = C.kampfNeu('wicht1', {});
C.kampfZug(F, { art: 'mut' }, () => 0.01);
ok(F.eingefroren && !kann(F, 'schneeball') && kann(F, 'kakao') && kann(F, 'bellen'), 'Frost-Angriff: Charly setzt aus, Jörn und Diego können handeln');
ok(C.kampfZug(F, { art: 'schneeball', ziel: 0 }, nie)[0].nix && F.runde === 2, 'Eingefroren: Charlys Aktion wird abgelehnt');
C.kampfZug(F, { art: 'bellen', ziel: 0 }, nie); ok(!F.eingefroren, 'Nach einer Runde taut Charly wieder auf');
F = C.kampfNeu('wicht1', { diego: false, helfer: 'lotte' }); F.eingefroren = true; F.kochen = 2; F.flucht = false;
ok(C.kampfAktionen(F).filter(a => a.ok).map(a => a.art).join() === 'abschuetteln', 'Keine Sackgasse: eingefroren, ohne Diego und Lotte kocht – nur „Eis abschütteln“ geht');
C.kampfZug(F, { art: 'abschuetteln' }, nie); ok(!F.eingefroren && !C.kampfAktionen(F).some(a => a.art === 'abschuetteln') && kann(F, 'schneeball'), 'Nach dem Abschütteln kann Charly wieder handeln');
ok(!C.kampfAktionen(C.kampfNeu('wicht1', {})).some(a => a.art === 'abschuetteln'), '„Eis abschütteln“ erscheint nur in der Not');
F = C.kampfNeu('probe', {});
const evF = C.kampfZug(F, { art: 'flucht' }, rnd);
ok(!F.ende && evF.length === 1, 'Probekampf: kein Weglaufen');
F = C.kampfNeu('pixie2', { waerme: 1 });
for (let i = 0; i < 20 && !F.ende; i++) C.kampfZug(F, { art: 'schnueffeln' }, rnd);
ok(F.ende === 'kalt' && F.waerme === 0, 'Bei 0 Wärme endet der Kampf (danach Aufwachen im Warmen)');
// Schwierigkeit: klug gespielt fast immer gewinnbar, aber nicht in einer Runde; Probekampf auch ohne Zauber
const spiel = (g, klug, stufe) => {
  const kr = Math.floor(((stufe || 1) - 1) / 2), lp = (stufe || 1) - 1 - kr;
  const f = C.kampfNeu(g, { zauber: klug ? Object.keys(D.zauber) : [], kraft: kr, max: 10 + 2 * lp }); let n = 0;
  while (!f.ende && n < 60) {
    n++; const t = C.kampfLebend(f)[0]; let a;
    if (f.waerme <= 4 && kann(f, 'kakao')) a = { art: 'kakao' };
    else if (f.kakao === 0 && kann(f, 'kochen')) a = { art: 'kochen' };
    // klug: schleicht ein Schatten zum Phönixfunken (Q19), deckt Diego ihn
    else if (klug && f.lauer >= 0 && !f.gedeckt && kann(f, 'decken')) a = { art: 'decken' };
    else if (f.eingefroren) a = { art: 'bellen', ziel: t.nr };
    // klug: Skarns Ketten (Q20) – Diego schnüffelt den Frost, dann Flammula auf genau diese Kette
    else if (klug && f.drache && C.kampfLebend(f).length > 1 && !f.gegner[f.frost].erkannt) a = { art: 'schnueffeln' };
    else if (klug && f.drache && kann(f, 'zaubern')) a = { art: 'zauber', z: 'flammula', ziel: f.frost };
    // klug: gegen starke Frostschatten zuerst Custodias Kuppel (Q18), dann die Schwäche
    else if (klug && kann(f, 'zaubern') && !f.kuppel && C.kampfLebend(f).some(e => D.kampf.gegner[e.id].custodia)) a = { art: 'zauber', z: 'custodia', ziel: t.nr };
    // klug: den Eisgolem (Q18) erst mit Advoco heranholen, dann die Schwäche
    else if (klug && kann(f, 'zaubern')) a = { art: 'zauber', z: t.weit ? 'advoco' : D.kampf.gegner[t.id].schwaeche, ziel: t.nr };
    else if (klug && kann(f, 'kakao') && f.energie < 2) a = { art: 'kakao' };
    else a = { art: 'schneeball', ziel: t.nr };
    C.kampfZug(f, a, rnd);
  }
  return { sieg: f.ende === 'sieg', n };
};
// Jede Gruppe wird auf der kleinsten Stufe geprüft, ab der sie im Spiel auftaucht
const abStufe = {}; Object.values(D.maps).forEach(m => ((m.kampf || {}).gruppen || []).forEach(x => { abStufe[x.g] = Math.min(abStufe[x.g] || 99, x.stufe || 1); }));
// Ausnahme Jörns (06.12.): der Frostwicht-Wächter (Q07) ist bewusst ein echter Zwischengegner,
// klug gespielt nur etwa zur Hälfte gewinnbar – nicht die sonst geforderten ≥90 %.
const ZWISCHENGEGNER = { see: [0.35, 0.65] };
Object.keys(D.kampf.gruppen).filter(g => !ZWISCHENGEGNER[g]).forEach(g => {
  let win = 0, kurz = 0;
  for (let i = 0; i < 400; i++) { const r = spiel(g, true, abStufe[g] || 1); if (r.sieg) win++; if (r.n < 2) kurz++; }
  ok(win >= 360, 'Kampf ' + g + ': klug gespielt fast immer gewinnbar (' + win + '/400)');
  ok(kurz === 0, 'Kampf ' + g + ': nie in einer Runde vorbei');
});
Object.keys(ZWISCHENGEGNER).forEach(g => {
  const [min, max] = ZWISCHENGEGNER[g];
  let win = 0, kurz = 0;
  for (let i = 0; i < 400; i++) { const r = spiel(g, true, abStufe[g] || 1); if (r.sieg) win++; if (r.n < 2) kurz++; }
  ok(win >= min * 400 && win <= max * 400, 'Kampf ' + g + ': Zwischengegner, klug gespielt etwa zur Hälfte gewinnbar (' + win + '/400)');
  ok(kurz === 0, 'Kampf ' + g + ': nie in einer Runde vorbei');
});
// Pixie: Luxa betäubt nicht jedes Mal und nie zweimal hintereinander
let F2 = C.kampfNeu('pixie1', { zauber: ['luxa'] }); C.kampfZug(F2, { art: 'zauber', z: 'luxa', ziel: 0 }, () => 0.01);
ok(F2.gegner[0].immun && F2.gegner[0].aus === 0, 'Nach dem Aussetzen ist die Pixie eine Runde lang nicht betäubbar');
C.kampfZug(F2, { art: 'zauber', z: 'luxa', ziel: 0 }, () => 0.01);
ok(F2.waerme < 10 && F2.gegner[0].kraft === 6, 'Zweites Luxa direkt danach betäubt nicht: die Pixie greift an');
ok(C.kampfNeu('pixie1', {}).gegner[0].kraft === 10, 'Schneepixie hat 10 Kraft');
// Erfahrung und Stufen
const sv = C.newSave(0);
ok(sv.stufe === 1 && sv.ep === 0 && C.epGeben(sv, 5) === 0 && C.epGeben(sv, 5) === 1 && sv.stufe === 2 && sv.ep === 0 && sv.wahl === 1, '10 Erfahrung: Stufe 2 mit einer Wahl');
ok(C.stufeWaehlen(sv, 'kraft') && sv.kraft === 1 && sv.wahl === 0 && !C.stufeWaehlen(sv, 'lp'), 'Wahl Kraft, danach keine weitere Wahl offen');
C.epGeben(sv, 15); C.stufeWaehlen(sv, 'lp');
ok(sv.stufe === 3 && sv.lp === 1 && C.waermeMax(sv) === 12, 'Wahl Lebenspunkte: +2 Wärme');
let F3 = C.kampfNeu('pixie1', { zauber: ['luxa'], kraft: 2 }); C.kampfZug(F3, { art: 'zauber', z: 'luxa', ziel: 0 }, nie);
ok(F3.gegner[0].kraft === 6, 'Kraft 2: Luxa macht 4 Schaden');
ok(C.epGeben(sv, 100000) > 0 && sv.stufe === 20 && sv.ep === 0, 'Höchststufe 20');
ok(C.migrateSave({ v: 2, map: 'innenhof', x: 5, y: 8, stufe: 99, kraft: -3, wahl: 'x' }).save.stufe === 20 && gut.save.stufe === 1, 'Stufenwerte im Spielstand werden bereinigt');
const K = { gruppen: [{ g: 'pixie1', ab: 2 }, { g: 'wicht1', ab: 7 }] };
ok([0.1, 0.5, 0.99].every(r => C.kampfGruppeWaehlen(K, 3, () => r) === 'pixie1') && C.kampfGruppeWaehlen(K, 1, () => 0.5) === null, 'Zufallskampf: nur Gegner, die schon dran sind');
ok(C.kampfGruppeWaehlen({ gruppen: [{ g: 'pixie2', ab: 2, stufe: 6 }] }, 9, () => 0.5, 5) === null && C.kampfGruppeWaehlen({ gruppen: [{ g: 'pixie2', ab: 2, stufe: 6 }] }, 9, () => 0.5, 6) === 'pixie2', 'Zwei Pixies erst ab Stufe 6');
// Regel aus dem Fahrplan wird geprüft: Frostwicht vor Flammula ist ein Fehler
const D2 = JSON.parse(JSON.stringify(D)); D2.maps.innenhof.kampf.gruppen.push({ g: 'wicht1', ab: 2 });
ok(loadCore(D2).validateData().errors.some(e => /Frostwicht taucht ab Tag 2 auf/.test(e)), 'Datenprüfung meldet Gegner, deren Zauber noch nicht gelernt werden kann');
const D3 = JSON.parse(JSON.stringify(D)); delete D3.karte.orte.innenhof;
ok(loadCore(D3).validateData().errors.some(e => /Schlosskarte/.test(e)), 'Datenprüfung: jeder Ort steht auf der Schlosskarte');

// --- S2b: Prolog und Tagesablauf ---
const n0 = C.newSave(0);
ok(n0.map === D.welt.prologStart.map && n0.followers.length === 0 && n0.tag === 0 && n0.tagEnde === false, 'Neues Spiel beginnt mit dem Prolog in der Großen Halle, Jörn kommt erst dort dazu');
const v2 = C.migrateSave(JSON.parse(fx('save_v2_gut.json'))).save;
ok(v2.v === 5 && C.PROLOG_FLAGS.every(f => v2.flags[f] === true) && v2.tag === 2 && v2.tagEnde === false, 'v2-Stand: Prolog gilt als gespielt, Erzähltag = zuletzt gesehenes Türchen');
ok(v2.map === 'innenhof' && v2.x === 6 && v2.stufe === 2 && v2.kakao === 2 && v2.done[0] === 'Q01' && v2.followers.join() === 'joern,diego' && v2.glut[0] === 'innenhof', 'v2-Stand: Fortschritt, Position, Stufe und Begleiter bleiben erhalten');
const v2vor = C.migrateSave(Object.assign(JSON.parse(fx('save_v2_gut.json')), { seenDay: 0 })).save;
ok(v2vor.tag === 0 && v2vor.tagEnde === true, 'v2-Stand vor dem 1.12.: Tag 0 ist schon beendet, am 1.12. kommt der Morgen');
const mitten = C.migrateSave({ v: 3, map: 'vorhalle', x: 6, y: 4, flags: { prolog_fest: true, tour: 2 }, followers: [], tag: 0 }).save;
ok(mitten.followers.length === 0 && mitten.flags.tour === 2 && mitten.tag === 0, 'Mitten im Prolog: Führung bleibt, Jörn wird nicht vorzeitig angehängt');
ok(C.migrateSave({ v: 3, map: 'vorhalle', x: 6, y: 4, flags: { prolog_joern: true }, followers: [], tag: 99, tagEnde: 'ja' }).save.followers[0] === 'joern', 'Nach dem Fest ist Jörn immer dabei');
ok(C.migrateSave({ v: 3, map: 'krankenfluegel', x: 6, y: 4, flags: { prolog_joern: true, joern_eis: true }, followers: ['lotte'], tag: 16 }).save.followers.join() === 'lotte', 'Erstarrter Jörn kommt beim Neuladen nicht als Begleiter zurück');
ok(C.migrateSave({ v: 3, map: 'krankenfluegel', x: 6, y: 4, flags: { prolog_joern: true, joern_eis: true }, followers: ['joern', 'lotte'], tag: 16 }).save.followers.join() === 'lotte', 'Spielstand mit fälschlich mitlaufendem Jörn wird beim Laden repariert');
ok(C.migrateSave({ v: 3, map: 'vorhalle', x: 6, y: 4, tag: 99, tagEnde: 'ja' }).save.tag === 24 && C.migrateSave({ v: 3, map: 'x', tagEnde: 'ja' }).save.tagEnde === false, 'Tag und Tagesende werden bereinigt');
ok(C.migrateSave({ v: 3, map: 'nirgends', x: 1, y: 1 }).save.map === D.welt.prologStart.map && C.migrateSave({ v: 3, map: 'nirgends', flags: { prolog_fest: true } }).save.map === D.welt.start.map, 'Kaputte Position: vor dem Prolog in die Halle, danach zum Kamin');
ok(C.hoursUntilNextDay(new Date('2026-12-03T22:30:00Z')) === 1 && C.hoursUntilNextDay(new Date('2026-12-03T23:00:00Z')) === 24 && C.hoursUntilNextDay(new Date('2026-12-03T10:00:00Z')) === 13, 'Stunden bis zum nächsten Türchen (Berlin)');
// Führung: Datenprüfung meldet Lücken
const D4 = JSON.parse(JSON.stringify(D)); D4.fuehrung.stationen.splice(3, 1);
ok(loadCore(D4).validateData().errors.some(e => /Führung/.test(e)), 'Datenprüfung: Führung ohne Lücken');
const D5 = JSON.parse(JSON.stringify(D)); D5.szenen.prolog_fest.push({ sag: 'gibtsnicht' }); D5.szenen.morgen.push({ einblenden: 'nix' });
ok(loadCore(D5).validateData().errors.filter(e => /Szene/.test(e)).length >= 2, 'Datenprüfung: Szenen mit fehlendem Dialog oder Objekt');
const D6 = JSON.parse(JSON.stringify(D)); D6.dialogs.fest_7[0][2] = 'x';
ok(loadCore(D6).validateData().errors.some(e => /Taste/.test(e)), 'Datenprüfung: nur bekannte Tasten im Tutorial');
// Quests erst nach dem Prolog: Erzähltag 0 heißt, Q01 ist noch nicht aktiv
ok(!C.checkCond('quest:Q01', { flags: {}, day: Math.min(5, n0.tag), done: [], followers: [] }), 'Q01 startet erst nach dem Prolog (Erzähltag 0), auch wenn der Kalender schon weiter ist');

// S3: Phönixlied, Woche 1, Geheimnisse
ok(D.lied.zeilen.length === 24 && D.lied.zeilen[0] === 'Naht die längste Nacht heran,' && D.lied.zeilen[23] === 'und die längste Nacht wird Licht.', 'Phönixlied: 24 gereimte Zeilen aus der Story-Bibel');
ok(Object.keys(D.quests).every(id => D.quests[id].fragment === undefined), 'Liedtext steht nur in lied.json (Spielstand merkt sich nur die Quest)');
ok(!D.quests.Q01.steps.some(s => s.flag === 'diego_dabei'), 'Q01 ohne „Weck Diego“ (passiert im Prolog)');
ok(!C.questComplete(D.quests.Q02, { zauber_luxa: true, q02_melodie: true, q02_kerzen: true }) && C.questComplete(D.quests.Q02, { zauber_luxa: true, q02_melodie: true, q02_kerzen: true, q02_knarz: true, kampf_probe: true }), 'Q02 endet erst nach Knarz und dem Probekampf');
ok(['Q01', 'Q02', 'Q03', 'Q04'].every(id => D.quests[id].haken && D.szenen[D.quests[id].haken] && D.welt.rueckblicke[D.quests[id].haken]), 'Haken Tag 1–4 mit Szene und Rückblick-Titel');
ok(Object.keys(D.maps).every(mid => (D.maps[mid].secrets || []).filter(s => s.count !== false).length >= 2), 'Jeder Raum hat mindestens zwei Diego-Geheimnisse');
ok([1, 2, 3, 4].every(d => Object.keys(D.maps).some(mid => (D.maps[mid].secrets || []).some(s => s.found.schmuck === String(d) && (s.if || []).indexOf('day>=' + d) >= 0))), 'Tagesschmuck für Tag 1–4, jeweils erst ab seinem Tag');
ok(['N_oskar', 'N_ida', 'N_finn'].every(id => D.quests[id] && D.quests[id].neben), 'Nebenaufgaben N02–N04 vorhanden');
{ const D7 = JSON.parse(JSON.stringify(D)); D7.maps.vorhalle.secrets = D7.maps.vorhalle.secrets.slice(0, 1); ok(loadCore(D7).validateData().warnings.some(w => /vorhalle.*Diego-Geheimnis/.test(w)), 'Build warnt bei weniger als zwei Geheimnissen'); }
{ const D8 = JSON.parse(JSON.stringify(D)); D8.lied.zeilen.pop(); ok(loadCore(D8).validateData().errors.some(e => /Phönixlied/.test(e)), 'Datenprüfung: Phönixlied braucht 24 Zeilen'); }
// Alter Spielstand (v3, Q02 schon fertig ohne Probekampf): Quest bleibt fertig, Probekampf bleibt erreichbar
{ const r = C.migrateSave({ v: 3, tag: 3, flags: { prolog_fertig: true, zauber_luxa: true, q02_melodie: true, q02_kerzen: true }, done: ['Q01', 'Q02'], fragments: ['Q01', 'Q02'] }).save;
  const zit = D.maps.innenhof.objects.find(o => o.type === 'schneehaufen_zitter');
  ok(r.done.indexOf('Q02') >= 0 && r.fragments.length === 2 && C.condsOk(zit.if, { flags: r.flags, day: r.tag, done: r.done, followers: [] }), 'Alter Stand: Q02 bleibt fertig, Probekampf weiter erreichbar'); }

// S3b: Startszene, schwerere Q01, Spielstand v4
{ const a = C.migrateSave({ v: 3, tag: 2, flags: { q01_feder: true, q01_joern: true }, done: [] }).save, b = C.migrateSave({ v: 3, tag: 1, flags: { diego_dabei: true }, done: [] }).save;
  ok(a.v === 5 && a.flags.q01_daune && a.flags.q01_echt && a.flags.q01_brunnen && a.flags.q01_feder && !a.flags.q01_lotte && !b.flags.q01_daune, 'v3 → v4: Wer die Feder schon hat, behält seinen Q01-Fortschritt'); }
ok(C.checkCond('glut>=1', { flags: {}, day: 1, done: [], followers: [], glut: 1 }) && !C.checkCond('glut>=1', { flags: {}, day: 1, done: [], followers: [], glut: 0 }) && !C.checkCond('glut>=1', { flags: {}, day: 1, done: [], followers: [] }), 'Bedingung glut>=N');
ok(D.quests.Q01.steps.map(s => s.flag || s.flags.join('+')).join() === 'q01_daune,q01_wort_1+q01_wort_2+q01_wort_3,q01_brunnen,q01_feder,q01_lotte', 'Q01: Daune, drei Wörter an der Spurgabel, Brunnen, Feder auftauen, Lotte');
{ const r = C.migrateSave({ v: 4, tag: 1, flags: { q01_daune: true, q01_echt: true }, done: [] }).save; ok(r.v === 5 && r.flags.q01_wort_1 && r.flags.q01_wort_3, 'v4 → v5: echte Spur schon gefunden = alle drei Wörter'); }
ok(D.szenen.tor_1 && D.welt.rueckblicke.tor_1 && D.szenen.tor_1.filter(s => s.fx && s.fx.art === 'schrift').map(s => s.fx.text).join(' ').indexOf('Findet die Splitter.') >= 0, 'Startszene am Tor mit Raureifs Schrift (Splitter)');

// --- Q08 (Jörn, 07.12.): Mailo führt wie Wurzelgrün im Prolog, echter Blüten-Lauf, Mailo erst zur Nacht ins Körbchen ---
{ let r = 'gemeinschaftsraum'; const weg = [r];
  for (let i = 0; i < 20 && r && r !== 'gewaechshaus'; i++) { r = C.naechsterRaum(r, 'gewaechshaus'); weg.push(r); }
  ok(weg.join('>') === 'gemeinschaftsraum>kellergang>schlosskern>arkadengang>innenhof>glashausgang>gewaechshaus', 'Lotse Mailo: Weg ' + weg.join(' → '));
  ok(C.naechsterRaum('gewaechshaus', 'gewaechshaus') === null && Object.keys(D.maps).every(mid => mid === 'gewaechshaus' || C.naechsterRaum(mid, 'gewaechshaus')), 'Lotse: von jedem Raum aus führt ein Weg zum Gewächshaus');
  // Egal durch welche Tür Charly einen Raum betritt: Mailo findet von dort den Weg zur richtigen Tür
  // geheimgang_uhr: Der lose Stein im Uhrenturm ist seit Q04 offen (sonst kommt man nicht ans Zahnrad)
  // q11_nebel: Die Hüterlichtung ist erst erreichbar, wenn der Nebel im Raunwald weg ist
  // q22_siegel: Den Vorhof des Heiligtums (Q23) erreicht man erst, wenn die sieben Sperren und das Siegel der Gründer offen sind
  { const f = { q07_kampf: true, q07_mailo: true, q07_such_offen: true, diego_dabei: true, q08_auftakt: true, prolog_fertig: true, prolog_tor: true, prolog_tour: true, q09_fallen_weg: true, q09_wasserbecken: true, q11_nebel: true, geheimgang_uhr: true, q22_siegel: true, q22_z_luxa: true, q22_z_flammula: true, q22_z_clavis: true, q22_z_restauro: true, q22_z_levitas: true, q22_z_advoco: true, q22_z_custodia: true }, kein = [];
    Object.keys(D.maps).filter(mid => mid !== 'gewaechshaus').forEach(mid => {
      const ziele = (D.maps[mid].doors || []).filter(d => d.to === C.naechsterRaum(mid, 'gewaechshaus')), cx = { flags: f, day: 8, done: ['Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06', 'Q07'], followers: ['joern', 'diego'], glut: 0, map: mid };
      Object.keys(D.maps).forEach(o => (D.maps[o].doors || []).filter(d => d.to === mid).forEach(d => { if (!ziele.some(z => C.findPath(D.maps[mid], { x: d.tx, y: d.ty }, z, cx, 120))) kein.push(mid + ' von ' + o); }));
    });
    ok(!kein.length, 'Lotse: aus jedem Raum findet Mailo den Weg zur richtigen Tür' + (kein.length ? ' – kein Weg: ' + kein.join(', ') : '')); }
  const L = (D.welt.lotsen || []).find(l => l.char === 'mailo');
  ok(L && L.ziel === 'gewaechshaus' && L.if.indexOf('flag:q08_auftakt') >= 0 && L.if.indexOf('!flag:q08_ankunft') >= 0, 'Lotse Mailo: vom Auftakt bis zur Ankunft im Gewächshaus');
  ok(D.szenen.q08_auftakt.some(st => Array.isArray(st.lotse)) && !D.szenen.q08_auftakt.some(st => st.aktion && st.aktion.join), 'Auftakt: Mailo übernimmt die Führung (läuft voraus statt hinterher)');
  // Nie zwei Mailos gleichzeitig: Lotse → Begleiter → Körbchen
  const fertig = ['Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06', 'Q07'], basis = { q07_kampf: true, q07_mailo: true, q07_mailo_ankunft: true, q07_such_offen: true, q07_tau_sternwald: true, q07_tau_wurzelgruen: true, diego_dabei: true };
  const mailos = (f, fol) => { const ctx = { flags: Object.assign({}, basis, f), day: 8, done: fertig, followers: fol, glut: 0 }; return Object.keys(D.maps).filter(mid => (D.maps[mid].npcs || []).some(n => n.char === 'mailo' && C.condsOk(n.if, Object.assign({ map: mid }, ctx)))); };
  ok(mailos({ q08_auftakt: true }, ['joern', 'diego']).join() === 'gewaechshaus', 'Während der Führung wartet Mailo nur im Gewächshaus (sonst ist er der Lotse)');
  ok(mailos({ q08_auftakt: true, q08_ankunft: true }, ['joern', 'diego', 'mailo']).length === 0, 'Als Begleiter steht Mailo nirgends doppelt herum');
  ok(mailos({ q08_auftakt: true }, ['joern', 'diego', 'mailo']).length === 0 && !C.condsOk(L.if, { flags: Object.assign({}, basis, { q08_auftakt: true }), day: 8, done: fertig, followers: ['joern', 'diego', 'mailo'], glut: 0 }), 'Alter Test-Spielstand (Mailo schon Begleiter): kein zweiter Mailo als Lotse');
  ok(mailos({ q08_auftakt: true, q08_ankunft: true, q08_mailo_bleibt: true }, ['joern', 'diego']).join() === 'gemeinschaftsraum', 'Nach der Nacht liegt Mailo im Körbchen im Gemeinschaftsraum (und verschwindet nicht)');
  const korb = D.maps.gemeinschaftsraum.npcs.find(n => n.char === 'mailo' && (n.if || []).indexOf('flag:q08_mailo_bleibt') >= 0);
  ok(korb && korb.pose === 'schlaf' && Math.abs(korb.x - 12) <= 1 && korb.y === 4, 'Mailo schläft neben Diegos Platz im Körbchen');
  ok(!(D.welt.auto || []).filter(a => a.szene !== 'q24_fest_szene').some(a => (D.szenen[a.szene] || []).some(st => st.aktion && st.aktion.leave === 'mailo')), 'Mailo verlässt die Gruppe nicht schon beim Betreten des Gemeinschaftsraums');
  const nacht = (D.welt.naechte || []).find(n => n.szene === 'nacht_q08');
  ok(nacht && nacht.if.indexOf('follower:mailo') >= 0 && D.szenen.nacht_q08.some(st => st.pose && st.pose.char === 'mailo') && D.szenen.nacht_q08.some(st => st.pose && st.pose.char === 'diego') && D.szenen.nacht_q08.some(st => st.aktion && st.aktion.leave === 'mailo' && (st.aktion.set || []).indexOf('q08_mailo_bleibt') >= 0), 'Erst beim Tagesende rollen sich Mailo und Diego im Körbchen zusammen');
}
{ const P = D.puzzles.q08_lauf, bot = v => (S, s) => C.laufBot(S, s, v);
  ok(P.runden.every((_, r) => [0.06, 0.12, 0.2].every(v => C.laufSimuliere(P, r, bot(v)).ziel)), 'Blüten-Lauf: jeder Durchgang schaffbar, wenn man 0,06–0,2 s vor dem Hindernis reagiert');
  ok(P.runden.every((_, r) => !C.laufSimuliere(P, r, () => ({})).ziel), 'Blüten-Lauf: ohne Springen und Ducken geht es nicht');
  const nurSpringen = (S, s) => { const o = s.hind.find(h => h.x + h.w > S.x); return { sprung: !!o && S.boden && o.x - (S.x + 16) <= 0.12 * S.tempo }; };
  ok(P.runden.every((_, r) => { const x = C.laufSimuliere(P, r, nurSpringen); return !x.ziel && x.treffer.art === 'W'; }), 'Blüten-Lauf: über den Windhauch kann man nicht springen, nur ducken');
  ok(P.runden.every((_, r) => { const x = C.laufSimuliere(P, r, () => ({ duckHalten: true })); return !x.ziel && x.treffer.y === 0; }), 'Blüten-Lauf: unter einem Eishügel kann man nicht durchducken');
  const lang = P.runden.map((_, r) => { const s = C.laufStrecke(P, r, P.tempo[r]); return [s.hind.length, s.ziel / P.tempo[r]]; });
  ok(lang.every((l, i) => !i || (l[0] > lang[i - 1][0] && l[1] > lang[i - 1][1])) && lang[0][1] >= 18, 'Blüten-Lauf: jeder Durchgang länger als der vorige (' + lang.map(l => l[0] + ' Hindernisse/' + l[1].toFixed(0) + ' s').join(', ') + ')');
  ok(C.laufTempo(P, 0, 3) === P.tempo[0] && C.laufTempo(P, 0, 4) < P.tempo[0] && C.laufTempo(P, 0, 99) >= P.tempo[0] * 0.76 - 1e-9, 'Blüten-Lauf: nach vielen Fehlversuchen etwas langsamer (höchstens 24 %)');
  { const S = C.laufNeuStand(200); C.laufSchritt(S, C.LAUF.DT, { duckDruck: true }); const sofort = S.duck; for (let i = 0; i < 0.5 / C.LAUF.DT; i++) C.laufSchritt(S, C.LAUF.DT, {}); ok(sofort && !S.duck, 'Blüten-Lauf: B duckt sofort, nach kurzem Druck steht Charly wieder auf'); }
  { const S = C.laufNeuStand(200); C.laufSchritt(S, C.LAUF.DT, { sprung: true }); let max = 0, t = C.LAUF.DT; while (!S.boden && t < 2) { C.laufSchritt(S, C.LAUF.DT, {}); max = Math.max(max, S.hoehe); t += C.LAUF.DT; }
    ok(max > 70 && max < 95 && t > 0.5 && t < 0.7, 'Blüten-Lauf: Sprung gut 80 px hoch und etwa 0,6 s lang (' + max.toFixed(0) + ' px, ' + t.toFixed(2) + ' s)'); }
}
// --- Q09 Wasserbecken (Jörn, 08.12., noch deutlich schwieriger gemacht): nicht mehr strikter Wechsel
// Scholle/Ruhestreifen, sondern Läufe von 2 bis 5 Schollen-Reihen hintereinander ohne Pause, dazu
// kleinere Schollen und ein steilerer Tempo-Anstieg ---
{ const P = D.puzzles.q09_schollen, lanes = C.schollenLanes(P), letzteReihe = lanes - 2;
  ok(P.stufen === 14, 'Schollenweg: genau 14 Stufen (Eisschollen-Bahnen) zu überwinden');
  ok(lanes === 19, 'Schollenweg: 14 Schollen-Reihen plus 3 Ruhestreifen plus Start-/Zielufer = 19 Reihen');
  { let maxLauf = 0, lauf = 0, ruheVorhanden = false;
    for (let r = 1; r <= lanes - 2; r++) { if (C.schollenIstScholle(r)) { lauf++; maxLauf = Math.max(maxLauf, lauf); } else { lauf = 0; ruheVorhanden = true; } }
    ok(maxLauf >= 5, 'Schollenweg: mindestens 5 Schollen-Reihen laufen ohne Ruhestreifen hintereinander (längster Lauf: ' + maxLauf + ')');
    ok(ruheVorhanden, 'Schollenweg: es gibt trotzdem noch ein paar Ruhestreifen zum Verschnaufen'); }
  ok(C.schollenIstScholle(1) && C.schollenIstScholle(2) && !C.schollenIstScholle(3) && C.schollenIstScholle(4), 'Schollenweg: nicht immer liegt ein Ruhestreifen zwischen zwei Schollen-Reihen');
  ok(C.schollenSimuliere(P, C.schollenBot, 1).ziel, 'Schollenweg: mit einem Mitspieler, der stets eine tragende Stelle sucht, schaffbar');
  ok(!C.schollenSimuliere(P, () => null, 1).ziel, 'Schollenweg: ohne jede Bewegung kommt man nie ans andere Ufer');
  ok(!C.schollenSimuliere(P, () => 'down', 1).ziel, 'Schollenweg: nur rückwärts kommt nie ans andere Ufer');
  ok(C.schollenSimuliere(P, C.schollenBot, C.schollenTempo(P, 4)).ziel, 'Schollenweg: auch nach vielen Fehlversuchen (langsamer) noch schaffbar');
  const letzte = C.schollenReihe(P, letzteReihe, 1), erste = C.schollenReihe(P, 1, 1);
  ok(letzte.speed > erste.speed, 'Schollenweg: die letzte Schollenbahn treibt im Grundtempo deutlich schneller als die erste');
  ok(C.schollenReihe(P, 1, 1).dir !== C.schollenReihe(P, 2, 1).dir, 'Schollenweg: auch ohne Ruhestreifen dazwischen treiben aufeinanderfolgende Schollenbahnen in Gegenrichtung');
  ok(C.schollenTempo(P, 3) === 1 && C.schollenTempo(P, 4) < 1 && C.schollenTempo(P, 99) >= 0.74 - 1e-9, 'Schollenweg: nach vielen Fehlversuchen etwas langsamer (höchstens 26 %)');
  { let schwankt = false; for (let t = 0; t < 8; t += 0.3) if (Math.abs(C.schollenSpeedAt(P, 1, 1, t) - erste.speed) > 0.01) schwankt = true;
    ok(schwankt, 'Schollenweg: das Tempo einer Reihe schwankt unregelmäßig um ihr Grundtempo'); }
  { let holzGefunden = false, holzBleibtFest = true, eisWirdWeg = false;
    for (let k = 0; k < 20 && (!holzGefunden || !eisWirdWeg); k++) {
      const h = C.schollenZustandVon(5, k, 0);
      if (h.holz) { holzGefunden = true; for (let t = 0; t < 12 && holzBleibtFest; t += 0.5) if (C.schollenZustandVon(5, k, t).zustand !== 'fest') holzBleibtFest = false; }
      else { for (let t = 0; t < 12 && !eisWirdWeg; t += 0.1) if (C.schollenZustandVon(5, k, t).zustand === 'weg') eisWirdWeg = true; }
    }
    ok(holzGefunden, 'Schollenweg: es gibt Treibholz-Stücke zwischen den Eisschollen');
    ok(holzBleibtFest, 'Schollenweg: Treibholz sinkt nie, bleibt immer fest');
    ok(eisWirdWeg, 'Schollenweg: eine Eisscholle beginnt nach einer Weile zu sinken und ist irgendwann ganz weg'); }
  { let nieAlleWeg = true;
    for (let t = 0; t < 10; t += 0.05) { let frei = 0; for (let k = 0; k < 6; k++) if (C.schollenZustandVon(7, k, t).zustand !== 'weg') frei++; if (frei === 0) nieAlleWeg = false; }
    ok(nieAlleWeg, 'Schollenweg: Nachbar-Schollen sind so versetzt, dass nie alle gleichzeitig weg sind'); }
  { let ersterRuhestreifen = 1; while (C.schollenIstScholle(ersterRuhestreifen)) ersterRuhestreifen++;
    let flogSchonMal = false, nieAufErstemRuhestreifen = true, nieAufUfer = true;
    for (let t = 0; t < 20; t += 0.1) {
      if (C.schollenBatInfo(8, t, lanes) && C.schollenBatInfo(8, t, lanes).active) flogSchonMal = true;
      if (C.schollenBatBlockiert(ersterRuhestreifen, 3, t, lanes)) nieAufErstemRuhestreifen = false;
      if (C.schollenBatBlockiert(0, 3, t, lanes) || C.schollenBatBlockiert(lanes - 1, 3, t, lanes)) nieAufUfer = false;
    }
    ok(flogSchonMal, 'Schollenweg: über einen Ruhestreifen fliegt ab und zu eine Fledermaus');
    ok(nieAufErstemRuhestreifen, 'Schollenweg: der erste Ruhestreifen bleibt zur Eingewöhnung von Fledermäusen verschont');
    ok(nieAufUfer, 'Schollenweg: Start- und Zielufer sind nie von einer Fledermaus blockiert'); }
  ok(C.schollenStufeAnzeige(1) === 1 && C.schollenStufeAnzeige(3) === 3 && C.schollenStufeAnzeige(lanes - 1) === P.stufen, 'Schollenweg: die Stufenanzeige zeigt auch auf Ruhestreifen/Ufer die richtige (nächste) Stufe');
}

// --- N07 Schneeballschlacht: schaffbar für flinke und langsamere Spieler, ohne Ausweichen oder Werfen nicht ---
{ const P = D.puzzles.n07_schneeball, quote = (r, reak, n) => { let w = 0; for (let s = 1; s <= n; s++) if (C.schneeballSimuliere(P, r, C.schneeballBot(reak), s * 7919).ende === 'sieg') w++; return w / n; };
  ok(P.runden.every((_, r) => quote(r, 0.15, 60) >= 0.9), 'Schneeballschlacht: flink gespielt (0,15 s Reaktion) fast immer zu schaffen');
  ok(P.runden.every((_, r) => quote(r, 0.3, 60) >= 0.5), 'Schneeballschlacht: auch langsamer (0,3 s Reaktion) jeder Durchgang oft zu schaffen');
  ok(P.runden.every((_, r) => C.schneeballSimuliere(P, r, () => ({}), 3).ende === 'verloren'), 'Schneeballschlacht: wer stehen bleibt, wird erwischt');
  ok(P.runden.every((_, r) => C.schneeballSimuliere(P, r, () => ({ wurf: true }), 3).ende === 'verloren'), 'Schneeballschlacht: nur werfen ohne Ausweichen reicht nicht');
  const S = C.schneeballNeu(P, 0, 5); C.schneeballSchritt(S, C.SCHNEEBALL.DT, { wurf: true }); C.schneeballSchritt(S, C.SCHNEEBALL.DT, { wurf: true });
  ok(S.baelle.filter(b => b.von === 'charly').length === 1, 'Schneeballschlacht: kurz nach einem Wurf kann Charly nicht gleich wieder werfen');
  ok(C.schneeballHilfe(2) === 1 && C.schneeballHilfe(3) > 1 && C.schneeballHilfe(99) <= 1.3, 'Schneeballschlacht: ab dem 3. Fehlversuch fliegen die Bälle etwas langsamer (höchstens 30 %)');
  { let w = 0; for (let s = 1; s <= 60; s++) if (C.schneeballSimuliere(P, 2, C.schneeballBot(0.3), s * 31, 1.3).ende === 'sieg') w++;
    ok(w / 60 >= 0.9, 'Schneeballschlacht: mit der Hilfe schaffen auch Langsamere den letzten Durchgang fast immer (' + w + '/60)'); }
  const q = D.quests.N07, orte = new Set();
  Object.keys(D.maps).forEach(mid => JSON.stringify(D.maps[mid]).replace(/"set":\["(n07_\w+)"/g, (_, f) => { orte.add(mid); return _; }));
  ok(q.neben && q.day === 12 && orte.size >= 3, 'N07: Nebenaufgabe ab Tag 12 mit Stationen in mindestens drei Räumen (' + [...orte].join(', ') + ')');
}

// --- Q12 Das Lied des Nordwinds ---
{ const M = D.maps.sternwarte, glocken = M.objects.filter(o => o.type === 'windglocke' && /^(eis|riss|liegt|ohne|kaefig)/.test(o.v));
  const sprueche = glocken.map(o => o.talk[0].zauber);
  ok(glocken.length === 5 && new Set(sprueche).size === 5 && sprueche.every(z => D.zauber[z].tag < 12), 'Q12: fünf beschädigte Glocken, jede braucht einen anderen, schon bekannten Zauber (' + sprueche.join(', ') + ')');
  ok(glocken.every(o => o.talk[0].hinweis && D.dialogs[o.talk[0].hinweis].every(([, t]) => !/Flammula|Restauro|Levitas|Advoco|Clavis|Luxa/.test(t))), 'Q12: die Hinweise an den Glocken verraten keinen Zauberspruch');
  const P = D.puzzles.q12_lied;
  ok(P.notes.length === 5 && P.runden.map(r => r.length).join() === '4,5,6,8', 'Q12: Melodie des Nordwinds aus fünf Tönen, vier Durchgänge (4, 5, 6, 8)');
  ok(D.zauber.custodia.tag === 12 && JSON.stringify(M).indexOf('"zauber_custodia"') >= 0, 'Q12: Sternwald lehrt Custodia in der Sternwarte');
  const vorher = { flags: {}, day: 11, done: [], followers: [], glut: 0, map: 'uhrenturm' }, tuer = D.maps.uhrenturm.objects.find(o => o.type === 'turmtuer');
  ok(C.condsOk(tuer.if, vorher) && !C.condsOk(tuer.if, Object.assign({}, vorher, { day: 12 })), 'Q12: Die Tür zur Sternwarte ist vor Tag 12 verschlossen, ab Tag 12 offen');
}

// --- Fernrohr der Sternwarte: Sternbilder suchen ---
{
  const P = D.puzzles.sternbilder, B = P.sternbilder, ids = Object.keys(B), H = C.HIMMEL;
  ok(P.type === 'fernrohr' && P.ziele.length === 5 && new Set(P.ziele).size === 5 && ids.length > 5, 'Fernrohr: fünf verschiedene gesuchte Sternbilder und weitere zum Verwechseln');
  ok(H.AZ_MAX - H.AZ_MIN === 180 && H.ALT_MAX >= 75, 'Fernrohr: Schwenkbereich 180° nach links/rechts und fast bis senkrecht nach oben');
  ok(ids.every(id => C.himmelImKreuz(P, { az: B[id].az, alt: B[id].alt }) === id), 'Fernrohr: jedes Sternbild lässt sich ins Fadenkreuz nehmen und ist dort eindeutig');
  ok(ids.every(a => ids.every(b => a === b || Math.hypot(B[a].az - B[b].az, B[a].alt - B[b].alt) >= 3 * H.FANG)), 'Fernrohr: Sternbilder liegen weit genug auseinander');
  const form = id => JSON.stringify(B[id].sterne);
  ok(new Set(ids.map(form)).size === ids.length, 'Fernrohr: kein Sternbild sieht aus wie ein anderes');
  ok(C.himmelImKreuz(P, { az: P.ruine.az, alt: H.ALT_MIN }) === 'ruine', 'Fernrohr: Die Ruine im Norden ist tief am Horizont zu sehen');
  let v = { az: 0, alt: 20 }; for (let i = 0; i < 600; i++) v = C.himmelSchwenk(v, 1, 1, 0.05);
  ok(v.az === H.AZ_MAX && v.alt === H.ALT_MAX, 'Fernrohr: Schwenken bleibt im erlaubten Bereich');
  ok(/Nordosten/.test(C.himmelRichtung(45, 40)) && /hoch oben/.test(C.himmelRichtung(0, 70)), 'Fernrohr: Tipps nennen Himmelsrichtung und Höhe');
  const fr = D.maps.sternwarte.objects.find(o => o.type === 'fernrohr');
  const frK = fr.talk.find(t => t.minigame && t.minigame.raetsel === 'sternbilder');
  ok(C.condsOk(frK.if, { flags: { q12_lied: true }, day: 12, done: ['Q12'], followers: [], glut: 0, map: 'sternwarte' }) && !C.condsOk(frK.if, { flags: {}, day: 12, done: [], followers: [], glut: 0, map: 'sternwarte' }), 'Fernrohr: Die Sternkarte gibt es erst nach dem Lied des Nordwinds');
  ok(D.szenen.haken_12.some(st => st.fernrohr && st.fernrohr.licht) && D.szenen.haken_12.some(st => st.fernrohr && st.fernrohr.an === true), 'Haken 12: zoomt ins Fernrohr und zeigt das blaue Licht in der Ruine');
}

// --- Kugelbahn (Astrolabium, Q14 Sternbär) ---
{
  const kleineKiste = ['####', '#SZ#', '####']; // S neben Z: ein Schritt genügt
  const lvl = C.labParse(kleineKiste);
  ok(C.labLoesbar(lvl), 'Kugelbahn: einfachstes Gitter (Start neben Ziel) ist lösbar');
  ok(!C.labLoesbar(C.labParse(['#####', '#S#Z#', '#####'])), 'Kugelbahn: durch Abgrund getrenntes Ziel ist unlösbar');
  ok(!C.labLoesbar(C.labParse(['#####', '#SOZ#', '#####'])), 'Kugelbahn: ein Loch mitten auf einer schmalen Bahn sperrt den Weg');
  ok(C.labLoesbar(C.labParse(['#####', '#SOZ#', '#...#', '#####'])), 'Kugelbahn: auf breiter Bahn lässt sich ein Loch umfahren');
  ok(C.labSchritt(lvl, lvl.start, 'right').result === 'ziel', 'Kugelbahn: Schritt aufs Ziel endet mit "ziel"');
  ok(C.labSchritt(lvl, lvl.start, 'up').result === 'ab', 'Kugelbahn: Schritt neben die Bahn heißt herunterfallen');
  ok(C.labFeld(C.labParse(['#SOZ#']), 2, 0) === 'loch', 'Kugelbahn: ein O ist ein Loch');
  ok(C.labLoecherOhneWirkung(C.labParse(['######', '#S..Z#', '######', '##O###'])).length === 1, 'Kugelbahn: ein Loch fern der Bahn wird erkannt');
  const weg = C.labWeg(C.labParse(['#####', '#SOZ#', '#...#', '#####']));
  ok(C.labRichtungen(weg).join() === 'down,right,right,up', 'Kugelbahn: der kürzeste Weg umfährt das Loch');
  const P = D.puzzles.q14_sternbaer;
  ok(P.type === 'labyrinth' && P.ebenen.length >= 4, 'Q14 Sternbär: Kugelbahn mit mindestens vier Ebenen');
  ok(P.ebenen.every(rows => C.labLoesbar(C.labParse(rows))), 'Q14 Sternbär: jede Ebene ist lösbar');
  ok(P.ebenen.every(rows => rows.join('').includes('O')), 'Q14 Sternbär: jede Ebene hat Löcher zum Umfahren');
  ok(P.ebenen.map(rows => C.labRichtungen(C.labWeg(C.labParse(rows))).length).reduce((a, b) => a + b) >= 100, 'Q14 Sternbär: zusammen mindestens 100 Felder Bahn');
  ok(P.tempo && P.tempo.length === P.ebenen.length && P.tempo.every(t => t <= 2.5), 'Q14 Sternbär: die Kugel rollt gemächlich (höchstens 2,5 Felder je Sekunde)');
}

// Q15 Die Frostnacht: Lichtfalle (Kerzen kippen mit Nachbarn), Eisschloss, Frostschatten mit Lotte als Helferin
{
  const P = D.puzzles.q15_lichtfalle;
  ok(C.lfNachbarn({ form: 'ring', n: 5 }, 0).sort().join() === '0,1,4', 'Lichtfalle: im Ring kippt eine Kerze sich und ihre beiden Nachbarn');
  ok(C.lfNachbarn({ form: 'gitter', w: 3, h: 3 }, 4).sort().join() === '1,3,4,5,7', 'Lichtfalle: im Kronleuchter kippt die Mitte ein Kreuz');
  const mins = P.phasen.map(ph => C.lfMinZuege(ph, C.lfStart(ph)));
  ok(P.phasen.length >= 3 && mins.every(z => z >= 2), 'Lichtfalle: mindestens drei Phasen, keine in einem Zug lösbar (' + mins.join(', ') + ')');
  ok(P.phasen.every(ph => { let an = C.lfStart(ph); C.lfLoesung(ph, an).forEach(i => { an = C.lfDruecke(ph, an, i); }); return C.lfFertig(an); }), 'Lichtfalle: die vorgeschlagene Lösung zündet wirklich alle Kerzen');
  ok(P.phasen.every(ph => { const an = C.lfStart(ph), k = C.lfKlirrPlatz(ph, an, 0); return k >= 0 && !an[k]; }), 'Lichtfalle: Klirr sitzt immer auf einer dunklen Kerze');
  const Z = D.puzzles.q15_eisschloss;
  ok(Z.type === 'schlange' && Z.ziel >= 20, 'Q15 Eisschloss: Schlüsselschlange mit mindestens 20 Schlössern');
  let S = C.schlNeu({ w: 8, h: 6, ziel: 5 }, 3);
  ok(S.koerper.length === 3 && S.schloss && !S.koerper.some(k => k.x === S.schloss.x && k.y === S.schloss.y), 'Schlange: startet mit Reide, Schaft und Bart, Schloss liegt frei');
  ok(!C.schlLenke(S, 'left') && C.schlLenke(S, 'down') && !C.schlLenke(S, 'down'), 'Schlange: nie direkt rückwärts, keine doppelte Richtung');
  S = C.schlNeu({ w: 8, h: 6, ziel: 5 }, 3); S.koerper = [{ x: 7, y: 2 }, { x: 6, y: 2 }, { x: 5, y: 2 }]; S.schloss = { x: 0, y: 0 };
  ok(C.schlSchritt(S) === 'ok' && S.koerper[0].x === 0 && S.koerper.length === 3, 'Schlange: am Rand geht es auf der anderen Seite weiter');
  S.schloss = { x: 1, y: 2 }; ok(C.schlSchritt(S) === 'schloss' && S.koerper.length === 4 && S.n === 1, 'Schlange: Schloss eingesammelt, Schlüssel wächst');
  S = C.schlNeu({ w: 8, h: 6, ziel: 5 }, 3); S.koerper = [{ x: 4, y: 2 }, { x: 3, y: 2 }, { x: 2, y: 2 }, { x: 1, y: 2 }, { x: 0, y: 2 }, { x: 7, y: 2 }]; S.schloss = { x: 6, y: 5 };
  ['down', 'left', 'up'].forEach(d => C.schlLenke(S, d));
  ok(C.schlSchritt(S) === 'ok' && C.schlSchritt(S) === 'ok' && C.schlSchritt(S) === 'biss', 'Schlange: Biss in den eigenen Schaft beendet die Runde');
  S = C.schlNeu({ w: 8, h: 6, ziel: 5 }, 3); S.schloss = { x: 6, y: 5 }; S.koerper = [{ x: 3, y: 3 }, { x: 3, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 3 }]; S.dir = 'down'; C.schlLenke(S, 'left');
  ok(C.schlSchritt(S) === 'ok', 'Schlange: das Feld, das der Bart gerade verlässt, ist frei');
  let geschafft = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const T = C.schlNeu(Z, seed); let r = 'ok';
    for (let i = 0; i < 4000 && r !== 'biss' && r !== 'fertig'; i++) { const d = C.schlBotRichtung(T); T.queue = d !== T.dir ? [d] : []; r = C.schlSchritt(T); }
    if (r === 'fertig') geschafft++;
  }
  ok(geschafft >= 38, 'Schlüsselschlange: 20 Schlösser sind gut schaffbar (Bot ' + geschafft + '/40)');
  const F = C.kampfNeu('q15_schatten', { helfer: 'lotte', kakao: 0 });
  ok(F.helfer === 'lotte' && C.kampfAktionen(F).find(x => x.art === 'kochen').label.indexOf('Tee') >= 0, 'Frostnacht: Lotte hilft im Kampf und kocht Tee statt Kakao');
  ok(D.kampf.gegner.frostschatten.schwaeche === 'luxa', 'Frostschatten: Schwäche ist Luxa (hat Charly schon seit Tag 2)');
}

// --- Q17 (Bogensteins Kiste): jede Lösung unabhängig nachgerechnet ---
{ const P = D.puzzles.q17_kiste, c = P.schloesser.map(x => x.code);
  let n = 0, s = 0; while (s < 204) { n++; s += n * n; }
  const fib = [1, 2]; while (fib.length < 10) fib.push(fib[fib.length - 1] + fib[fib.length - 2]);
  const binom = (a, b) => { let r = 1; for (let i = 1; i <= b; i++) r = r * (a - b + i) / i; return r; };
  const soll = [s === 204 ? n : -1, 1980 / 180 + 2, String(2n ** 50n).length, binom(8, 3), Math.sqrt(2 * 2 + 3 * 3 + 6 * 6), fib[9]];
  ok(P.schloesser.length >= 6 && soll.every((v, i) => v === c[i]), 'Q17 Kiste: sechs Aufgaben, Lösungen nachgerechnet (' + soll.join(', ') + ')');
  ok(P.schloesser.every(x => x.tipp), 'Q17 Kiste: jede Aufgabe hat einen Tipp (erscheint erst nach einem Fehler)');
  ok(D.kampf.gruppen.q17_schatten.gegner.every(g => D.kampf.gegner[g].schwaeche === 'luxa'), 'Q17: Wächter der Kiste sind schwach gegen Luxa (hat Charly seit Tag 2)');
  ok(['kaminschacht', 'efeugang', 'zinnengang'].every(g => Object.values(D.maps).some(m => (m.doors || []).some(d => d.to === g && d.geheim))), 'Q17: Türen in Bogensteins Geheimgänge sind als geheim markiert (Lotsen nehmen sie nie)');
  ok(C.naechsterRaum('gemeinschaftsraum', 'grosse_halle') === 'kellergang', 'Lotse: nimmt den Kaminschacht nicht, auch wenn er kürzer wäre');
}
// --- Q18 (Das Eis unter Schneeweiler) ---
{ const G = D.kampf.gegner;
  ok(G.frostschatten_stark.schwaeche === 'luxa' && G.frostschatten_stark.custodia && D.zauber.custodia.tag <= 18, 'Q18: Starke Frostschatten – Schwäche Luxa, Custodia hilft (beides vor Tag 18 gelernt)');
  ok(G.eisgolem.schwaeche === 'flammula' && G.eisgolem.fern && D.zauber.advoco.tag <= 18, 'Q18: Eisgolem – steht weit weg (Advoco, seit Tag 8), Schwäche Flammula');
  // Ohne Custodia bleibt der Kampf schwer, mit Kuppel ist er klug gespielt sicher (siehe oben ≥ 90 %)
  let ohne = 0;
  for (let i = 0; i < 400; i++) {
    const f = C.kampfNeu('q18_schatten', { zauber: ['luxa'] }); let n = 0;
    while (!f.ende && n++ < 60) { const t = C.kampfLebend(f)[0];
      C.kampfZug(f, f.waerme <= 4 && kann(f, 'kakao') ? { art: 'kakao' } : f.kakao === 0 && kann(f, 'kochen') ? { art: 'kochen' } : f.eingefroren ? { art: 'bellen', ziel: t.nr } : kann(f, 'zaubern') ? { art: 'zauber', z: 'luxa', ziel: t.nr } : kann(f, 'kakao') && f.energie < 2 ? { art: 'kakao' } : { art: 'schneeball', ziel: t.nr }, rnd); }
    if (f.ende === 'sieg') ohne++;
  }
  ok(ohne < 200, 'Q18: Ohne Custodia gewinnt man gegen die starken Schatten selten (' + ohne + '/400) – die Kuppel ist der Schlüssel');
  const F = C.kampfNeu('q18_schatten', { zauber: ['luxa', 'custodia'] });
  C.kampfZug(F, { art: 'zauber', z: 'custodia', ziel: 0 }, nie);
  ok(F.kuppel && F.gegner.every(e => e.kraft === e.max) && F.waerme >= 10 - 2, 'Q18: Custodia baut die Kuppel (kein Schaden am Gegner), Angriffe danach halbiert (' + F.waerme + ' Wärme)');
  const kr = F.gegner.map(e => e.kraft); C.kampfZug(F, { art: 'schneeball', ziel: 0 }, nie);
  ok(F.gegner[1].kraft === kr[1], 'Q18: Unter der Kuppel stehlen die Schatten keine Wärme');
  const golemTalk = D.maps.wintergewoelbe.npcs.find(n => n.char === 'eisgolem').talk.find(t => t.kampf === 'q18_golem');
  ok(golemTalk && golemTalk.aufwaermen, 'Q18: Vor dem Eisgolem Verschnaufpause (Wärme und Energie voll nach dem Schattenkampf)');
  // Wunsch Jörn (16.12.): Golem nur mit Heranholen + Feuer verwundbar, alles andere wirkungslos; er trifft Charly auch
  const Gm = C.kampfNeu('q18_golem', { zauber: ['flammula', 'advoco', 'luxa'] }), k0 = Gm.gegner[0].kraft;
  C.kampfZug(Gm, { art: 'zauber', z: 'flammula', ziel: 0 }, nie); C.kampfZug(Gm, { art: 'schneeball', ziel: 0 }, nie); C.kampfZug(Gm, { art: 'bellen', ziel: 0 }, nie);
  ok(Gm.gegner[0].kraft === k0 && Gm.gegner[0].weit && !Gm.gegner[0].aus, 'Q18: Golem weit weg – Flammula, Schneeball und Bellen bringen nichts');
  ok(Gm.waerme < 10, 'Q18: Golem trifft Charly (kein Aussetzen mehr)');
  C.kampfZug(Gm, { art: 'zauber', z: 'advoco', ziel: 0 }, nie);
  ok(!Gm.gegner[0].weit && Gm.gegner[0].kraft === k0, 'Q18: Advoco holt den Golem heran (noch kein Schaden)');
  C.kampfZug(Gm, { art: 'zauber', z: 'luxa', ziel: 0 }, nie); C.kampfZug(Gm, { art: 'schneeball', ziel: 0 }, nie);
  ok(Gm.gegner[0].kraft === k0 && !Gm.gegner[0].weit, 'Q18: Golem nah – andere Zauber und Schneebälle prallen am Eispanzer ab');
  Gm.energie = 6; Gm.waerme = 10; Gm.eingefroren = false; Gm.ende = null; C.kampfZug(Gm, { art: 'zauber', z: 'flammula', ziel: 0 }, nie);
  ok(Gm.gegner[0].kraft < k0 && Gm.gegner[0].weit, 'Q18: Flammula trifft den nahen Golem, danach stampft er wieder zurück');
  let gNaiv = 0, gTreffer = 0;
  for (let i = 0; i < 400; i++) {
    const g = C.kampfNeu('q18_golem', { zauber: Object.keys(D.zauber) }); let n = 0;
    while (!g.ende && n++ < 60) { const t = C.kampfLebend(g)[0];
      C.kampfZug(g, g.waerme <= 4 && kann(g, 'kakao') ? { art: 'kakao' } : g.kakao === 0 && kann(g, 'kochen') ? { art: 'kochen' } : kann(g, 'zaubern') ? { art: 'zauber', z: 'flammula', ziel: t.nr } : kann(g, 'kakao') ? { art: 'kakao' } : { art: 'schneeball', ziel: t.nr }, rnd); }
    if (g.ende === 'sieg') gNaiv++;
    const h = C.kampfNeu('q18_golem', { zauber: Object.keys(D.zauber) }); let w = h.waerme; n = 0;
    while (!h.ende && n++ < 60) { const t = C.kampfLebend(h)[0];
      C.kampfZug(h, h.waerme <= 4 && kann(h, 'kakao') ? { art: 'kakao' } : h.kakao === 0 && kann(h, 'kochen') ? { art: 'kochen' } : h.eingefroren ? { art: 'bellen', ziel: t.nr } : kann(h, 'zaubern') ? { art: 'zauber', z: t.weit ? 'advoco' : 'flammula', ziel: t.nr } : kann(h, 'kakao') && h.energie < 2 ? { art: 'kakao' } : { art: 'schneeball', ziel: t.nr }, rnd);
      if (h.waerme < w) gTreffer++; w = h.waerme; }
  }
  ok(gNaiv === 0, 'Q18: Nur mit Flammula (ohne Heranholen) ist der Golem nicht zu schaffen');
  ok(gTreffer / 400 >= 3, 'Q18: Der Golem trifft Charly klug gespielt im Schnitt mehrmals (' + (gTreffer / 400).toFixed(1) + ' Treffer)');
  const P = D.puzzles.q18_orgel, L = P.runden.map(r => r.length);
  ok(P.notes.length === 5 && L.join() === '4,5,6,8' && P.runden.every(r => r.every(v => v >= 1 && v <= 5)) && P.runden.some(r => new Set(r).size < r.length), 'Q18 Eisorgel: fünf Pfeifen, Durchgänge 4/5/6/8, Töne wiederholen sich');
  const pf = D.maps.singende_halle.objects.filter(o => o.seq === 'q18_orgel').map(o => o.seqVal).sort();
  ok(pf.join() === '1,2,3,4,5', 'Q18 Eisorgel: jede der fünf Pfeifen steht in der Halle');
  ok(C.naechsterRaum('gemeinschaftsraum', 'schneeweiler') && ['seeweg', 'dorfweg', 'schneeweiler'].every(id => D.karte.orte[id]), 'Q18: Mailo findet den Weg vom Gemeinschaftsraum nach Schneeweiler');
  ok(D.maps.seeweg.objects.some(o => o.x === 1 && o.y === 6 && (o.if || []).indexOf('day<18') >= 0 && D.objects[o.type].solid), 'Q18: Der Dorfweg ist vor Tag 18 zugeschneit');
  ok(D.welt.naechte.findIndex(n => n.szene === 'nacht_q18') < D.welt.naechte.findIndex(n => n.szene === 'nacht_q08'), 'Q18: Eigene Nachtszene steht vor nacht_q08 (Mailo läuft heute mit)');
}
// --- Q19 (Die letzte Glut) ---
{ // Sternwalds Bahnen: jede Funktion unabhängig nachgerechnet (alle Gitterpunkte −4…4 auf dem Graphen), Köder liegen nie darauf
  const P = D.puzzles.q19_sternenkurven, B = 4;
  const fn = [x => -x / 2 + 1, x => Math.abs(x + 1) - 2, x => (x - 1) ** 2 - 4, x => 2 ** x - 4, x => (x > 0 ? Math.log(x) / Math.log(2) + 1 : NaN), x => x ** 3 - 3 * x];
  const auf = (f, x, y) => { const v = f(x); return isFinite(v) && Math.abs(v - y) < 1e-9; };
  const soll = f => { const r = []; for (let x = -B; x <= B; x++) for (let y = -B; y <= B; y++) if (auf(f, x, y)) r.push(x + ',' + y); return r.sort().join(' '); };
  ok(P.type === 'kurven' && P.aufgaben.length === 6, 'Q19 Bahnen: sechs Funktionen im Fernrohr');
  ok(P.aufgaben.every((A, i) => soll(fn[i]) === A.punkte.map(q => q.join()).sort().join(' ')), 'Q19 Bahnen: die richtigen Sterne sind genau die Gitterpunkte auf jedem Graphen (nachgerechnet)');
  ok(P.aufgaben.every((A, i) => A.koeder.length >= 5 && A.koeder.every(q => !auf(fn[i], q[0], q[1]))), 'Q19 Bahnen: mindestens fünf Ködersterne je Bahn, keiner liegt auf dem Graphen');
  ok(P.aufgaben.every((A, i) => [-3.5, -1.5, 0.5, 2.5, 3.7].every(x => { const a = C.KURVEN_GRAPH[A.graph](x), b = fn[i](x); return (isNaN(a) && isNaN(b)) || Math.abs(a - b) < 1e-9; })), 'Q19 Bahnen: der leuchtende Graph passt zur Funktion');
  const A = P.aufgaben[5], r = C.kurvenReihe(A);
  ok(C.kurvenWahl(A, [], r[1]) === 'reihe' && C.kurvenWahl(A, [], A.koeder[0]) === 'falsch' && C.kurvenWahl(A, [], r[0]) === 'ok' && C.kurvenWahl(A, r.slice(0, -1), r[r.length - 1]) === 'fertig' && C.kurvenWahl(A, [r[0]], r[0]) === 'doppelt', 'Q19 Bahnen: Reihenfolge links nach rechts, Köder zählt als Fehler');
  ok(P.aufgaben.every(A => A.tipp), 'Q19 Bahnen: jede Bahn hat einen Tipp (erscheint erst nach einem Fehler)');
  // Besenflug: fünf Ebenen, immer eine Lücke, schneller und dichter, schwer, aber mit Hilfe schaffbar
  const FP = D.puzzles.q19_flug, sim = (a, r, v, h) => C.flugSimuliere(FP, a, S => C.flugBot(S, r), v, h);
  ok(FP.type === 'flug' && FP.abschnitte.length === 3, 'Q19 Besenflug: drei Abschnitte');
  ok(FP.abschnitte.every((A, a) => [0, 1, 2, 3, 4].every(v => C.flugPlan(FP, a, v).wellen.every(w => w.ebenen.length < C.FLUG.EBENEN && w.ebenen.indexOf(w.frei) < 0))), 'Q19 Besenflug: in jeder Welle bleibt eine Ebene frei');
  ok(FP.abschnitte.every((A, a) => A.tempo[1] > A.tempo[0] && A.abstand[1] < A.abstand[0] && A.sperre[1] >= A.sperre[0]) && FP.abschnitte[2].tempo[1] > FP.abschnitte[0].tempo[0] * 1.8, 'Q19 Besenflug: Schatten werden schneller und mehr');
  ok([0, 1, 2].every(a => [0, 1, 2, 3, 4, 5, 6, 7].every(v => sim(a, 0.2, v).ziel)), 'Q19 Besenflug: mit flotter Reaktion (0,2 s) jeder Abschnitt schaffbar');
  ok([0, 1, 2].every(a => !C.flugSimuliere(FP, a, () => ({}), 0).ziel), 'Q19 Besenflug: wer nicht ausweicht, wird abgedrängt');
  { let w = 0, wh = 0; for (let v = 0; v < 40; v++) { if (sim(2, 0.4, v).ziel) w++; if (sim(2, 0.4, v, C.flugHilfe(6)).ziel) wh++; }
    ok(w <= 20 && wh >= 30, 'Q19 Besenflug: letzter Abschnitt ist schwer (zögerlich ' + w + '/40), mit der Hilfe nach Fehlversuchen schaffbar (' + wh + '/40)'); }
  ok(C.flugHilfe(0) === 1 && C.flugHilfe(2) === 1 && C.flugHilfe(3) < 1 && C.flugHilfe(20) >= 0.8, 'Q19 Besenflug: Hilfe erst ab dem dritten verlorenen Versuch, höchstens 18 % langsamer');
  { const bes = D.maps.spiegelsee.objects.find(o => o.type === 'besen'), t = bes && bes.talk[0];
    ok(t && t.minigame.type === 'flug' && D.szenen[t.win.szene].some(x => x.aktion && (x.aktion.set || []).indexOf('q19_funke_da') >= 0), 'Q19: Besen am Ufer startet den Flug, danach ist der Funke zurück und der Kampf beginnt');
    ok(D.szenen.q19_ruf_szene.filter(x => x.note).map(x => x.note).join() === D.puzzles.q12_lied.runden[3].map(i => D.puzzles.q12_lied.notes[i - 1]).join(), 'Q19: Die Feder singt die Nordwind-Melodie (Q12)'); }
  // N12 Eisstock: Physik und Diego als Gegner
  { const E = C.EIS, S = C.eisNeu(), z = C.eisZielWurf(0, E.DAUBE_Y - E.R - E.RD);
    C.eisWurf(S, 0, z.winkel, z.kraft); C.eisRollen(S);
    ok(Math.abs(S.steine[0].y - (E.DAUBE_Y - E.R - E.RD)) < 3 && !S.steine[0].aus, 'N12 Eisstock: ein genau gezielter Stock bleibt direkt vor der Daube liegen');
    C.eisWurf(S, 1, 0, 1); C.eisRollen(S);
    ok(S.steine[0].y > E.DAUBE_Y - E.R - E.RD + 10 && S.daube.y > E.DAUBE_Y, 'N12 Eisstock: ein kräftiger Stoß schiebt Stöcke und Daube weiter');
    const T = C.eisNeu(); C.eisWurf(T, 0, E.WINKEL, 1); C.eisRollen(T);
    ok(T.steine[0].aus, 'N12 Eisstock: wer zu schräg und zu fest wirft, landet im Schnee');
    const W = C.eisNeu(); W.steine = [{ x: 0, y: 200, vx: 0, vy: 0, wer: 0 }, { x: 0, y: 150, vx: 0, vy: 0, wer: 1 }, { x: 5, y: 210, vx: 0, vy: 0, wer: 0 }];
    ok(C.eisWertung(W).wer === 0 && C.eisWertung(W).punkte === 2, 'N12 Eisstock: Wertung zählt die eigenen Stöcke vor dem besten gegnerischen');
    const DS = D.puzzles.n12_eisstock.diego, N = 8;
    let gut = 0, zufall = 0;
    for (let i = 1; i <= N; i++) { if (C.eisPartie((S, r) => C.eisPlan(S, 0, r, { winkel: 0.02, kraft: 0.04 }), i, DS).sieg) gut++; if (C.eisPartie((S, r) => ({ winkel: (r() - 0.5) * 0.4, kraft: r() }), i, DS).sieg) zufall++; }
    ok(gut >= 3 && zufall <= 1, 'N12 Eisstock: Diego ist schlagbar, wer gut zielt, gewinnt oft (' + gut + '/' + N + '), blind werfen reicht nicht (' + zufall + '/' + N + ')'); }
  { const sp = D.maps.spiegelsee.npcs.filter(n => n.char === 'moosbrunn');
    ok(sp.length === 2 && sp.every(n => n.talk[0].minigame.type === 'eisstock') && sp.some(n => n.if.indexOf('!flag:q19_abend') >= 0), 'N12: Moosbrunn wartet am See, aber nicht in der Phönix-Nacht');
    ok(['innenhof', 'vorhalle', 'seeweg'].every(k => (D.maps[k].secrets || []).some(x => /^n12_/.test(x.id) && x.offen)), 'N12: drei Fundstellen in drei Räumen');
    ok(D.szenen.n12_sieg.some(x => x.aktion && x.aktion.glut === 'eisstock'), 'N12: Sieg bringt einen Glutsplitter'); }
  // Kampf: Diego deckt den Funken
  const G = D.kampf.gruppen.q19_funke;
  ok(G.funke > 0 && G.gegner.every(g => D.kampf.gegner[g].schwaeche === 'luxa') && D.zauber.luxa.tag <= 19, 'Q19: Frostschatten am Funken – Schwäche Luxa');
  let F = C.kampfNeu('q19_funke', { zauber: ['luxa'] });
  ok(C.kampfAktionen(F).some(a => a.art === 'decken' && a.ok) && !C.kampfAktionen(F).some(a => a.art === 'flucht'), 'Q19: Diego kann den Funken decken, kein Zurückziehen');
  F.lauer = 0; C.kampfZug(F, { art: 'schneeball', ziel: 1 }, nie);
  ok(F.funke === G.funke - 1, 'Q19: Ungedeckt verliert der Funke Glut, wenn der Schleicher angreift');
  F = C.kampfNeu('q19_funke', { zauber: ['luxa'] }); F.lauer = 0; const k0 = F.gegner[0].kraft;
  C.kampfZug(F, { art: 'decken' }, nie);
  ok(F.funke === G.funke && F.gegner[0].kraft < k0 && !F.gedeckt, 'Q19: Gedeckt prallt der Schatten an Diego ab und wird vom Funken geblendet');
  F = C.kampfNeu('q19_funke', { zauber: ['luxa'] }); F.funke = 1; F.lauer = 0; C.kampfZug(F, { art: 'schneeball', ziel: 1 }, nie);
  ok(F.ende === 'funke', 'Q19: Erlischt der Funke, endet der Kampf (danach Neuversuch am See)');
  let naiv = 0;
  for (let i = 0; i < 400; i++) { const f = C.kampfNeu('q19_funke', { zauber: ['luxa'] }); let m = 0;
    while (!f.ende && m++ < 60) { const t = C.kampfLebend(f)[0];
      C.kampfZug(f, f.waerme <= 4 && kann(f, 'kakao') ? { art: 'kakao' } : f.kakao === 0 && kann(f, 'kochen') ? { art: 'kochen' } : f.eingefroren ? { art: 'bellen', ziel: t.nr } : kann(f, 'zaubern') ? { art: 'zauber', z: 'luxa', ziel: t.nr } : kann(f, 'kakao') ? { art: 'kakao' } : { art: 'schneeball', ziel: t.nr }, rnd); }
    if (f.ende === 'funke') naiv++; }
  ok(naiv >= 40, 'Q19: Wer den Funken nie deckt, verliert ihn spürbar oft (' + naiv + '/400)');
  const nt = D.maps.spiegelsee.npcs.find(x => x.kampf && x.kampf.gruppe === 'q19_funke');
  ok(nt && nt.kampf.niederlage && nt.kampf.niederlage.ort.map === 'spiegelsee', 'Q19: Niederlage führt zurück an den See (kein Game Over)');
  ok(D.welt.naechte.findIndex(n => n.szene === 'nacht_q19') < D.welt.naechte.findIndex(n => n.szene === 'nacht_q18'), 'Q19: Eigene Nachtszene steht vor der von Q18');
  ok(D.maps.spiegelsee.ambientNacht && D.maps.seeweg.ambientNacht, 'Q19: Spiegelsee und Seeweg werden am Abend dunkel');
}
// --- Q20 Die Ruinen des ersten Winters ---
{
  const P = D.puzzles.q20_platten;
  // Unabhängig nachrechnen: Sieb des Eratosthenes bis 10000 und eigene Auswertung der Aufschriften
  const sieb = new Array(10001).fill(true); sieb[0] = sieb[1] = false;
  for (let i = 2; i * i <= 10000; i++) if (sieb[i]) for (let j = i * i; j <= 10000; j += i) sieb[j] = false;
  const hoch = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  const fak = n => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; };
  const eigen = t => Function('"use strict";return (' + t.replace(/(\d+)!/g, (m, n) => String(fak(+n))).replace(/(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m, b, e) => '(' + b + '**' + e.split('').map(c => hoch[c]).join('') + ')').replace(/·/g, '*').replace(/−/g, '-') + ')')();
  let alleGleich = true, alleImSieb = true;
  P.abschnitte.forEach(A => A.felder.forEach(r => r.forEach(t => { const v = eigen(t); if (v !== C.plattenWert(t)) alleGleich = false; if (!(v >= 2 && v <= 10000)) alleImSieb = false; if (sieb[v] !== C.plattenPrim(v)) alleGleich = false; })));
  ok(alleGleich && alleImSieb, 'Q20 Platten: jede Aufschrift unabhängig nachgerechnet (Wert und Primzahl)');
  ok(eigen('2⁸+1') === 257 && sieb[257] && eigen('2¹¹−1') === 2047 && 2047 === 23 * 89 && eigen('7!+1') === 5041 && 5041 === 71 * 71 && eigen('6!+1') === 721 && 721 === 7 * 103 && 57 === 3 * 19 && 91 === 7 * 13 && 87 === 3 * 29, 'Q20 Platten: Zahlen in den Tipps stimmen');
  ok(P.abschnitte.length >= 3 && P.abschnitte.every(A => { const w = C.plattenWeg(A, A.start, A.felder.length); return w && w.length >= 9; }), 'Q20 Platten: drei Abschnitte, jeder Weg mindestens 9 Platten lang');
  // Zu Fuß: dem Weg folgen = fertig; eine Nicht-Primzahl betreten = Bruch, zurück an den Start
  const A = P.abschnitte[0]; let S = C.plattenNeu(A), r;
  for (const [x, y] of C.plattenWeg(A, A.start, A.felder.length)) r = C.plattenSchritt(A, S, x - S.x, y - S.y);
  r = C.plattenSchritt(A, S, 0, -1);
  ok(r === 'fertig', 'Q20 Platten: dem Primzahlweg folgen führt hinaus');
  let bruch = null; S = C.plattenNeu(A); C.plattenSchritt(A, S, 0, -1);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) { const nx = S.x + dx, ny = S.y + dy; if (ny >= 0 && nx >= 0 && nx < A.felder[0].length && !C.plattenTraegt(A, nx, ny)) { bruch = C.plattenSchritt(A, S, dx, dy); break; } }
  ok(bruch === 'bricht' && S.y === A.felder.length && S.x === A.start && S.fehl === 1, 'Q20 Platten: falsche Platte bricht, Charly beginnt den Abschnitt neu');
  ok(C.plattenSpur(A, C.plattenNeu(A)).join() === C.plattenWeg(A, A.start, A.felder.length)[0].join(), 'Q20 Platten: Diegos Nase zeigt die nächste tragende Platte');
  // Skarns Fragen: Antworten stehen im Phönixlied
  const Z = D.lied.zeilen, Fq = D.puzzles.q20_skarn_fragen.fragen;
  ok(Fq.length === 3 && /schwieg/.test(Z[5]) && Fq[0].opts[Fq[0].richtig].indexOf('Bogenstein') >= 0 && /vier/i.test(Z[13]) && Fq[1].opts[Fq[1].richtig] === 'Vier' && /Feder/.test(Z[15]) && Fq[2].opts[Fq[2].richtig] === 'Die Feder', 'Q20: Skarns drei Fragen, Antworten aus dem Phönixlied');
  // Kettenkampf: Schnüffeln zeigt den Frost und Skarn greift dann nicht an; falsche Kette schmilzt nicht; Frost wandert
  let F = C.kampfNeu('q20_skarn', { zauber: ['flammula', 'luxa'], rnd: () => 0.5 });
  const fr0 = F.frost, ev = C.kampfZug(F, { art: 'schnueffeln' }, () => 0.5);
  ok(F.gegner[fr0].erkannt && !ev.some(e => e.fx === 'angriff'), 'Q20 Skarn: Diego schnüffelt den Frost, Skarn schaut nur zu');
  const andere = [0, 1, 2].find(i => i !== F.frost);
  C.kampfZug(F, { art: 'zauber', z: 'flammula', ziel: andere }, () => 0.9);
  ok(C.kampfLebend(F).length === 3, 'Q20 Skarn: Flammula auf die falsche Kette schmilzt nichts');
  const vorher = F.frost; C.kampfZug(F, { art: 'zauber', z: 'flammula', ziel: F.frost }, () => 0.9);
  ok(C.kampfLebend(F).length === 2 && F.frost !== vorher && F.gegner[F.frost].kraft > 0, 'Q20 Skarn: richtige Kette zerspringt, der Frost flieht in eine andere');
  // Heimflug auf Skarn: jede Form lässt eine Lücke, Untätigkeit verliert, kluges Fliegen gewinnt (≥ 90 %), Ringe geben Turbo, Licht verrät
  const HP = D.puzzles.q20_heimflug, X = C.DRACHE;
  let luecke = true;
  for (let a = 0; a < HP.abschnitte.length; a++) for (let v = 0; v < 10; v++) C.drachePlan(HP, a, v, 1).forEach(e => { if (e.teile && C.dracheTrifft(e, e.fx, e.fy)) luecke = false; });
  ok(luecke, 'Q20 Heimflug: jedes Hindernis lässt eine Lücke');
  ok([0, 1, 2].every(a => C.dracheSimuliere(HP, a, null, 0).ende === 'gefangen'), 'Q20 Heimflug: wer nicht lenkt, wird eingeholt');
  let siege = 0, n = 0, siegeSpaet = 0;
  for (let a = 0; a < 3; a++) for (let v = 0; v < 15; v++) { n++; if (C.dracheSimuliere(HP, a, C.dracheBot(0.6, true), v).ende === 'geschafft') siege++; if (C.dracheSimuliere(HP, a, C.dracheBot(2.6, true), v).ende === 'geschafft') siegeSpaet++; }
  ok(siege / n >= 0.9 && siegeSpaet / n >= 0.8, 'Q20 Heimflug: klug geflogen gewinnbar (' + siege + '/' + n + ', spät reagiert ' + siegeSpaet + '/' + n + ')');
  const RS = C.dracheNeu(HP, 0, 0, 1); RS.plan = [{ art: 'ring', t: 0.5, x: 0, y: 0, r: X.RING_R }];
  let rEv = []; for (let i = 0; i < 0.6 / X.DT; i++) rEv = rEv.concat(C.dracheSchritt(RS, X.DT, {}));
  ok(rEv.some(e => e.art === 'ring') && RS.turbo > 0 && RS.ringe === 1, 'Q20 Heimflug: Glutring gibt Turbo');
  const LS = C.dracheNeu(HP, 0, 0, 1); LS.plan = [{ art: 'licht', t: 0, dauer: 3, cx: 0, cy: 0, ax: 0, ay: 0, w: 1, w2: 1, p: 0, p2: 0, r: X.LICHT_R }];
  const v0 = LS.vorsprung; let lEv = []; for (let i = 0; i < 1 / X.DT; i++) lEv = lEv.concat(C.dracheSchritt(LS, X.DT, {}));
  ok(lEv.some(e => e.art === 'entdeckt') && LS.vorsprung < v0 - X.ENTDECKT + 1, 'Q20 Heimflug: im Lichtkegel wird Charly entdeckt');
  ok(C.dracheHilfe(0) === 1 && C.dracheHilfe(3) < 1 && C.dracheHilfe(20) >= 0.76, 'Q20 Heimflug: Hilfe nach mehreren Fehlversuchen');
  const sk = D.maps.thronsaal.objects.find(o => o.type === 'skarn' && o.v === 'frei'), heimRegel = sk && sk.talk.find(t => t.minigame && t.minigame.type === 'drachenflug');
  ok(heimRegel && heimRegel.minigame && heimRegel.minigame.type === 'drachenflug' && D.szenen[heimRegel.win.szene].some(s => s.aktion && s.aktion.set.indexOf('q20_heim') >= 0) && D.quests.Q20.steps.some(s => s.flag === 'q20_heim'), 'Q20: Heimflug ist Minispiel und letzter Quest-Schritt');
  const LF = D.puzzles.q20_heimflug.lenkFrage;
  ok(LF && LF.opts.length === 2 && /Ja/.test(LF.opts[0]) && /Nein/.test(LF.opts[1]) && D.dialogs[LF.allein], 'Q20: Vor dem Heimflug fragt Skarn, ob Charly selbst lenkt (Nein = Skarn fliegt allein)');
  ok(D.welt.naechte.findIndex(n => n.szene === 'nacht_q20') < D.welt.naechte.findIndex(n => n.szene === 'nacht_q19') && D.szenen.haken_20 && D.welt.rueckblicke.haken_20, 'Q20: Nachtszene vorn, Haken mit Rückblick');
}
// --- Q21 Die Krone des Winterkönigs ---
{ const P = D.puzzles.q21_erinnerung, Q = D.quests.Q21;
  // jede Inschrift unabhängig nachgerechnet (ohne den Rechner des Spiels)
  const fak = n => (n <= 1 ? 1 : n * fak(n - 1)), gauss = n => n * (n + 1) / 2;
  const soll = { erwachen: Math.pow(4, 5), tanz: Math.pow(2, 3) * Math.pow(5, 3), fruehling: gauss(44), vergessen: 31 * 31, kind: Math.pow(3, 6) + Math.pow(6, 3), abschied: fak(6) + 14 * 14, tuer: Math.pow(2, 7) * 7, thron: gauss(24) };
  ok(soll.erwachen === 1024 && soll.tanz === 1000 && soll.fruehling === 990 && soll.vergessen === 961 && soll.kind === 945 && soll.abschied === 916 && soll.tuer === 896 && soll.thron === 300, 'Q21 Erinnerungen: Sollwerte von Hand');
  ok(P.teile.length === 8 && P.teile.every(T => C.erinnerungWert(T.inschrift) === soll[T.id]), 'Q21 Erinnerungen: jede Inschrift stimmt mit der eigenen Rechnung überein');
  ok(C.erinnerungOrdnung(P).join() === P.teile.map(T => T.id).join() && P.teile.map(T => soll[T.id]).every((v, i, a) => i === 0 || a[i - 1] > v), 'Q21 Erinnerungen: das Älteste zuerst ergibt genau die erzählte Geschichte');
  ok(P.anzeige.join() !== P.teile.map(T => T.id).join() && P.anzeige.slice().sort().join() === P.teile.map(T => T.id).sort().join(), 'Q21 Erinnerungen: Splitter auf dem Bildschirm gemischt');
  ok(C.erinnerungWert('1+2+…+10') === 55 && isNaN(C.erinnerungWert('1+3+…+10')) && C.erinnerungRechnung('vor 4⁵ Wintern') === '4⁵', 'Q21 Erinnerungen: Summen mit Auslassungspunkten');
  const S = C.erinnerungNeu();
  ok(C.erinnerungLege(P, S, 'thron') === 'falsch' && S.gelegt.length === 0 && S.fehl === 1, 'Q21 Erinnerungen: falscher Splitter, Reihe zerfällt');
  ok(C.erinnerungLege(P, S, 'erwachen') === 'ok' && C.erinnerungLege(P, S, 'erwachen') === 'schon' && C.erinnerungLege(P, S, 'vergessen') === 'falsch' && S.gelegt.length === 0 && S.fehl === 2, 'Q21 Erinnerungen: Fehler mitten in der Reihe – von vorn');
  ok(C.erinnerungSpur(P, S) === 'erwachen', 'Q21 Erinnerungen: Diegos Pfote zeigt den nächsten Splitter');
  let r; P.teile.forEach(T => { r = C.erinnerungLege(P, S, T.id); });
  ok(r === 'fertig', 'Q21 Erinnerungen: richtige Reihenfolge setzt die Wand zusammen');
  // Splitter: acht Stück, verteilt auf vier Räume, alle Fundstellen funkeln, einer bewacht
  const sp = []; Object.keys(D.maps).forEach(m => (D.maps[m].secrets || []).forEach(s => { if (/^q21_splitter_/.test(s.id)) sp.push(Object.assign({ map: m }, s)); }));
  ok(sp.length === 8 && new Set(sp.map(s => s.map)).size === 4 && sp.every(s => s.offen && s.count === false), 'Q21: acht funkelnde Splitter in vier Räumen');
  ok(Q.steps[1].flags.length === 8 && Q.steps[1].flags.every(f => sp.some(s => s.found.set.indexOf(f) >= 0)), 'Q21: jeder Splitter setzt einen Quest-Schritt');
  const bew = sp.find(s => s.if.indexOf('flag:q21_schatten_sieg') >= 0);
  ok(bew && D.maps[bew.map].npcs.filter(n => n.kampf && n.kampf.gruppe === 'q21_schatten').length >= 2 && D.kampf.gegner.frostschatten.schwaeche === 'luxa' && D.zauber.luxa.tag < 21, 'Q21: ein Splitter wird von Frostschatten bewacht (Schwäche Luxa, schon bekannt)');
  // Die Wand startet das Rätsel erst mit allen acht Splittern
  const wand = D.maps.thronsaal.objects.filter(o => o.type === 'eisbild' && o.v === 'leer');
  ok(wand.length === 4 && wand.every(o => o.talk[0].minigame.type === 'erinnerung' && Q.steps[1].flags.every(f => o.talk[0].if.indexOf('flag:' + f) >= 0)), 'Q21: Rätsel an der Wand erst mit allen acht Splittern');
  ok(D.szenen.q21_wand_szene.some(s => s.aktion && s.aktion.set.indexOf('q21_bilder') >= 0) && D.szenen.q21_heimflug.some(s => s.aktion && s.aktion.set.indexOf('q21_heim') >= 0), 'Q21: Wand und Heimflug setzen ihre Schritte');
  ok(D.welt.naechte.findIndex(n => n.szene === 'nacht_q21') < D.welt.naechte.findIndex(n => n.szene === 'nacht_q20') && D.szenen.haken_21 && D.welt.rueckblicke.haken_21 && Q.haken === 'haken_21' && /Ewig sollte Winter sein/.test(D.lied.zeilen[20]), 'Q21: Nachtszene vorn, Haken mit Rückblick, Liedzeile 21');
  { const hk = D.szenen.haken_21, iS = hk.findIndex(x => x.aktion && x.aktion.set && x.aktion.set.indexOf('q21_eiskrone') >= 0), iK = hk.findIndex(x => x.kamera && x.kamera[0] === 7 && x.kamera[1] === 2);
    const ek = D.maps.gemeinschaftsraum.objects.find(o => o.type === 'eiskrone');
    ok(iK >= 0 && iS > iK && ek && ek.x === 6 && ek.y === 1 && ek.if.indexOf('flag:q21_eiskrone') >= 0 && D.objects.eiskrone, 'Haken 21: Kamera zum Fenster, Eisblume mit Krone erscheint dort sichtbar (und bleibt)'); }
}

// --- Q22 Der letzte Geheimgang ---
{ const Q = D.quests.Q22, G = D.maps.gruendergang, H = D.maps.grosse_halle;
  // Siegel der Gründer: jede Lösung unabhängig nachgerechnet
  const P = D.puzzles.q22_siegel, c = P.schloesser.map(x => x.code);
  const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
  let teiler = 0; for (let i = 1; i <= 360; i++) if (360 % i === 0) teiler++;
  let xs = []; for (let x = 0; x < 100; x++) if (Math.pow(4, x) * 8 === Math.pow(2, x + 21)) xs.push(x);
  let hmax = -Infinity; for (let t = 0; t <= 12; t += 0.001) hmax = Math.max(hmax, -t * t + 12 * t);
  let fl = 0; const N = 4000; for (let i = 0; i < N; i++) { const x = (i + 0.5) * 4 / N; fl += 3 * x * x * 4 / N; }
  let n = 0, hell = 1; while (hell >= 0.5) { hell *= 0.9; n++; }
  const soll = [binom(7, 3), teiler, xs.length === 1 ? xs[0] : NaN, Math.round(hmax), Math.round(fl), n];
  ok(soll.join() === '35,24,18,36,64,7', 'Q22 Siegel: eigene Rechnung ' + soll.join());
  ok(c.join() === soll.join(), 'Q22 Siegel: alle sechs Codes stimmen mit der eigenen Rechnung überein');
  ok(Math.abs(hmax - 36) < 1e-6 && Math.abs(fl - 64) < 0.01 && Math.pow(0.9, 6) >= 0.5 && Math.pow(0.9, 7) < 0.5, 'Q22 Siegel: Maximum, Integral und Halbierung genau');
  ok(P.type === 'zahlenschloss' && P.schloesser.length >= 6 && P.schloesser.every(x => x.tipp && x.text && x.code >= 0 && x.code < 100) && new Set(c).size === c.length, 'Q22 Siegel: sechs Aufgaben, je mit Tipp, Codes zweistellig und verschieden');
  // Spurensuche in der Großen Halle: Spur, Gabelung zu vier Statuen (keine Finten), Vers, Platte braucht die Runen
  const st = H.secrets.filter(s => /^q22_statue_/.test(s.id));
  ok(st.length === 4 && st.every(s => s.offen && s.count === false && s.if.indexOf('flag:q22_gabel') >= 0 && H.objects.some(o => o.type === 'statue' && o.x === s.x && o.y === s.y)), 'Q22: vier funkelnde Fundstellen an den vier Statuen, erst nach Diegos Spur');
  ok(Q.steps[2].flags.length === 4 && Q.steps[2].flags.every(f => st.some(s => s.found.set.indexOf(f) >= 0)), 'Q22: jede Statue setzt einen Quest-Schritt');
  ok(st.every(s => /„(I|II|III|IV)\. /.test(D.dialogs[s.found.dialog].map(l => l[1]).join(' '))), 'Q22: jede Statue gibt eine nummerierte Verszeile');
  const vers = D.dialogs.q22_vers_a.map(l => l[1]).join(' '), jFrage = D.dialogs.q22_vers_a.filter(l => l[0] === 'joern').pop();
  ok(/Flamme nie verweht/.test(vers) && /\?$/.test(jFrage[1]), 'Q22: Vers deutet auf die Kerze, Jörn stellt nur eine Frage');
  const platte = H.objects.find(o => o.type === 'phoenixplatte' && !o.v), tuer = H.doors.find(d => d.to === 'phoenixstiege');
  ok(platte && tuer && platte.x === tuer.x && platte.y === tuer.y && tuer.geheim && platte.talk[0].if.indexOf('flag:q22_vers') >= 0 && D.szenen[platte.talk[0].szene].some(x => x.aktion && x.aktion.set.indexOf('q22_offen') >= 0), 'Q22: Platte über der Treppe öffnet sich erst mit dem Vers (Runensteine)');
  ok(H.objects.some(o => o.type === 'kerzen_schwebend' && o.y === tuer.y && tuer.x >= o.x && tuer.x < o.x + 2 && (o.if || []).every(f => !/kerze6/.test(f) || /^!/.test(f))), 'Q22: Die Platte liegt unter der Kerze, die nie ausgeht');
  // Kein Tag davor verändert: vor Tag 22 ist die Treppe zu (schlichte Platte)
  const vor = { flags: {}, day: 21, done: [], followers: [], glut: 0, map: 'grosse_halle' };
  ok(C.blockedAt(H, tuer.x, tuer.y, vor) && C.blockedAt(H, tuer.x, tuer.y, Object.assign({}, vor, { day: 22 })) && !C.blockedAt(H, tuer.x, tuer.y, Object.assign({}, vor, { day: 22, flags: { q22_offen: true } })), 'Q22: Treppe vor dem Öffnen immer versperrt, danach frei');
  // Sieben Sperren im Gang, jede mit einem anderen Zauber, alle schon bekannt; ohne den Zauber kein Durchkommen
  const sp = G.objects.filter(o => o.talk && o.talk.some(t => t.zauber));
  const zs = sp.map(o => o.talk.find(t => t.zauber).zauber);
  ok(zs.length === 7 && new Set(zs).size === 7 && Object.keys(D.zauber).filter(z => z !== 'phoenix').every(z => zs.indexOf(z) >= 0) && zs.every(z => D.zauber[z].tag < 22), 'Q22: sieben Sperren, jeder bekannte Zauber genau einmal');
  ok(Q.steps[4].flags.length === 7 && sp.every(o => o.talk[0].hinweis && D.dialogs[o.talk[0].hinweis] && !new RegExp(D.zauber[o.talk[0].zauber].name, 'i').test(D.dialogs[o.talk[0].hinweis].map(l => l[1]).join(' '))), 'Q22: jede Sperre beschreibt nur, der Spruch wird nicht verraten');
  const alle = {}; ['q22_offen'].concat(Q.steps[4].flags).forEach(f => { alle[f] = true; });
  const cx = f => ({ flags: f, day: 22, done: ['Q21'], followers: [], glut: 0, map: 'gruendergang' });
  const start = { x: 7, y: 34 }, kammer = { x: 7, y: 11 };
  ok(C.findPath(G, start, kammer, cx(alle), 200), 'Q22: mit allen sieben Zaubern führt der Gang bis in die Kammer');
  ok(Q.steps[4].flags.every(f => { const o = Object.assign({}, alle); delete o[f]; return !C.findPath(G, start, kammer, cx(o), 200); }), 'Q22: fehlt ein einziger Zauber, ist der Gang versperrt');
  // Bewachte Tafel: zwei Frostschatten, Schwäche Luxa (schon bekannt)
  const taf = G.objects.find(o => o.type === 'phoenixtafel' && !o.v);
  ok(taf.talk[0].if.indexOf('!flag:q22_schatten_sieg') >= 0 && G.npcs.filter(x => x.kampf && x.kampf.gruppe === 'q22_schatten').length >= 2 && D.kampf.gruppen.q22_schatten.gegner.every(g => D.kampf.gegner[g].schwaeche === 'luxa'), 'Q22: die Tafel wird von Frostschatten bewacht (Schwäche Luxa)');
  // Phoenix Hiemis: fünf Glutschalen, Durchgänge 4/5/6/8, Sieg lehrt den Zauber
  const PH = D.puzzles.q22_phoenix, L = PH.runden.map(r => r.length);
  ok(PH.notes.length === 5 && L.join() === '4,5,6,8' && PH.runden.every(r => r.every(v => v >= 1 && v <= 5)) && PH.runden.some(r => new Set(r).size < r.length), 'Q22 Phönixfeuer: fünf Schalen, Durchgänge 4/5/6/8, Töne wiederholen sich');
  ok(G.objects.filter(o => o.seq === 'q22_phoenix').map(o => o.seqVal).sort().join() === '1,2,3,4,5' && PH.win.set.indexOf('zauber_phoenix') >= 0 && D.zauber.phoenix.tag === 22, 'Q22 Phönixfeuer: alle Schalen in der Kammer, Sieg lehrt Phoenix Hiemis');
  const sw = G.npcs.find(x => x.char === 'sternwald');
  ok(sw.talk[0].demo === 'q22_phoenix' && sw.talk[0].set.indexOf('q22_lehre_bereit') >= 0, 'Q22: Sternwald spielt vor, bevor die Schalen antworten');
  // Siegel erst nach dem Zauber, Tor schickt heim, Nacht und Haken
  const sg = G.objects.find(o => o.type === 'gruendersiegel');
  ok(sg.talk[0].if.indexOf('flag:q22_phoenix') >= 0 && sg.talk[0].minigame.raetsel === 'q22_siegel', 'Q22: Siegel erst nach Phoenix Hiemis');
  ok(D.szenen.q22_tor.some(x => x.aktion && x.aktion.set.indexOf('q22_heim') >= 0) && D.szenen.q22_tor.some(x => x.gehe && x.gehe.map === 'gemeinschaftsraum'), 'Q22: Am Tor geht es heim');
  ok(D.welt.naechte.findIndex(n => n.szene === 'nacht_q22') < D.welt.naechte.findIndex(n => n.szene === 'nacht_q21') && D.szenen.haken_22 && D.welt.rueckblicke.haken_22 && Q.haken === 'haken_22' && /alle Zauber lassen ein/.test(D.lied.zeilen[21]), 'Q22: Nachtszene vorn, Haken mit Rückblick, Liedzeile 22');
  ok(C.naechsterRaum('gruendergang', 'gemeinschaftsraum') && !C.naechsterRaum('gemeinschaftsraum', 'gruendergang'), 'Q22: aus dem Gang findet man heim, ein Lotse nimmt die geheime Treppe nie');
  ['phoenixstiege', 'gruendergang'].forEach(m => ok(D.maps[m].secrets.filter(s => s.count !== false).length >= 2 && D.maps[m].secrets.some(s => s.found.glut), 'Q22: ' + m + ' hat Glutsplitter und Geheimnis'));
}

// --- Q23 Das Herz des Winters ---
{ const Q = D.quests.Q23, V = D.maps.heiligtumsvorhof, G = D.maps.gruendergang, H = D.maps.grosse_halle, P = D.puzzles;
  // Schalen: alle 24 Verteilungen durchprobiert, genau eine erfüllt die vier Inschriften
  const perm = a => a.length < 2 ? [a] : a.flatMap((x, i) => perm(a.slice(0, i).concat(a.slice(i + 1))).map(r => [x].concat(r)));
  const gut = perm(['bernfuchs', 'eisvogel', 'tannenhirsch', 'sternbaer']).filter(a => a[0] !== 'eisvogel' && a.indexOf('bernfuchs') < 1 && a.indexOf('eisvogel') < 2 && a[3] !== 'tannenhirsch' && a[3] !== 'bernfuchs');
  ok(gut.length === 1 && gut[0].join() === P.q23_schalen.order.join(), 'Q23 Schalen: genau eine Verteilung passt zu allen Inschriften (' + gut.map(x => x.join('/')).join(' | ') + ')');
  const ins = i => D.dialogs['q23_schale_' + i].map(l => l[1]).join(' ');
  ok(/kein Vogel/.test(ins(1)) && /Fuchses ist schwächer/.test(ins(2)) && /Eisvogels ist schwächer/.test(ins(3)) && /Weder Hirsch noch Fuchs/.test(ins(4)), 'Q23 Schalen: Inschriften entsprechen der geprüften Logik');
  // Herz: jedes Ziel mit eigener Rechnung, jede Stellung der Flammen eindeutig
  const zahl = {}; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) for (const e of [-1, 0, 1]) { const s = a + 3 * b + 9 * c + 27 * e; (zahl[s] = zahl[s] || []).push([a, b, c, e].join()); }
  ok(Object.keys(zahl).length === 81 && Object.values(zahl).every(x => x.length === 1), 'Q23 Herz: 81 Stellungen, 81 verschiedene Summen');
  let integral = 0; for (let i = 0; i < 3000; i++) { const x = (i + 0.5) / 1000; integral += (x * x + 2 * x) / 1000; }
  let hoch = -1e9; for (let x = -20; x <= 20; x += 0.01) hoch = Math.max(hoch, -x * x + 10 * x - 2);
  let diag = 0; for (let i = 0; i < 10; i++) for (let j = i + 2; j < 10; j++) if (!(i === 0 && j === 9)) diag++;
  let mod = 1; for (let i = 0; i < 2026; i++) mod = mod * 3 % 100;
  const soll = [7, 20, Math.log2(2048) + 6, Math.round(integral), Math.round(hoch), diag, mod], ist = P.q23_herz.aufgaben.map(a => a.ziel);
  ok(ist.join() === soll.join() && Math.abs(integral - 18) < 1e-4 && Math.abs(hoch - 23) < 1e-3, 'Q23 Herz: alle Ziele unabhängig nachgerechnet (' + soll.join() + ')');
  ok(ist.length >= 6 && ist.every(z => zahl[z][0] === C.herzLoesung(z).join() && C.herzSumme(C.herzLoesung(z)) === z) && P.q23_herz.aufgaben.every(a => a.tipp), 'Q23 Herz: jede Aufgabe lösbar, Tipp vorhanden');
  let p20 = 1; for (let i = 0; i < 20; i++) p20 = p20 * 3 % 100; ok(p20 === 1, 'Q23 Herz: Tipp stimmt (3^20 endet auf 01)');
  // Eiswind: klug fast immer, nichts tun oder immer halten verliert
  const n = 200, quote = (A, bot, h) => { let s = 0; for (let i = 0; i < n; i++) if (C.sturmSimuliere(A, bot, 1000 + i * 7919, h).fertig === 'sieg') s++; return s / n; };
  P.q23_sturm.abschnitte.forEach((A, i) => {
    const klug = quote(A, C.sturmBot(0.15)), spaet = quote(A, C.sturmBot(0.4)), nix = quote(A, () => ({ dir: null, halt: false })), immer = quote(A, S => ({ dir: C.sturmBot(0)(S).dir, halt: true }));
    ok(klug >= 0.95 && spaet >= 0.9 && nix === 0, 'Q23 Eiswind ' + (i + 1) + ': klug ' + klug + ', spät reagierend ' + spaet + ', untätig ' + nix);
    ok(immer <= 0.05, 'Q23 Eiswind ' + (i + 1) + ': Schild immer halten verliert (' + immer + ')');
  });
  ok(C.sturmHilfe(0) === 1 && C.sturmHilfe(1) === 1 && C.sturmHilfe(2) > 1 && C.sturmHilfe(9) <= 1.3, 'Q23 Eiswind: Hilfe nach dem zweiten Fehlversuch, begrenzt');
  // Lied: falsches Wort zählt nicht, zwölf Lücken in sechs Strophen, Zeile 23 bleibt geheim
  const L = P.q23_lied, LS = C.liedtauNeu();
  ok(C.liedtauWahl(L, LS, 'Quatsch') === 'falsch' && LS.i === 0 && L.luecken.map(x => C.liedtauWahl(L, LS, x.wort)).pop() === 'fertig', 'Q23 Lied: falsches Wort bleibt Eis, alle richtigen tauen auf');
  ok(L.luecken.length === 12 && new Set(L.luecken.map(x => Math.floor((x.zeile - 1) / 4))).size === 6 && L.luecken.every(x => x.zeile < 23), 'Q23 Lied: zwölf Wörter in allen sechs Strophen');
  ok(new Set(L.luecken.map(x => x.opts.indexOf(x.wort))).size >= 3 && new Set(P.q23_fragen.fragen.map(x => x.richtig)).size === 4, 'Q23: richtige Antworten stehen nicht immer an derselben Stelle');
  const F4 = P.q23_fragen.fragen[3]; ok(F4.opts[F4.richtig] === 'Wir vergessen dich nicht.', 'Q23 Gespräch: letzte Antwort aus den Erinnerungsbildern');
  // Tor: vor Q23 zu, danach offen; vom Gang in den Vorhof und zurück
  const cx = (day, flags) => ({ flags, day, done: ['Q22'], followers: [], glut: 0, map: 'gruendergang' }), alle = { q22_siegel: true };
  ok(C.blockedAt(G, 7, 1, cx(22, alle)) && C.blockedAt(G, 7, 1, cx(23, alle)) && !C.blockedAt(G, 7, 1, cx(23, { q22_siegel: true, q23_tor: true })), 'Q23: Heiligtumstor bleibt zu, bis Charly die Hand auflegt');
  ok(G.objects.find(o => o.type === 'heiligtumstor').talk[0].if.indexOf('flag:q23_laterne') >= 0, 'Q23: Tor öffnet nur mit der Laterne');
  ok(V.secrets.length >= 2 && V.secrets.some(s => s.found.glut), 'Q23: Vorhof hat Glutsplitter und Geheimnis');
  const eis = V.objects.filter(o => o.type === 'feuerschale' && /eis/.test(o.v));
  ok(eis.length === 4 && eis.every(o => o.talk[0].zauber === 'flammula' && !/flammula/i.test(D.dialogs[o.talk[0].hinweis].map(l => l[1]).join(' '))), 'Q23: vier vereiste Schalen, der Spruch wird nicht verraten');
  // Boss: vier Phasen nacheinander, jede einzeln gespeichert, unterbrochene Szenen laufen weiter
  const R4 = V.npcs.find(x => x.char === 'raureif'), wahl = f => C.pickTalk(R4.talk, { flags: f, day: 23, done: [], followers: [], glut: 0, map: 'heiligtumsvorhof' });
  const f = { q23_herz: true, q23_mailo: true };
  ok(wahl(f).kampf === 'q23_schatten' && D.kampf.gruppen.q23_schatten.gegner.every(g => D.kampf.gegner[g].schwaeche === 'luxa'), 'Q23 Phase 1: Schatten, Schwäche Luxa');
  f.q23_p1 = true; ok(wahl(f).minigame.type === 'sturm', 'Q23 Phase 2: Eiswind');
  f.q23_p2 = true; ok(wahl(f).szene === 'q23_lied_szene', 'Q23 Phase 3: Lied friert ein (auch nach einer Unterbrechung)');
  f.q23_lied_eis = true; ok(wahl(f).szene === 'q23_lied_szene', 'Q23 Phase 3: ohne Spieluhr läuft die Szene noch einmal');
  f.q23_spieluhr = true; ok(!wahl(f).minigame && V.objects.some(o => o.type === 'spieluhr' && o.talk[0].minigame.type === 'liedtau'), 'Q23 Phase 3: jetzt hilft nur die Spieluhr');
  f.q23_lied = true; ok(wahl(f).minigame.type === 'quiz' && wahl(f).win.szene === 'q23_frei', 'Q23 Phase 4: Gespräch, dann legt Raureif die Krone ab');
  const auto = f => (D.welt.auto.find(a => C.condsOk(a.if, { flags: f, day: 23, done: [], followers: [], glut: 0, map: 'heiligtumsvorhof' }) && /^q23/.test(a.szene)) || {}).szene;
  ok(auto({ q23_vorhof: true, q23_herz: true }) === 'q23_herz_szene' && auto({ q23_vorhof: true, q23_herz: true, q23_mailo: true, q23_frei: true }) === 'q23_frei_rest', 'Q23: unterbrochene Szenen (App geschlossen) werden nachgeholt');
  ['q23_frei', 'q23_frei_rest'].forEach(z => ok(D.szenen[z].some(x => x.aktion && x.aktion.set.indexOf('goldschnee') >= 0) && D.szenen[z].some(x => x.aktion && x.aktion.set.indexOf('q23_heim') >= 0), 'Q23 ' + z + ': goldener Schnee, dann heim'));
  ok(H.objects.filter(o => o.type === 'hausflamme' && o.if && o.if.indexOf('flag:q23_laterne') >= 0).length === 4, 'Q23: Die vier Flammen fehlen danach in der Großen Halle');
  ok(D.welt.naechte.findIndex(x => x.szene === 'nacht_q23') < D.welt.naechte.findIndex(x => x.szene === 'nacht_q22') && D.szenen.haken_23 && D.welt.rueckblicke.haken_23 && Q.haken === 'haken_23' && /vergessen wird er nicht/.test(D.lied.zeilen[22]), 'Q23: Nachtszene vorn, Haken mit Rückblick, Liedzeile 23');
}

// --- Q24 Die Reise zum Winterphönix ---
{ const Q = D.quests.Q24, V = D.maps.heiligtumsvorhof, N = D.maps.heiligtum, H = D.maps.grosse_halle, I = D.maps.innenhof, P = D.puzzles;
  const fertig = Object.keys(D.quests).filter(q => q !== 'Q24'), cx = (flags, map, o) => Object.assign({ flags, day: 24, done: fertig, followers: [], glut: 0, map }, o || {});
  // Tor: jede Lösung auf anderem Weg nachgerechnet
  const perm = a => a.length < 2 ? [a] : a.flatMap((x, i) => perm(a.slice(0, i).concat(a.slice(i + 1))).map(r => [x].concat(r)));
  const fixfrei = perm([0, 1, 2, 3]).filter(p => p.every((x, i) => x !== i)).length;
  const sechseck = perm([0, 1, 2, 3, 4, 5]).filter(p => p.every((x, i) => { const d = Math.abs(x - p[(i + 1) % 6]); return d === 1 || d === 5; })).length;
  let fl = 0; for (let i = 0; i < 40000; i++) { const x = -2 + (i + 0.5) / 10000; fl += (12 - 3 * x * x) / 10000; }
  let std = 0, kraft = 1; while (kraft < 1024) { kraft *= 2; std += 3; }
  let gesch = 0; for (let t = 1; t <= 12; t++) for (let k = 1; k <= t; k++) gesch += k;
  const gaeste = []; for (let n = 1; n < 1000; n++) { let k = 0; for (let i = 0; i < n; i++) k += i; if (k === 276) gaeste.push(n); }
  const soll = [fixfrei, sechseck, Math.round(fl), std, gesch, gaeste[0]], ist = P.q24_tor.schloesser.map(x => x.code);
  ok(gaeste.length === 1 && Math.abs(fl - 32) < 1e-4 && ist.join() === soll.join(), 'Q24 Tor: alle sechs Lösungen unabhängig nachgerechnet (' + soll.join() + ')');
  ok(P.q24_tor.stellen === 3 && P.q24_tor.schloesser.every(x => x.tipp && x.code < 1000), 'Q24 Tor: drei Räder, zu jeder Aufgabe ein Tipp');
  // Glutball: klug fast immer, langsam mit Hilfe, untätig fast nie; jede Partie endet
  const n = 20, quote = (A, bot, h) => { let s = 0, offen = 0; for (let i = 0; i < n; i++) { const S = C.glutSimuliere(A, bot(), i + 1, h); if (S.fertig === 'sieg') s++; if (!S.fertig) offen++; } return { s: s / n, offen }; };
  P.q24_glutball.drittel.forEach((A, i) => {
    const klug = quote(A, () => C.glutBot(0.15), 1), hilfe = quote(A, () => C.glutBot(0.5), C.glutHilfe(3)), nix = quote(A, () => () => ({ x: 0, y: 0 }), 1);
    ok(klug.s >= 0.9 && hilfe.s >= 0.9 && nix.s <= 0.2, 'Q24 Glutball Drittel ' + (i + 1) + ': klug ' + klug.s + ', langsam mit Hilfe ' + hilfe.s + ', untätig ' + nix.s);
    ok(klug.offen + hilfe.offen + nix.offen === 0, 'Q24 Glutball Drittel ' + (i + 1) + ': jede Partie wird entschieden');
  });
  ok(C.glutHilfe(0) === 1 && C.glutHilfe(1) < 1 && C.glutHilfe(9) >= 0.69, 'Q24 Glutball: Hilfe ab der ersten Niederlage, begrenzt');
  ok(P.q24_glutball.drittel.map(d => d.baelle).join() === '1,2,2' && P.q24_glutball.drittel[2].gold, 'Q24 Glutball: erst ein Ball, dann zwei, zuletzt mit Goldball');
  { const S = C.glutNeu(P.q24_glutball.drittel[0], 5); ok(S.spieler.filter(p => p.team === 0).length === 3 && S.spieler.filter(p => p.team === 1).length === 3, 'Q24 Glutball: zwei Mannschaften mit je drei Fliegern');
    const b = S.baelle[0], T = P.q24_glutball.drittel[2]; b.warte = 0; b.wer = 0; S.spieler[0].x = 380; S.spieler[0].y = 118; S.spieler.forEach((p, i) => { if (i) { p.starr = 9; p.y = 10; p.x = 100; } });
    C.glutSchritt(S, C.GLUT.DT, { x: 0, y: 1, a: true }); let tor = false; for (let i = 0; i < 90; i++) if (C.glutSchritt(S, C.GLUT.DT, { x: 0, y: 0 }).indexOf('tor0') >= 0) tor = true; ok(tor && S.tore[0] === 1, 'Q24 Glutball: freier Wurf in die untere Ecke zählt als Tor');
    const G2 = C.glutNeu(T, 3); ok(G2.baelle.map(x => x.wert).join() === '1,2', 'Q24 Glutball: der goldene Ball zählt doppelt'); }
  // Lied: nur die richtige Reihenfolge zählt, Fehler kostet nur die Strophe, die letzte Zeile reimt sich als einzige
  const L = D.lied, F = P.q24_lied; let alle = true, zeile24 = false, eindeutig = true;
  for (let s = 0; s < 6; s++) for (let r = 0; r < 50; r++) { const S = C.finalNeu(L, F, s, Math.random); const W = C.finalWahl(F, S); if (W.indexOf(L.zeilen[23]) >= 0) zeile24 = true; if (new Set(W).size !== W.length || W.length !== (s === 5 ? 3 : 4) + F.fremde[s]) eindeutig = false; for (let k = 0; k < 4; k++) { if (C.finalWahl(F, S).indexOf(S.eigen[k]) < 0) alle = false; const x = C.finalSinge(F, S, S.eigen[k]); if (x !== (k === 3 ? 'strophe' : 'ok')) alle = false; } }
  ok(alle && eindeutig, 'Q24 Lied: jede Strophe lösbar, keine doppelten Zeilen zur Wahl'); ok(!zeile24, 'Q24 Lied: die 24. Zeile wird vorher nicht verraten');
  { const S = C.finalNeu(L, F, 2, Math.random); C.finalSinge(F, S, S.eigen[0]); ok(C.finalSinge(F, S, S.eigen[2]) === 'falsch' && S.k === 0 && S.s === 2, 'Q24 Lied: falsche Zeile, nur diese Strophe von vorn'); }
  ok(F.schluesse.filter(z => /icht\.$/.test(z)).join() === L.zeilen[23] && / nicht,$/.test(L.zeilen[22]), 'Q24 Lied: genau ein Schluss reimt sich auf „nicht“');
  // Phönixruf: heller Moment lang genug, kleine Atemzüge täuschen nur
  const R5 = P.q24_phoenix.runden; ok(R5.length >= 5 && R5.every(r => C.rufFenster(r) >= 0.4) && C.rufTrifft(R5[0], R5[0].takt / 2) && !C.rufTrifft(R5[0], 0.1) && !C.rufTrifft(R5[2], R5[2].takt / 2) && C.rufTrifft(R5[2], R5[2].takt * 1.5), 'Q24 Phönixruf: Fenster mindestens 0,4 s, schwache Atemzüge zählen nicht');
  // Reihenfolge und Verriegelung
  const talk = (o, f, m) => C.pickTalk(o.talk, cx(f, m)), tor = V.objects.find(o => o.type === 'heiligtumstor');
  ok(!talk(tor, { q24_glutball: true }, 'heiligtumsvorhof').minigame && talk(tor, { q24_vorhof: true }, 'heiligtumsvorhof').minigame.raetsel === 'q24_tor' && C.pickTalk(tor.talk, cx({}, 'heiligtumsvorhof', { day: 23 })).dialog === 'q23_innentor', 'Q24 Tor: erst mit dem Jubel im Ball, an Tag 23 wie bisher');
  ok(C.blockedAt(V, 8, 1, cx({ q24_vorhof: true }, 'heiligtumsvorhof')) && !C.blockedAt(V, 8, 1, cx({ q24_innentor: true }, 'heiligtumsvorhof')), 'Q24: Weg ins Heiligtum erst nach dem Tor frei');
  const nest = f => N.objects.filter(o => o.type === 'heiligtumsnest' && C.condsOk(o.if, cx(f, 'heiligtum')));
  const f = { q24_innentor: true }; const stufen = [['kalt', {}], ['funke', { q24_funke_nest: true, q24_nest: true }], ['hell', { q24_lied: true }], ['phoenix', { q24_phoenix: true }], ['leer', { q24_nest_leer: true }]];
  ok(stufen.every(([v, x]) => { Object.assign(f, x); const o = nest(f); return o.length === 1 && o[0].v === v; }), 'Q24 Nest: zu jedem Zeitpunkt genau ein Zustand');
  const hell = N.objects.find(o => o.v === 'hell').talk[0]; ok(hell.zauber === 'phoenix' && !/hiemis/i.test(D.dialogs[hell.hinweis].map(l => l[1]).join(' ')), 'Q24: nur Phoenix Hiemis wirkt, der Spruch wird nicht verraten');
  // Unterbrochene Szenen werden nachgeholt
  const auto = (fl2, m) => (D.welt.auto.find(a => /^q24/.test(a.szene) && C.condsOk(a.if, cx(fl2, m))) || {}).szene, fest = { q24_f_pit: true, q24_f_grete: true, q24_f_mailo: true, q24_f_lotte: true, q24_f_skarn: true };
  ok(auto({}, 'innenhof') === 'q24_innenhof_szene' && !auto({ q24_innenhof: true }, 'heiligtumsvorhof') && auto({ q24_glutball: true }, 'heiligtumsvorhof') === 'q24_vorhof_szene' && auto({}, 'heiligtum') === 'q24_nest_szene', 'Q24: Szenen starten am richtigen Ort');
  ok(auto({ q24_nest: true, q24_phoenix: true }, 'heiligtum') === 'q24_fest_szene' && !auto(Object.assign({ q24_fest_da: true }, fest), 'grosse_halle') && auto(Object.assign({ q24_f_raureif: true, q24_fest_da: true }, fest), 'grosse_halle') === 'q24_spieluhr_szene' && auto({ q24_gravur: true, q24_fest_da: true, q24_phoenix: true }, 'grosse_halle') === 'q24_heim_rest', 'Q24: Phönix → Fest → Spieluhr → heim, auch nach einer Unterbrechung');
  // Fest: niemand doppelt, vorher und nachher auch nicht
  const zahl = (M, m, fl2, o) => { const z = {}; M.npcs.filter(x => C.condsOk(x.if, cx(fl2, m, o))).forEach(x => { if (x.char !== 'rotkehlchen') z[x.char] = (z[x.char] || 0) + 1; }); return z; };
  const basis = { prolog_tour: true, prolog_fest: true, prolog_joern: true, prolog_tor: true, q15_sternwald_weg: true };
  [['vor dem Fest', {}, {}], ['Fest', { q24_fest: true, q24_phoenix: true }, {}], ['danach', { q24_phoenix: true, q24_ende: true, schnee24_da: true }, { done: fertig.concat('Q24') }]].forEach(([w, x, o]) => { const z = [zahl(H, 'grosse_halle', Object.assign({}, basis, x), o), zahl(I, 'innenhof', Object.assign({}, basis, x), o)]; ok(z.every(y => Object.values(y).every(k => k === 1)), 'Q24 ' + w + ': jede Figur höchstens einmal je Ort'); });
  ok(Object.keys(zahl(H, 'grosse_halle', Object.assign({ q24_fest: true }, basis), {})).length >= 11, 'Q24 Fest: die Halle ist voll');
  { const c = cx(Object.assign({ q24_fest: true, q24_phoenix: true, q24_fest_da: true }, basis), 'grosse_halle'), zu = H.npcs.filter(x => C.condsOk(x.if, c)).filter(x => ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !C.blockedAt(H, x.x + dx, x.y + dy, c) && !H.npcs.some(y => y !== x && C.condsOk(y.if, c) && y.x === x.x + dx && y.y === x.y + dy) && ((x.x + dx === 11 && x.y + dy === 14) || C.findPath(H, { x: 11, y: 14 }, { x: x.x + dx, y: x.y + dy }, c))));
    ok(zu.length <= 1 && zu.every(x => x.char === 'oskar'), 'Q24 Fest: alle Figuren zu Fuß erreichbar (' + zu.map(x => x.char).join() + ')'); }
  ok(H.objects.filter(o => o.type === 'hausflamme' && /:an$/.test(o.v) && o.if.indexOf('flag:q24_phoenix') >= 0).length === 4, 'Q24: Die vier Hausflammen brennen wieder');
  ok(N.secrets.length >= 2 && N.secrets.some(s => s.found.glut), 'Q24: Heiligtum hat Glutsplitter und Geheimnis');
  // Wünsche Jörn (23.12.): Mailo läuft den ganzen Tag mit, Skarn singt mit und schaut beim Fest zum Fenster herein
  ok(D.szenen.morgen_24.some(x => x.aktion && x.aktion.join === 'mailo') && D.szenen.q24_fest_szene.some(x => x.aktion && x.aktion.leave === 'mailo'), 'Q24: Mailo läuft ab dem Morgen mit, erst beim Fest trägt er die Hamster');
  ok(auto({ q24_auftakt: true, q24_innenhof: true }, 'vorhalle') === 'q24_mailo_mit' && !auto({ q24_auftakt: true, q24_innenhof: true, q24_mailo: true }, 'vorhalle'), 'Q24: Wer den Tag schon begonnen hat, bekommt Mailo unterwegs dazu');
  { const k = cx(Object.assign({}, basis, { q24_fest: true, q24_phoenix: true, q24_fest_da: true }), 'grosse_halle'), o = H.objects.find(x => x.type === 'skarn_fenster'); ok(C.condsOk(o.if, k) && C.pickTalk(o.talk, k).dialog === 'q24_f_skarn' && C.findPath(H, { x: 11, y: 14 }, { x: 6, y: 3 }, k) && !C.blockedAt(H, 6, 3, k) && !H.npcs.some(n => C.condsOk(n.if, k) && n.x === 6 && n.y === 3), 'Q24 Fest: Skarns Kopf im Fenster ist zu Fuß erreichbar'); ok(H.objects.filter(x => C.condsOk(x.if, k) && x.x <= 7 && x.x + D.objects[x.type].w > 6 && x.y <= 2 && x.y + D.objects[x.type].h > 1).every(x => x === o), 'Q24 Fest: Am offenen Fenster antwortet Skarn, nicht das alte Fenster'); }
  ok(!auto(Object.assign({ q24_fest_da: true, q24_f_raureif: true }, fest, { q24_f_skarn: false }), 'grosse_halle') && /Skarn/.test(F.stimmen[4]) && /Skarn/.test(L.zeilen.slice(16, 20).join()), 'Q24: Skarn singt ab der Strophe mit seinem Namen, die Spieluhr wartet auch auf ihn');
  ok(D.maps.innenhof.objects.filter(x => x.type === 'skarn' && C.condsOk(x.if, cx({ q24_phoenix: true, q24_fest: true }, 'innenhof'))).length === 1 && D.maps.innenhof.objects.filter(x => x.type === 'skarn' && C.condsOk(x.if, cx({ q24_phoenix: true, q24_ende: true }, 'innenhof'))).length === 1 && C.findPath(I, { x: 10, y: 13 }, { x: 18, y: 3 }, cx({ q24_phoenix: true }, 'innenhof')), 'Q24: Skarn liegt im Innenhof und versperrt keinen Weg');
  // Gravur, Abspann, Nacht, Rückblick
  const g = D.welt.gravur; ok(typeof g.text === 'string' && g.text.length <= 180 && g.leer, 'Q24 Gravur: Text passt auf den Deckel'); if (!g.text) console.log('  Hinweis: Q24 – Jörns Satz für die Spieluhr fehlt noch (data/welt.json → gravur.text)');
  ok(D.szenen.q24_spieluhr_szene.some(x => x.gravur) && D.szenen.haken_24[0].abspann && D.welt.abspann.indexOf('~') >= 0, 'Q24: Gravur in der Spieluhr-Szene, Abspann mit Wasserzeichen');
  ok(D.welt.naechte[0].szene === 'nacht_q24' && D.welt.rueckblicke.haken_24 && Q.haken === 'haken_24' && L.zeilen[23] === 'und die längste Nacht wird Licht.' && L.zeilen.length === 24, 'Q24: Nachtszene vorn, Haken mit Rückblick, Liedzeile 24');
  const alt = C.newSave(); alt.flags = { q23_heim: true, goldschnee: true, funke23_da: true }; alt.done = ['Q23']; alt.tag = 23; alt.glut = ['heiligtumsvorhof'];
  const neu = C.migrateSave(JSON.parse(JSON.stringify(alt))).save || C.migrateSave(JSON.parse(JSON.stringify(alt))); ok(neu.flags.goldschnee && neu.done.indexOf('Q23') >= 0 && neu.glut.indexOf('heiligtumsvorhof') >= 0 && neu.tag === 23, 'Q24: Spielstand von Tag 23 übersteht das Update');
}

// --- N14 Weihnachtsgeschenke für alle ---
{ const P = D.puzzles.n14_pakete, lot = P.pakete.map(x => x.lot), orte = { ida: 'bibliothek', knarz: 'schlosskern', oskar: 'innenhof', pendel: 'uhrenturm', grete: 'teestube', moosbrunn: 'wildhuetterhuette' };
  const perm = a => a.length < 2 ? [a] : a.flatMap((x, i) => perm(a.slice(0, i).concat(a.slice(i + 1))).map(r => [x].concat(r)));
  const ganz = x => Math.abs(x - Math.round(x)) < 1e-9, dreieck = x => ganz((Math.sqrt(8 * x + 1) - 1) / 2);
  const regeln = [g => ganz(Math.sqrt(g.ida)), g => ganz(Math.cbrt(g.moosbrunn)), g => g.oskar + g.pendel === g.grete, g => dreieck(g.pendel)];
  const alle = perm(lot).map(p => ({ ida: p[0], knarz: p[1], oskar: p[2], pendel: p[3], grete: p[4], moosbrunn: p[5] })), loes = R => alle.filter(g => R.every(r => r(g)));
  const L = loes(regeln); ok(alle.length === 720 && L.length === 1 && P.pakete.every(x => L[0][x.fuer] === x.lot), 'N14 Päckchen: genau eine von 720 Verteilungen passt zu Finns Zettel');
  ok(regeln.every((r, i) => loes(regeln.filter((x, k) => k !== i)).length > 1), 'N14 Päckchen: jeder Hinweis wird gebraucht');
  ok(P.hinweise.length <= 5 && P.hinweise.every(z => z.length <= 58), 'N14 Päckchen: jeder Hinweis passt in eine Zeile auf Finns Zettel');
  const ziel = P.pakete.map(x => P.personen.findIndex(q => q.id === x.fuer)), w = C.paketNeu(P); ok(C.paketPruefen(P, w) === 'offen' && C.paketPruefen(P, ziel) === 'richtig' && C.paketPruefen(P, [ziel[1], ziel[0]].concat(ziel.slice(2))) === 'falsch' && C.paketPruefen(P, ziel.map(() => 0)) === 'offen', 'N14 Päckchen: leer, doppelt, falsch und richtig werden unterschieden');
  C.paketDreh(P, w, 0, 1); const e = w[0]; for (let i = 0; i < 7; i++) C.paketDreh(P, w, 0, 1); ok(e === 0 && w[0] === 0 && C.paketDreh(P, [-1], 0, -1)[0] === 5, 'N14 Päckchen: Namen drehen im Kreis, „?“ gehört dazu');
  const fertig = Object.keys(D.quests).filter(q => D.quests[q].day < 23), cx = (day, flags, map, done) => ({ flags, day, done: done || fertig, followers: [], glut: 0, map });
  const finn = D.maps.gemeinschaftsraum.npcs.find(n => n.char === 'finn'); ok((C.pickTalk(finn.talk, cx(22, {}, 'gemeinschaftsraum')) || {}).dialog !== 'n14_auftrag' && C.pickTalk(finn.talk, cx(23, {}, 'gemeinschaftsraum')).dialog === 'n14_auftrag', 'N14: beginnt erst an Tag 23');
  const auf = { n14_auftrag: true, n14_sortiert: true };
  [[23, fertig, {}], [24, fertig.concat('Q23'), {}], [24, fertig.concat('Q23', 'Q24'), { q24_ende: true }]].forEach(([d, done, x]) => ok(Object.keys(orte).every(c => D.maps[orte[c]].npcs.some(n => { const k = cx(d, Object.assign({}, auf, x), orte[c], done); return n.char === c && C.condsOk(n.if, k) && (C.pickTalk(n.talk, k) || {}).dialog === 'n14_' + c; })), 'N14: Tag ' + d + (x.q24_ende ? ' (nach dem Fest)' : '') + ': alle sechs Freunde sind da und nehmen ihr Päckchen'));
  const m = D.maps.innenhof.npcs.find(n => n.char === 'moosbrunn'); ok(C.pickTalk(m.talk, cx(24, Object.assign({ n14_moosbrunn: true }, auf), 'innenhof')).dialog !== 'n14_moosbrunn', 'N14: Moosbrunn nimmt sein Päckchen nur einmal, danach pfeift er Glutball an');
  const voll = Object.assign({}, auf); Object.keys(orte).forEach(c => { voll['n14_' + c] = true; }); const z = C.pickTalk(finn.talk, cx(23, voll, 'gemeinschaftsraum')); ok(z.dialog === 'n14_fertig' && z.glut === 'geschenke' && z.schmuck === 'paeckchen', 'N14: Belohnung Schal, Glutsplitter und Baumschmuck'); }

console.log((fails ? '✗ ' + fails + ' von ' : '✓ alle ') + count + ' Tests' + (fails ? ' fehlgeschlagen' : ' bestanden'));
v.warnings.forEach(w => console.log('  Hinweis: ' + w));
process.exit(fails ? 1 : 0);
