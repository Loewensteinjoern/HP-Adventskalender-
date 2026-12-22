// Gemeinsame Helfer für Build und Tests (Node, ohne Pakete)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const CORE_FILES = ['util', 'unlock', 'conditions', 'save', 'world', 'lauf', 'flug', 'eisstock', 'kurven', 'platten', 'erinnerung', 'herz', 'sturm', 'liedtau', 'glutball', 'finale', 'pakete', 'drachenflug', 'schollen', 'schneeball', 'himmel', 'labyrinth', 'lichtfalle', 'schlange', 'quests', 'kampf', 'validate'].map(n => 'src/core/' + n + '.js');
const ENGINE_FILES = ['pixel', 'paint_tiles', 'paint_objects', 'paint_schloss', 'paint_wald', 'paint_stern', 'paint_dorf', 'paint_phoenix', 'paint_ruine', 'paint_gang', 'paint_vorhof', 'paint_heiligtum', 'paint_himmel', 'paint_chars', 'audio', 'input', 'render', 'dialog', 'szene', 'ui', 'battle', 'game', 'flugspiel', 'eisspiel', 'kurvenspiel', 'plattenspiel', 'erinnerungsspiel', 'raureifspiel', 'drachenspiel', 'glutballspiel', 'finalespiel', 'paketspiel', 'abspann', 'main'].map(n => 'src/engine/' + n + '.js');
const CORE_EXPORTS = ['paketNeu', 'paketDreh', 'paketPruefen', 'SAVE_VERSION', 'SAVE_KEY', 'TEST_KEY', 'berlinDate', 'unlockedDay', 'daysUntilStart', 'parseTestDay', 'hoursUntilNextDay', 'PROLOG_FLAGS',
  'checkCond', 'condsOk', 'pickTalk', 'newSave', 'migrateSave', 'storeLoad', 'storeWrite', 'exportCode', 'importCode',
  'blockedAt', 'findPath', 'naechsterRaum', 'LAUF', 'laufStrecke', 'laufNeuStand', 'laufSchritt', 'laufTreffer', 'laufTempo', 'laufBot', 'laufSimuliere', 'FLUG', 'flugPlan', 'flugNeuStand', 'flugSchritt', 'flugTempo', 'flugHilfe', 'flugBot', 'flugSimuliere', 'EIS', 'eisNeu', 'eisKehreNeu', 'eisWer', 'eisWurf', 'eisSchritt', 'eisRuht', 'eisRollen', 'eisWertung', 'eisKehreFertig', 'eisAbrechnen', 'eisZielWurf', 'eisPlan', 'eisPartie', 'eisZufall', 'KURVEN', 'KURVEN_GRAPH', 'kurvenSterne', 'kurvenReihe', 'kurvenWahl', 'PLATTEN', 'plattenWert', 'plattenPrim', 'plattenTraegt', 'plattenNeu', 'plattenSchritt', 'plattenWeg', 'plattenSpur', 'erinnerungWert', 'erinnerungRechnung', 'erinnerungOrdnung', 'erinnerungNeu', 'erinnerungLege', 'erinnerungSpur', 'erinnerungAnzeige', 'HERZ_KRAFT', 'herzSumme', 'herzLoesung', 'herzText', 'STURM', 'sturmPlan', 'sturmNeu', 'sturmSchritt', 'sturmBot', 'sturmSimuliere', 'sturmHilfe', 'liedtauNeu', 'liedtauWahl', 'liedtauStrophe', 'GLUT', 'glutNeu', 'glutSchritt', 'glutBot', 'glutSimuliere', 'glutHilfe', 'glutTraegt', 'glutZiel', 'finalNeu', 'finalWahl', 'finalSinge', 'RUF', 'rufHelle', 'rufTrifft', 'rufFenster', 'DRACHE', 'drachePlan', 'dracheNeu', 'dracheSchritt', 'dracheBot', 'dracheSimuliere', 'dracheHilfe', 'dracheLicht', 'dracheTrifft',
  'SCHOLLEN', 'schollenLanes', 'schollenIstScholle', 'schollenStufe', 'schollenStufeAnzeige', 'schollenTempo', 'schollenBaseSpeed', 'schollenReihe', 'schollenSpeedAt', 'schollenOffsetAt',
  'schollenOffRaw', 'schollenZustandVon', 'schollenSegmentAt', 'schollenDeckt', 'schollenBatInfo', 'schollenBatBlockiert', 'schollenHopBlockiert', 'schollenSimuliere', 'schollenBot',
  'SCHNEEBALL', 'schneeballNeu', 'schneeballSchritt', 'schneeballBot', 'schneeballSimuliere', 'schneeballHilfe', 'HIMMEL', 'himmelSchwenk', 'himmelSterne', 'himmelImKreuz', 'himmelRichtung',
  'LAB', 'labParse', 'labCellAt', 'labFeld', 'labSchritt', 'labWeg', 'labLoesbar', 'labRichtungen', 'labLoecherOhneWirkung',
  'LF', 'lfAnzahl', 'lfNachbarn', 'lfStart', 'lfDruecke', 'lfFertig', 'lfMinZuege', 'lfKlirrPlatz', 'lfBewege', 'lfLoesung', 'SCHL', 'schlNeu', 'schlLenke', 'schlSchritt', 'schlBotRichtung', 'schlVor',
  'kampfNeu', 'kampfZug', 'kampfLebend', 'kampfAktionen', 'kampfGruppeWaehlen', 'waermeMax', 'epFuerStufe', 'epGeben', 'stufeWaehlen', 'updateQuests', 'questComplete', 'allSecretIds', 'validateData'];

const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const readJson = p => {
  try { return JSON.parse(read(p)); } catch (e) { throw new Error('JSON-Fehler in ' + p + ': ' + e.message); }
};

function loadData() {
  const D = {
    welt: readJson('data/welt.json'), tiles: readJson('data/tiles.json'), objects: readJson('data/objects.json'),
    characters: readJson('data/characters.json'), dialogs: readJson('data/dialogs.json'), quests: readJson('data/quests.json'),
    musik: readJson('data/musik.json'), puzzles: readJson('data/puzzles.json'), zauber: readJson('data/zauber.json'), kampf: readJson('data/kampf.json'), karte: readJson('data/karte.json'),
    szenen: readJson('data/szenen.json'), lied: readJson('data/lied.json'), fuehrung: readJson('data/fuehrung.json'), hilfe: readJson('data/hilfe.json'), maps: {},
  };
  fs.readdirSync(path.join(ROOT, 'data/maps')).filter(f => f.endsWith('.json')).sort()
    .forEach(f => { D.maps[f.replace(/\.json$/, '')] = readJson('data/maps/' + f); });
  return D;
}

// Kern im Sandkasten laden; liefert die exportierten Funktionen
function loadCore(DATA) {
  const src = 'const DATA = ' + JSON.stringify(DATA) + ';\n' + CORE_FILES.map(read).join('\n') +
    '\n;({' + CORE_EXPORTS.join(',') + '})';
  const ctx = vm.createContext({ Intl, TextEncoder, TextDecoder, btoa, atob, Math, JSON, Date, console });
  return vm.runInContext(src, ctx, { filename: 'core.js' });
}

module.exports = { ROOT, CORE_FILES, ENGINE_FILES, read, loadData, loadCore };
