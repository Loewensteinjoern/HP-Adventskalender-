// ===== Schneeballschlacht (N07): Spielregeln ohne Grafik =====
// Unten steht Charly in einer von fünf Spalten und weicht mit ◀ ▶ aus; A wirft geradeaus nach oben.
// Oben tauchen die Tannenhirsche hinter ihren Schneeburgen auf, zielen auf Charlys Spalte und werfen.
// Ein Schatten zeigt, wo ihr Ball landet. Genug Treffer: Durchgang geschafft. Zu oft erwischt: Durchgang von vorn.
const SCHNEEBALL = {
  COLS: 5,
  DT: 1 / 60,
  FLUG: 0.5,        // so lange fliegt Charlys Ball bis zu den Schneeburgen
  NACHLADEN: 0.35,  // so schnell kann Charly wieder werfen
  LEBEN: 3,         // so oft darf Charly pro Durchgang getroffen werden
  WACKELN: 0.5,     // nach einem Treffer: so lange schüttelt sich Charly (dabei trifft sie kein weiterer Ball)
};

function schneeballRng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Hilfe nach vielen Fehlversuchen im selben Durchgang: ab dem 3. Fehler fliegen die Bälle etwas langsamer (höchstens 30 %)
function schneeballHilfe(fehl) { return fehl >= 3 ? Math.min(1.3, 1 + 0.1 * (fehl - 2)) : 1; }

function schneeballNeu(P, r, seed, hilfe) {
  const R = P.runden[r], rnd = schneeballRng(seed || 1), h = hilfe || 1;
  const gegner = R.werfer.map((name, i) => ({ name, col: -1, phase: 'weg', t: 0, warte: 0.8 + i * 1.1 + rnd() * 0.4, warf: 0, getroffen: 0,
    doppel: (R.doppel || []).indexOf(name) >= 0 }));
  return { t: 0, x: (SCHNEEBALL.COLS - 1) / 2, cd: 0, wackeln: 0, treffer: 0, autsch: 0, ziel: R.ziel, leben: P.leben || SCHNEEBALL.LEBEN,
    oben: R.oben * h, zielen: R.zielen * h, flug: R.flug * h, pause: R.pause, wuerfe: R.wuerfe || 1, abstand: (R.abstand || 0.6) * h,
    hilfe: h, gegner, baelle: [], spritzer: [], ev: [], ende: null, rnd };
}

function schneeballFreieSpalte(S, ohne) {
  const belegt = S.gegner.filter(g => g !== ohne && g.phase === 'oben').map(g => g.col);
  const frei = []; for (let c = 0; c < SCHNEEBALL.COLS; c++) if (belegt.indexOf(c) < 0 && c !== ohne.col) frei.push(c);
  return frei[Math.floor(S.rnd() * frei.length)];
}

