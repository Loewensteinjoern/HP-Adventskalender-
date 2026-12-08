// ===== Wasserbecken-Schollen (wie Crossy Road): Hüpfen in vier Richtungen über treibende Eisschollen =====
// Draufsicht, Steuerkreuz bewegt Charly über ein Feld aus Spalten (COLS) und Reihen (1..rows, dazwischen Wasser).
// Jede Reihe hat Schollen, die seitlich treiben (Richtung wechselt je Reihe) und mit jeder Reihe schneller werden.
// Steht Charly zu lange ohne Scholle unter sich, fällt sie ins Wasser (kurze Gnadenzeit GRACE). Kern-Test: schollenSimuliere.
const SCHOLLEN = {
  COLS: 7,
  GRACE: 0.35,     // kurze Gnadenzeit, bevor ein Fehltritt als Sturz ins Wasser zählt
  FLOE_W: 1.5,     // Breite einer Scholle in Spalten
  GAP_W: 1.3,      // Lücke zwischen zwei Schollen in Spalten
};

// Hilfe nach vielen Fehlversuchen: ab dem 4. Fehler etwas langsamer (höchstens 26 %)
function schollenTempo(P, fehl) { return fehl >= 4 ? Math.max(0.74, 1 - 0.09 * (fehl - 3)) : 1; }

// Reihe r (1..P.rows): Richtung wechselt von Reihe zu Reihe, Tempo steigt mit der Reihe
function schollenReihe(P, r, faktor) {
  const dir = r % 2 === 0 ? 1 : -1;
  const speed = ((P.speedStart || 0.6) + (r - 1) * (P.speedStep || 0.045)) * (faktor || 1);
  return { dir, speed };
}

// Deckt eine Scholle in Reihe r zur Zeit t die Spalte col?
function schollenDeckt(P, r, col, t, faktor) {
  const { dir, speed } = schollenReihe(P, r, faktor), periode = SCHOLLEN.FLOE_W + SCHOLLEN.GAP_W;
  const phase = ((col - dir * speed * t) % periode + periode) % periode;
  return phase < SCHOLLEN.FLOE_W;
}

// Spielt einen Durchgang durch; spieler(S, t, P, faktor) liefert 'up'/'down'/'left'/'right'/null pro Schritt.
// HOP_COOLDOWN: ein Mitspieler kann nicht schneller tippen, als ein Mensch realistisch das Steuerkreuz drückt.
function schollenSimuliere(P, spieler, faktor) {
  const S = { row: 0, col: Math.floor((SCHOLLEN.COLS - 1) / 2) }, HOP_COOLDOWN = 0.18;
  let t = 0, grace = SCHOLLEN.GRACE, cd = 0;
  const DT = 1 / 60;
  for (let i = 0; i < 120000; i++) {
    t += DT; cd -= DT;
    if (cd <= 0) {
      const mv = spieler(S, t, P, faktor);
      if (mv) {
        cd = HOP_COOLDOWN;
        if (mv === 'up' && S.row < P.rows + 1) S.row++;
        else if (mv === 'down' && S.row > 0) S.row--;
        else if (mv === 'left' && S.col > 0) S.col--;
        else if (mv === 'right' && S.col < SCHOLLEN.COLS - 1) S.col++;
      }
    }
    if (S.row >= 1 && S.row <= P.rows) {
      if (schollenDeckt(P, S.row, S.col, t, faktor)) grace = SCHOLLEN.GRACE;
      else { grace -= DT; if (grace <= 0) return { ziel: false, row: S.row }; }
    } else grace = SCHOLLEN.GRACE;
    if (S.row >= P.rows + 1) return { ziel: true };
  }
  return { ziel: false, row: S.row };
}

// Ein einfacher Mitspieler für Tests: hüpft vorwärts, solange eine Scholle unter ihm ist,
// sonst sucht er seitlich die nächste Scholle in der aktuellen Reihe.
function schollenBot(S, t, P, faktor) {
  if (S.row >= 1 && S.row <= P.rows && !schollenDeckt(P, S.row, S.col, t, faktor)) {
    for (let d = 1; d < SCHOLLEN.COLS; d++) {
      if (S.col + d < SCHOLLEN.COLS && schollenDeckt(P, S.row, S.col + d, t, faktor)) return 'right';
      if (S.col - d >= 0 && schollenDeckt(P, S.row, S.col - d, t, faktor)) return 'left';
    }
    return null;
  }
  return 'up';
}
