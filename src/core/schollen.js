// ===== Wasserbecken-Schollen (Frogger-Prinzip): Charly hüpft mit dem Steuerkreuz über treibende Eisschollen =====
// Die Schollen-Reihen laufen nicht mehr strikt im Wechsel mit Ruhestreifen: RUNS legt fest, wie viele
// Schollen-Reihen jeweils OHNE Ruhestreifen aufeinanderfolgen (auch mal 4–5 hintereinander) – nur zwischen
// den einzelnen Läufen liegt noch ein einzelner Ruhestreifen. Auf einer Scholle treibt Charly mit ihr mit
// (wie ein Baumstamm); das Tempo jeder Reihe schwankt unregelmäßig und steigt von Lauf zu Lauf an.
// Jede einzelne Scholle hat ihren eigenen Rhythmus: fest – beginnt zu sinken – kurz ganz weg – taucht wieder auf.
// Ein paar Holzstücke schwimmen mit, sinken aber nie. Über den Ruhestreifen fliegen ab und zu Fledermäuse –
// springt man gerade hinein, wird der Sprung abgewehrt und man bleibt auf der Scholle stehen.
// Treibt sie über den Rand oder hat sie zu lange keine Scholle unter den Füßen (GRACE): Sturz ins Wasser, von vorn.
// Kern-Test: schollenSimuliere. Reihen-Index "row": 0 = Startufer, 1..lanes-2 nach MUSTER, letzter = Zielufer.
const SCHOLLEN = {
  COLS: 9,          // Spielfeldbreite in Welteinheiten (x von 0 bis COLS-1)
  GRACE: 0.35,      // kurze Gnadenzeit ohne Scholle unter den Füßen, bevor es als Sturz zählt
  FLOE_W: 1.6,       // Breite einer Scholle in Welteinheiten
  GAP_W: 0.9,        // Lücke zwischen zwei Schollen
  SCHRITT: 0.9,      // Seitenschritt pro Tastendruck
  AMPL: 0.35,        // wie stark das Tempo einer Reihe unregelmäßig schwankt (Anteil der Grundgeschwindigkeit)
  SINK_SOLID: 2.4,   // Sekunden, die eine Scholle fest ist, bevor sie zu sinken beginnt
  SINK_WARN: 0.35,   // Sekunden, die sie sichtbar sinkt, aber noch trägt
  SINK_GONE: 0.55,   // Sekunden, die sie danach ganz weg ist, bevor sie neu auftaucht
  BAT_W: 0.9,        // Breite einer Fledermaus beim Überflug
};

// RUNS: Länge jedes Schollen-Laufs in der Reihenfolge, wie sie überwunden werden; zwischen zwei Läufen
// liegt genau ein Ruhestreifen (nicht mehr nach jeder einzelnen Scholle). 2+4+3+5 = 14 Schollen-Reihen,
// nur 3 Ruhestreifen statt früher 8 – und zweimal ein langer Lauf von 4 bzw. 5 Reihen ohne Pause dazwischen.
const SCHOLLEN_RUNS = [2, 4, 3, 5];
const SCHOLLEN_MUSTER = [], SCHOLLEN_STUFE_VON = [];
(() => {
  let k = 0;
  SCHOLLEN_RUNS.forEach((n, gi) => {
    for (let j = 0; j < n; j++) { k++; SCHOLLEN_MUSTER.push('S'); SCHOLLEN_STUFE_VON.push(k); }
    if (gi < SCHOLLEN_RUNS.length - 1) { SCHOLLEN_MUSTER.push('R'); SCHOLLEN_STUFE_VON.push(0); }
  });
})();
const SCHOLLEN_TOTAL_STUFEN = SCHOLLEN_RUNS.reduce((a, b) => a + b, 0);
const SCHOLLEN_ERSTER_RUHESTREIFEN = SCHOLLEN_MUSTER.indexOf('R') + 1;   // erste Reihe, die noch kein Lauf ist

function schollenLanes(P) { return SCHOLLEN_MUSTER.length + 2; }       // letzter Index = Zielufer
function schollenIstScholle(row) { return row >= 1 && row <= SCHOLLEN_MUSTER.length && SCHOLLEN_MUSTER[row - 1] === 'S'; }
function schollenStufe(row) { return SCHOLLEN_STUFE_VON[row - 1]; }    // 1..SCHOLLEN_TOTAL_STUFEN, nur für Scholle-Reihen sinnvoll
// Anzeige "Stufe N von TOTAL" auch auf Ruhestreifen/Ufer sinnvoll: zeigt dort die nächste bevorstehende
// Schollen-Stufe (am Zielufer die letzte).
function schollenStufeAnzeige(row) {
  if (schollenIstScholle(row)) return schollenStufe(row);
  for (let r = row + 1; r <= SCHOLLEN_MUSTER.length; r++) if (SCHOLLEN_MUSTER[r - 1] === 'S') return SCHOLLEN_STUFE_VON[r - 1];
  return SCHOLLEN_TOTAL_STUFEN;
}

