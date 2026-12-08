// ===== Wasserbecken-Schollen (Frogger-Prinzip): Charly hüpft mit dem Steuerkreuz über treibende Eisschollen =====
// Ebenen wechseln ab: Scholle, Ruhestreifen, Scholle, Ruhestreifen, … – P.stufen Schollen-Ebenen insgesamt.
// Auf einer Scholle treibt Charly mit ihr mit (wie ein Baumstamm); Richtung wechselt je Stufe, Tempo steigt.
// Treibt sie über den Rand oder hat sie zu lange keine Scholle unter den Füßen (GRACE): Sturz ins Wasser, von vorn.
// Kern-Test: schollenSimuliere. Reihen-Index "row": 0 = Startufer, 1..2*stufen-1 abwechselnd Scholle/Rast, letzter = Zielufer.
const SCHOLLEN = {
  COLS: 7,          // Spielfeldbreite in Welteinheiten (x von 0 bis COLS-1)
  GRACE: 0.35,      // kurze Gnadenzeit ohne Scholle unter den Füßen, bevor es als Sturz zählt
  FLOE_W: 1.5,       // Breite einer Scholle in Welteinheiten
  GAP_W: 1.3,        // Lücke zwischen zwei Schollen
  SCHRITT: 0.9,      // Seitenschritt pro Tastendruck
};

function schollenLanes(P) { return 2 * P.stufen + 1; }       // letzter Index = Zielufer
function schollenIstScholle(row) { return row % 2 === 1; }
function schollenStufe(row) { return (row + 1) / 2; }         // 1..P.stufen, nur für Scholle-Reihen sinnvoll

// Hilfe nach vielen Fehlversuchen: ab dem 4. Fehler etwas langsamer (höchstens 26 %)
function schollenTempo(P, fehl) { return fehl >= 4 ? Math.max(0.74, 1 - 0.09 * (fehl - 3)) : 1; }

// Stufe k (1..P.stufen): Richtung wechselt von Stufe zu Stufe, Tempo steigt mit der Stufe
function schollenReihe(P, row, faktor) {
  const k = schollenStufe(row), dir = k % 2 === 0 ? 1 : -1;
  const speed = ((P.speedStart || 0.6) + (k - 1) * (P.speedStep || 0.08)) * (faktor || 1);
  return { dir, speed };
}

// Deckt eine Scholle in Reihe row an der Stelle x zur Zeit t diese Stelle?
function schollenDeckt(P, row, x, t, faktor) {
  const { dir, speed } = schollenReihe(P, row, faktor), periode = SCHOLLEN.FLOE_W + SCHOLLEN.GAP_W;
  const phase = ((x - dir * speed * t) % periode + periode) % periode;
  return phase < SCHOLLEN.FLOE_W;
}

// Spielt einen Durchgang durch; spieler(S, t, P, faktor, lanes) liefert 'up'/'down'/'left'/'right'/null je Tipp.
// HOP_COOLDOWN: ein Mitspieler kann nicht schneller tippen, als ein Mensch realistisch das Steuerkreuz drückt.
function schollenSimuliere(P, spieler, faktor) {
  const lanes = schollenLanes(P), S = { row: 0, x: (SCHOLLEN.COLS - 1) / 2 }, HOP_COOLDOWN = 0.18;
  let t = 0, grace = SCHOLLEN.GRACE, cd = 0;
  const DT = 1 / 60;
  for (let i = 0; i < 200000; i++) {
    t += DT; cd -= DT;
    if (cd <= 0) {
      const mv = spieler(S, t, P, faktor, lanes);
      if (mv) {
        cd = HOP_COOLDOWN;
        if (mv === 'up' && S.row < lanes - 1) S.row++;
        else if (mv === 'down' && S.row > 0) S.row--;
        else if (mv === 'left') S.x = Math.max(0, S.x - SCHOLLEN.SCHRITT);
        else if (mv === 'right') S.x = Math.min(SCHOLLEN.COLS - 1, S.x + SCHOLLEN.SCHRITT);
      }
    }
    if (schollenIstScholle(S.row)) {
      if (schollenDeckt(P, S.row, S.x, t, faktor)) {
        grace = SCHOLLEN.GRACE;
        const { dir, speed } = schollenReihe(P, S.row, faktor);
        S.x += dir * speed * DT;
      } else grace -= DT;
      if (grace <= 0 || S.x < 0 || S.x > SCHOLLEN.COLS - 1) return { ziel: false, row: S.row };
    } else grace = SCHOLLEN.GRACE;
    if (S.row >= lanes - 1) return { ziel: true };
  }
  return { ziel: false, row: S.row };
}

// Ein einfacher Mitspieler für Tests: hüpft vorwärts, solange eine Scholle unter ihm ist,
// sonst sucht er seitlich die nächste Scholle in der aktuellen Reihe.
function schollenBot(S, t, P, faktor) {
  if (!schollenIstScholle(S.row)) return 'up';
  if (schollenDeckt(P, S.row, S.x, t, faktor)) return 'up';
  for (let d = 1; d <= 7; d++) {
    const r = S.x + d * SCHOLLEN.SCHRITT, l = S.x - d * SCHOLLEN.SCHRITT;
    if (r <= SCHOLLEN.COLS - 1 && schollenDeckt(P, S.row, r, t, faktor)) return 'right';
    if (l >= 0 && schollenDeckt(P, S.row, l, t, faktor)) return 'left';
  }
  return null;
}