// Ein Rechenschritt. ein = { links, rechts, wurf } (jeweils „gerade gedrückt“)
function schneeballSchritt(S, dt, ein) {
  if (S.ende) return;
  S.t += dt; S.cd = Math.max(0, S.cd - dt); S.wackeln = Math.max(0, S.wackeln - dt);
  ein = ein || {};
  if (ein.links && S.x > 0) S.x--;
  if (ein.rechts && S.x < SCHNEEBALL.COLS - 1) S.x++;
  if (ein.wurf && S.cd <= 0) { S.baelle.push({ von: 'charly', col: S.x, t0: S.t, dauer: SCHNEEBALL.FLUG }); S.cd = SCHNEEBALL.NACHLADEN; S.geworfen = (S.geworfen || 0) + 1; S.ev.push('wurf'); }
  S.gegner.forEach(g => {
    g.t += dt;
    if (g.phase === 'weg') {
      if (g.t >= g.warte) { g.col = schneeballFreieSpalte(S, g); g.phase = 'oben'; g.t = 0; g.warf = 0; S.ev.push('auftauchen'); }
    } else {
      // zielt auf Charlys Spalte; ein Doppelwerfer wirft zwei Bälle nebeneinander (der zweite landet in einer Nachbarspalte)
      if (g.warf < S.wuerfe && g.t >= S.zielen + g.warf * S.abstand) {
        g.warf++;
        S.baelle.push({ von: 'gegner', wer: g.name, ab: g.col, col: S.x, t0: S.t, dauer: S.flug });
        if (g.doppel) { const n = S.x === 0 ? 1 : S.x === SCHNEEBALL.COLS - 1 ? S.x - 1 : S.x + (S.rnd() < 0.5 ? -1 : 1); S.baelle.push({ von: 'gegner', wer: g.name, ab: g.col, col: n, t0: S.t, dauer: S.flug }); }
        S.ev.push('gegnerwurf');
      }
      if (g.t >= S.oben) { g.phase = 'weg'; g.t = 0; g.warte = S.pause[0] + S.rnd() * (S.pause[1] - S.pause[0]); }
    }
  });
  S.baelle = S.baelle.filter(b => {
    if (S.t - b.t0 < b.dauer) return true;
    if (b.von === 'charly') {
      const g = S.gegner.find(x => x.phase === 'oben' && x.col === b.col);
      if (g) { S.treffer++; g.phase = 'weg'; g.t = 0; g.getroffen = S.t; g.warte = S.pause[1] + 0.3; S.ev.push('treffer'); S.spritzer.push({ col: b.col, oben: true, t0: S.t, wer: g.name }); }
      else { S.ev.push('daneben'); S.spritzer.push({ col: b.col, oben: true, t0: S.t }); }
    } else if (b.col === S.x && S.wackeln <= 0) {
      S.autsch++; S.wackeln = SCHNEEBALL.WACKELN; S.ev.push('autsch'); S.spritzer.push({ col: b.col, oben: false, t0: S.t, charly: true });
    } else S.spritzer.push({ col: b.col, oben: false, t0: S.t });
    return false;
  });
  S.spritzer = S.spritzer.filter(s => S.t - s.t0 < 0.6);
  if (S.treffer >= S.ziel) S.ende = 'sieg';
  else if (S.autsch >= S.leben) S.ende = 'verloren';
}

// Ein einfacher Mitspieler für die Tests: weicht Bällen aus, die bald in seiner Spalte landen, und wirft auf Tannenhirsche,
// die noch lange genug oben bleiben. Er drückt höchstens alle `reaktion` Sekunden eine Taste (wie ein Mensch).
function schneeballBot(reaktion) {
  let warte = 0;
  return S => {
    warte -= SCHNEEBALL.DT; if (warte > 0) return {};
    const gefahr = c => Math.min(Infinity, ...S.baelle.filter(b => b.von === 'gegner' && b.col === c).map(b => b.dauer - (S.t - b.t0)));
    const sicher = c => gefahr(c) > 0.55;
    const schritt = ziel => { warte = reaktion; return ziel < S.x ? { links: true } : ziel > S.x ? { rechts: true } : {}; };
    if (!sicher(S.x)) {
      // nächste Spalte, die sicher bleibt, bis man dort ist
      for (let d = 1; d < SCHNEEBALL.COLS; d++) {
        const wahl = [S.x - d, S.x + d].filter(c => c >= 0 && c < SCHNEEBALL.COLS && gefahr(c) > 0.55 + d * reaktion);
        if (wahl.length) return schritt(wahl[0]);
      }
    }
    const ziel = S.gegner.filter(g => g.phase === 'oben' && S.oben - g.t > SCHNEEBALL.FLUG + Math.abs(g.col - S.x) * reaktion + 0.05)
      .sort((a, b) => Math.abs(a.col - S.x) - Math.abs(b.col - S.x))[0];
    if (ziel && ziel.col === S.x && S.cd <= 0 && !S.baelle.some(b => b.von === 'charly' && b.col === S.x)) { warte = reaktion; return { wurf: true }; }
    if (ziel && ziel.col !== S.x) { const n = S.x + Math.sign(ziel.col - S.x); if (sicher(n)) return schritt(n); }
    return {};
  };
}

// Spielt einen Durchgang durch; Ergebnis: { ende: 'sieg' | 'verloren' | null, treffer, autsch, t }
function schneeballSimuliere(P, r, spieler, seed, hilfe) {
  const S = schneeballNeu(P, r, seed, hilfe);
  for (let i = 0; i < 60 * 240 && !S.ende; i++) { schneeballSchritt(S, SCHNEEBALL.DT, spieler(S)); S.ev.length = 0; }
  return { ende: S.ende, treffer: S.treffer, autsch: S.autsch, t: S.t };
}