// Hilfe nach vielen Fehlversuchen: ab dem 4. Fehler etwas langsamer (höchstens 26 %)
function schollenTempo(P, fehl) { return fehl >= 4 ? Math.max(0.74, 1 - 0.09 * (fehl - 3)) : 1; }

// Grundgeschwindigkeit einer Stufe (steigt mit der Stufe); die tatsächliche, schwankende Geschwindigkeit
// liefert schollenSpeedAt, die zurückgelegte Strecke schollenOffsetAt.
function schollenBaseSpeed(P, row, faktor) {
  const k = schollenStufe(row);
  return ((P.speedStart || 0.6) + (k - 1) * (P.speedStep || 0.08)) * (faktor || 1);
}
// Jede Reihe schwankt mit ihrer eigenen Frequenz/Phase – daher wirkt das Treiben unregelmäßig statt gleichförmig.
function schollenOsc(row) { return { w: 0.35 + 0.17 * (row % 4), phi: (row * 2.07) % (2 * Math.PI) }; }
// Stufe k (1..P.stufen): Richtung wechselt von Stufe zu Stufe, Grundtempo steigt mit der Stufe
function schollenReihe(P, row, faktor) {
  const k = schollenStufe(row), dir = k % 2 === 0 ? 1 : -1;
  return { dir, speed: schollenBaseSpeed(P, row, faktor) };
}
// Momentane Geschwindigkeit einer Reihe zur Zeit t (schwankt unregelmäßig um die Grundgeschwindigkeit)
function schollenSpeedAt(P, row, faktor, t) {
  const base = schollenBaseSpeed(P, row, faktor), { w, phi } = schollenOsc(row);
  return base * (1 + SCHOLLEN.AMPL * Math.sin(w * t + phi));
}
// Zurückgelegte Strecke seit t=0 (geschlossene Form des Integrals der schwankenden Geschwindigkeit)
function schollenOffsetAt(P, row, faktor, t) {
  const base = schollenBaseSpeed(P, row, faktor), { w, phi } = schollenOsc(row);
  return base * t + (base * SCHOLLEN.AMPL / w) * (Math.cos(phi) - Math.cos(w * t + phi));
}
// Versatz der Reihe row zur Zeit t, auf eine Periode gebracht (0..periode) – gemeinsame Rechnung für
// Treffer-Test und Zeichnung, damit beide dieselben Schollen an derselben Stelle sehen.
function schollenOffRaw(P, row, faktor, t) {
  const { dir } = schollenReihe(P, row, faktor), periode = SCHOLLEN.FLOE_W + SCHOLLEN.GAP_W;
  const off = dir * schollenOffsetAt(P, row, faktor, t);
  return ((off % periode) + periode) % periode;
}
// Ist Stück Nummer k in Reihe row Treibholz (sinkt nie) oder Eis, und wenn Eis: in welchem Rhythmus
// gerade ('fest' trägt, 'sinkt' trägt noch, 'weg' trägt nicht)? Nachbar-Schollen (k und k±1) sind
// absichtlich gegeneinander versetzt (Drittel-Takt): so ist nie eine Scholle UND ihre beiden Nachbarn
// gleichzeitig weg – man kann sich also immer mit einem Schritt zur Seite retten.
function schollenZustandVon(row, k, t) {
  const holz = ((row * 131 + k * 977) % 5 + 5) % 5 === 0;
  if (holz) return { holz, zustand: 'fest' };
  const ZYKLUS = SCHOLLEN.SINK_SOLID + SCHOLLEN.SINK_WARN + SCHOLLEN.SINK_GONE, drittel = ZYKLUS / 3;
  const phase = (((k % 3) + 3) % 3) * drittel + (row * 1.63) % ZYKLUS;
  const tc = ((t + phase) % ZYKLUS + ZYKLUS) % ZYKLUS;
  return { holz, zustand: tc < SCHOLLEN.SINK_SOLID ? 'fest' : tc < SCHOLLEN.SINK_SOLID + SCHOLLEN.SINK_WARN ? 'sinkt' : 'weg' };
}
// Welches Stück (Scholle oder Treibholz) deckt an Reihe row zur Zeit t die Stelle x, und in welchem
// Zustand ist es gerade: 'fest' (trägt), 'sinkt' (trägt noch, sieht man schon), 'weg' (trägt nicht).
function schollenSegmentAt(P, row, x, t, faktor) {
  const periode = SCHOLLEN.FLOE_W + SCHOLLEN.GAP_W, offRaw = schollenOffRaw(P, row, faktor, t);
  const phase = ((x - offRaw) % periode + periode) % periode;
  if (phase >= SCHOLLEN.FLOE_W) return null;
  const k = Math.floor((x - offRaw) / periode + 1e-9);
  return { k, ...schollenZustandVon(row, k, t) };
}
// Trägt an Reihe row die Stelle x zur Zeit t gerade (Scholle oder Treibholz da und nicht gerade weg)?
function schollenDeckt(P, row, x, t, faktor) { const s = schollenSegmentAt(P, row, x, t, faktor); return !!s && s.zustand !== 'weg'; }

// Fledermäuse über den Ruhestreifen: fliegen von Zeit zu Zeit einmal quer durch die Reihe.
// Das Startufer, das Zielufer und der allererste Ruhestreifen bleiben bewusst sicher (Eingewöhnung).
function schollenBatInfo(row, t, lanes) {
  if (row === 0 || row === SCHOLLEN_ERSTER_RUHESTREIFEN || row === lanes - 1 || schollenIstScholle(row)) return null;
  const ZYKLUS = 4.5 + (row % 3) * 0.7, PHASE = (row * 1.731) % ZYKLUS, FLUG = 1.6;
  const tc = ((t + PHASE) % ZYKLUS + ZYKLUS) % ZYKLUS;
  if (tc >= FLUG) return { active: false };
  const dir = Math.floor(row / 2) % 2 === 0 ? 1 : -1, frac = tc / FLUG;
  return { active: true, dir, x: dir > 0 ? frac * (SCHOLLEN.COLS - 1) : (SCHOLLEN.COLS - 1) * (1 - frac) };
}
function schollenBatBlockiert(row, x, t, lanes) {
  const info = schollenBatInfo(row, t, lanes);
  return !!(info && info.active && Math.abs(x - info.x) < SCHOLLEN.BAT_W);
}
// Darf man gerade auf Reihe "ziel" hüpfen, oder fliegt dort im Moment eine Fledermaus vorbei?
function schollenHopBlockiert(ziel, x, t, lanes) { return !schollenIstScholle(ziel) && ziel !== lanes - 1 && schollenBatBlockiert(ziel, x, t, lanes); }

// Spielt einen Durchgang durch; spieler(S, t, P, faktor, lanes) liefert 'up'/'down'/'left'/'right'/null je Tipp.
// HOP_COOLDOWN: ein Mitspieler kann nicht schneller tippen, als ein Mensch realistisch das Steuerkreuz drückt.
function schollenSimuliere(P, spieler, faktor) {
  const lanes = schollenLanes(P), S = { row: 0, x: (SCHOLLEN.COLS - 1) / 2 }, HOP_COOLDOWN = 0.18;
  let t = 0, grace = SCHOLLEN.GRACE, cd = 0;
  const DT = 1 / 60;
  for (let i = 0; i < 400000; i++) {
    t += DT; cd -= DT;
    if (cd <= 0) {
      const mv = spieler(S, t, P, faktor, lanes);
      if (mv) {
        cd = HOP_COOLDOWN;
        if (mv === 'up' && S.row < lanes - 1 && !schollenHopBlockiert(S.row + 1, S.x, t, lanes)) S.row++;
        else if (mv === 'down' && S.row > 0 && !schollenHopBlockiert(S.row - 1, S.x, t, lanes)) S.row--;
        else if (mv === 'left') S.x = Math.max(0, S.x - SCHOLLEN.SCHRITT);
        else if (mv === 'right') S.x = Math.min(SCHOLLEN.COLS - 1, S.x + SCHOLLEN.SCHRITT);
      }
    }
    if (schollenIstScholle(S.row)) {
      if (schollenDeckt(P, S.row, S.x, t, faktor)) {
        grace = SCHOLLEN.GRACE;
        const { dir } = schollenReihe(P, S.row, faktor);
        S.x += dir * schollenSpeedAt(P, S.row, faktor, t) * DT;
      } else grace -= DT;
      if (grace <= 0 || S.x < 0 || S.x > SCHOLLEN.COLS - 1) return { ziel: false, row: S.row };
    } else grace = SCHOLLEN.GRACE;
    if (S.row >= lanes - 1) return { ziel: true };
  }
  return { ziel: false, row: S.row };
}

// Ein einfacher Mitspieler für Tests: hüpft vorwärts, solange etwas Tragendes unter ihm ist und keine
// Fledermaus im Weg ist, sonst sucht er seitlich die nächste tragende Stelle in der aktuellen Reihe.
function schollenBot(S, t, P, faktor, lanes) {
  if (!schollenIstScholle(S.row)) return schollenHopBlockiert(Math.min(S.row + 1, lanes - 1), S.x, t, lanes) ? null : 'up';
  if (schollenDeckt(P, S.row, S.x, t, faktor)) return schollenHopBlockiert(Math.min(S.row + 1, lanes - 1), S.x, t, lanes) ? null : 'up';
  for (let d = 1; d <= 10; d++) {
    const r = S.x + d * SCHOLLEN.SCHRITT, l = S.x - d * SCHOLLEN.SCHRITT;
    if (r <= SCHOLLEN.COLS - 1 && schollenDeckt(P, S.row, r, t, faktor)) return 'right';
    if (l >= 0 && schollenDeckt(P, S.row, l, t, faktor)) return 'left';
  }
  return null;
}
