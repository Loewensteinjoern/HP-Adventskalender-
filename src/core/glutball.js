// ===== Glutball (Q24): Regeln ohne Grafik =====
// Zwei Mannschaften mit je drei Fliegern auf Besen. Glutbälle müssen durch das Tor am Rand der Gegner.
// Spieler 0 = Charly (Eingabe), 1 = Jörn (Feld), 2 = Finn (Tor); 3, 4 = Feld, 5 = Tor der Gegner.
// Bernfuchs (Team 0) spielt von links nach rechts. Fangen geht von selbst durch Berühren.
// Mit Ball:  A = Wurf aufs Tor (▲/▼ gehalten = obere/untere Ecke), B = Pass zum freien Mitspieler.
// Ohne Ball: A = Ball stibitzen (nah am Gegner), B = „Hier!“ rufen, dann passt der Mitspieler.
// Drei Drittel. Wer ein Drittel verliert, spielt nur dieses noch einmal; bei Gleichstand entscheidet das nächste Tor.
const GLUT = { DT: 1 / 60, W: 480, H: 236, TOR: 38, RAUM: 60, TEMPO: 128, WURF: 330, FANG: 17, GRIFF: 34, RUF: 1.2 };
function glutZufall(seed) { let s = (seed || 1) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
// Hilfe nach verlorenen Dritteln: Die Gegner werden langsamer (höchstens 30 %)
function glutHilfe(fehl) { return 1 - 0.1 * Math.max(0, Math.min(3, fehl || 0)); }
function glutNeu(A, seed, hilfe) {
  const rnd = glutZufall((seed || 1) * 7919), H = GLUT.H, W = GLUT.W;
  const sp = (team, rolle, x, y) => ({ team, rolle, x, y, vx: 0, vy: 0, dir: team ? -1 : 1, seit: 0, nah: 0, starr: 0, griff: 0, schutz: 0, versatz: 0, versatzT: 0 });
  const S = { t: 0, dauer: A.dauer, tore: [0, 0], rnd, tempo: (A.gegner || 1) * (hilfe || 1), griffT: (A.griff || 0.8) / (hilfe || 1), ruf: 0, verl: false, fertig: null, ereignis: [], baelle: [],
    spieler: [sp(0, 'charly', 150, H / 2), sp(0, 'feld', 120, 60), sp(0, 'tor', 34, H / 2), sp(1, 'feld', W - 150, 70), sp(1, 'feld', W - 150, H - 70), sp(1, 'tor', W - 34, H / 2)] };
  for (let i = 0; i < A.baelle; i++) S.baelle.push(glutBall(S, i, A.gold && i === A.baelle - 1 ? 2 : 1));
  return S;
}
function glutBall(S, i, wert) { return { i, wert, x: GLUT.W / 2, y: GLUT.H * (S.rnd() < 0.5 ? 0.3 : 0.7), vx: 0, vy: 0, wer: -1, von: -1, frei: 0, warte: 0.6 + i * 1.4 }; }
function glutTraegt(S, i) { return S.baelle.find(b => b.wer === i) || null; }
function glutAbstand(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function glutTorX(team) { return team ? GLUT.W : 0; } // Tor, das dieses Team verteidigt
function glutLos(S, b, x, y, v) {
  const p = S.spieler[b.wer], d = Math.max(1, Math.hypot(x - p.x, y - p.y));
  b.von = b.wer; b.wer = -1; b.frei = 0; b.vx = (x - p.x) / d * v; b.vy = (y - p.y) / d * v; b.x = p.x + b.vx / v * 12; b.y = p.y + b.vy / v * 12; p.seit = 0;
}
// Wohin ein Wurf zielt: ecke −1 oben, 0 gerade (auf eigener Höhe, höchstens bis zum Torrand), 1 unten
function glutZiel(p, ecke) {
  const m = GLUT.H / 2, r = GLUT.TOR - 10;
  return { x: p.team ? 0 : GLUT.W, y: ecke ? m + ecke * r : clamp(p.y, m - r, m + r) };
}
// Bester Mitspieler für einen Pass: weit vorn und ohne Gegner in der Nähe
function glutPassZiel(S, i) {
  const p = S.spieler[i], s = p.team ? -1 : 1; let best = null, w = -1e9;
  S.spieler.forEach((q, j) => {
    if (j === i || q.team !== p.team || glutTraegt(S, j)) return;
    const eng = Math.min(...S.spieler.filter(g => g.team !== p.team).map(g => glutAbstand(g, q)));
    const wert = s * q.x + Math.min(eng, 80) - (q.rolle === 'tor' ? 150 : 0); if (wert > w) { w = wert; best = j; }
  });
  return best;
}
function glutPass(S, b, j) {
  const p = S.spieler[b.wer], q = S.spieler[j], v = 260, t = glutAbstand(p, q) / v;
  glutLos(S, b, clamp(q.x + q.vx * t * 0.8, 20, GLUT.W - 20), clamp(q.y + q.vy * t * 0.8, 10, GLUT.H - 10), v); b.an = j;
}
// Wunschrichtung eines Mitspielers der KI: {x, y} als Zielpunkt
function glutDenk(S, i, dt) {
  const p = S.spieler[i], s = p.team ? -1 : 1, eigen = glutTorX(p.team), fern = GLUT.W - eigen, H = GLUT.H, b = glutTraegt(S, i), gegner = S.spieler.filter(q => q.team !== p.team);
  p.versatzT -= dt; if (p.versatzT <= 0) { p.versatzT = 0.9 + S.rnd() * 1.1; p.versatz = (S.rnd() * 2 - 1) * 75; }
  if (b) {
    p.seit += dt;
    const eng = Math.min(...gegner.map(q => glutAbstand(q, p))), dist = Math.abs(fern - p.x);
    if (p.team === 0 && S.ruf > 0 && p.seit > 0.15) { S.ruf = 0; glutPass(S, b, 0); S.ereignis.push('pass'); return p; }
    if (p.rolle === 'tor') { if (p.seit > 0.7) { const j = glutPassZiel(S, i); if (j !== null) { glutPass(S, b, j); S.ereignis.push('pass'); } } return { x: eigen + s * 40, y: p.y }; }
    if (dist < 150 && p.seit > 0.55 + (p.team ? 0.25 : 0.5)) {
      const t = gegner.find(q => q.rolle === 'tor'), ecke = t.y > H / 2 ? -1 : 1, z = glutZiel(p, S.rnd() < 0.7 ? ecke : 0);
      glutLos(S, b, z.x, z.y + (S.rnd() * 2 - 1) * (p.team ? 20 : 30), GLUT.WURF * (p.team ? 0.85 : 0.8)); S.ereignis.push('wurf'); return p;
    }
    if (eng < 32 && p.seit > 0.5 && S.rnd() < dt * 1.6) { const j = glutPassZiel(S, i); if (j !== null && S.spieler[j].rolle !== 'tor') { glutPass(S, b, j); S.ereignis.push('pass'); return p; } }
    return { x: fern - s * 100, y: clamp(H / 2 + p.versatz, 24, H - 24) };
  }
  p.seit = 0;
  const lose = S.baelle.filter(x => x.wer < 0 && x.warte <= 0), feind = S.baelle.filter(x => x.wer >= 0 && S.spieler[x.wer].team !== p.team);
  if (p.rolle === 'tor') {
    // Torhüter: bleibt vor dem Tor und folgt dem gefährlichsten Ball – langsam, darum lohnt sich Antäuschen
    const g = S.baelle.filter(x => x.warte <= 0).sort((a, c) => Math.abs(a.x - eigen) - Math.abs(c.x - eigen))[0];
    if (g && g.wer < 0 && Math.abs(g.x - eigen) < 90 && Math.hypot(g.vx, g.vy) < 90) return g;
    return { x: eigen + s * 30, y: g ? clamp(g.y, H / 2 - GLUT.TOR + 4, H / 2 + GLUT.TOR - 4) : H / 2, langsam: true };
  }
  const feld = S.spieler.filter((q, j) => q.team === p.team && q.rolle === 'feld' && !glutTraegt(S, j));
  const naechster = z => feld.slice().sort((a, c) => glutAbstand(a, z) - glutAbstand(c, z))[0] === p;
  const l = lose.filter(naechster).sort((a, c) => glutAbstand(a, p) - glutAbstand(c, p))[0];
  if (l) return { x: l.x + l.vx * 0.25, y: l.y + l.vy * 0.25 };
  const f = feind.filter(naechster).sort((a, c) => glutAbstand(S.spieler[a.wer], p) - glutAbstand(S.spieler[c.wer], p))[0];
  if (f) { const q = S.spieler[f.wer]; return { x: q.x + q.vx * 0.15, y: q.y + q.vy * 0.15 }; }
  // Freilaufen: vor dem Ballführenden, auf der anderen Seite des Feldes
  const eigenB = S.baelle.find(x => x.wer >= 0 && S.spieler[x.wer].team === p.team);
  if (eigenB) return { x: clamp(eigenB.x + s * 80, 60, GLUT.W - 60), y: eigenB.y > H / 2 ? 50 + p.versatz * 0.3 : H - 50 + p.versatz * 0.3 };
  return { x: GLUT.W / 2 - s * 70, y: H / 2 + p.versatz };
}
// Ein Zeitschritt; ein: {x, y (−1..1), a, b (gerade gedrückt)}. Liefert die Ereignisse dieses Schritts.
function glutSchritt(S, dt, ein) {
  S.ereignis = []; if (S.fertig) return S.ereignis;
  const P = S.spieler, C = P[0], W = GLUT.W, H = GLUT.H; S.t += dt; S.ruf = Math.max(0, S.ruf - dt);
  P.forEach(p => { p.starr = Math.max(0, p.starr - dt); p.griff = Math.max(0, p.griff - dt); p.schutz = Math.max(0, p.schutz - dt); });
  // Charly
  const cb = glutTraegt(S, 0);
  if (cb) C.seit += dt; else C.seit = 0;
  if (ein.a && cb) { const z = glutZiel(C, ein.y < 0 ? -1 : ein.y > 0 ? 1 : 0); glutLos(S, cb, z.x, z.y, GLUT.WURF); S.ereignis.push('wurf'); }
  else if (ein.b && cb) { const j = glutPassZiel(S, 0); if (j !== null) { glutPass(S, cb, j); S.ereignis.push('pass'); } }
  else if (ein.a && C.griff <= 0 && C.starr <= 0) {
    const z = S.baelle.filter(b => b.wer >= 3 && P[b.wer].schutz <= 0 && glutAbstand(P[b.wer], C) < GLUT.GRIFF)[0]; C.griff = z ? 0.5 : 0.45;
    if (z) { P[z.wer].starr = 0.8; z.wer = 0; C.schutz = 0.9; S.ereignis.push('klau0'); } else S.ereignis.push('daneben');
  } else if (ein.b && !cb) { S.ruf = GLUT.RUF; S.ereignis.push('ruf'); }
  // Bewegung
  P.forEach((p, i) => {
    let wx = 0, wy = 0, v = GLUT.TEMPO;
    if (i === 0) { const n = Math.hypot(ein.x || 0, ein.y || 0) || 1; wx = (ein.x || 0) / n; wy = (ein.y || 0) / n; }
    else {
      const z = glutDenk(S, i, dt), dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy);
      if (d > 3) { const k = Math.min(1, d / 14); wx = dx / d * k; wy = dy / d * k; }
      v *= p.team ? 0.86 * S.tempo : 0.82; if (z.langsam) v *= p.team ? 0.5 : 0.62;
    }
    if (glutTraegt(S, i)) v *= 0.88; if (p.starr > 0) v *= 0.35;
    const k = Math.min(1, dt * 8); p.vx += (wx * v - p.vx) * k; p.vy += (wy * v - p.vy) * k;
    if (Math.abs(p.vx) > 12) p.dir = p.vx > 0 ? 1 : -1;
    p.x += p.vx * dt; p.y += p.vy * dt;
    // Torräume: Feldspieler kommen nicht bis ans Tor heran, geworfen werden muss also immer
    const r = p.rolle === 'tor' ? 16 : GLUT.RAUM; p.x = clamp(p.x, r, W - r); p.y = clamp(p.y, 12, H - 12);
  });
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
    const a = P[i], b = P[j], d = glutAbstand(a, b); if (d >= 16 || d < 0.01) continue;
    const s = (16 - d) * 0.25 / d, x = (b.x - a.x) * s, y = (b.y - a.y) * s; a.x -= x; a.y -= y; b.x += x; b.y += y;
  }
  // KI stibitzt: erst nach griffT Sekunden dicht am Ballführenden
  P.forEach((p, i) => {
    if (i === 0 || p.rolle === 'tor') return;
    const z = !glutTraegt(S, i) && p.starr <= 0 && S.baelle.filter(b => b.wer >= 0 && P[b.wer].team !== p.team && P[b.wer].schutz <= 0 && glutAbstand(P[b.wer], p) < 24)[0];
    if (!z) { p.nah = Math.max(0, p.nah - dt * 2); return; }
    p.nah += dt; if (p.nah < (p.team ? S.griffT : 1.1)) return;
    P[z.wer].starr = 0.35; P[z.wer].nah = 0; z.wer = i; p.nah = 0; p.seit = 0; p.schutz = 0.9; S.ereignis.push('klau' + p.team);
  });
  // Bälle
  for (const b of S.baelle) {
    if (b.warte > 0) { b.warte -= dt; continue; }
    if (b.wer >= 0) { const p = P[b.wer]; b.x = p.x + p.dir * 11; b.y = p.y + 5; continue; }
    b.frei += dt; b.x += b.vx * dt; b.y += b.vy * dt; const br = Math.exp(-0.55 * dt); b.vx *= br; b.vy *= br;
    if (b.y < 6 || b.y > H - 6) { b.vy = -b.vy * 0.8; b.y = clamp(b.y, 6, H - 6); }
    if (b.x < 0 || b.x > W) {
      if (Math.abs(b.y - H / 2) < GLUT.TOR) {
        const team = b.x > W ? 0 : 1; S.tore[team] += b.wert; S.ereignis.push('tor' + team);
        Object.assign(b, glutBall(S, b.i, b.wert), { warte: 2 });
        if (S.verl) return glutPfiff(S);
        continue;
      }
      b.vx = -b.vx * 0.5; b.x = clamp(b.x, 0, W);
    }
    // Fangen: wer den Ball berührt; der Werfer selbst erst nach einem Moment. Harte Würfe sind schwerer zu halten.
    let wer = -1, nah = 1e9; const v = Math.hypot(b.vx, b.vy);
    P.forEach((p, i) => {
      if (glutTraegt(S, i) || p.starr > 0 || (i === b.von && b.frei < 0.45)) return;
      const r = GLUT.FANG * (v > 180 && P[b.von] && P[b.von].team !== p.team ? 0.72 : 1), d = glutAbstand(p, b); if (d < r && d < nah) { nah = d; wer = i; }
    });
    if (wer >= 0) {
      const p = P[wer], fremd = b.von >= 0 && P[b.von].team !== p.team;
      S.ereignis.push(fremd && p.rolle === 'tor' && v > 120 ? 'parade' + p.team : wer === 0 ? 'fang' : 'fangKi'); b.wer = wer; b.an = null; p.seit = 0; p.schutz = 0.35; if (wer === 0) S.ruf = 0;
    }
  }
  if (S.t >= S.dauer && !S.verl) { if (S.tore[0] === S.tore[1]) { S.verl = true; S.ereignis.push('verlaengerung'); } else return glutPfiff(S); }
  return S.ereignis;
}
function glutPfiff(S) { S.fertig = S.tore[0] > S.tore[1] ? 'sieg' : 'aus'; S.ereignis.push(S.fertig); return S.ereignis; }
// Test-Mitspieler: denkt nur alle „takt“ Sekunden neu nach (Reaktionszeit); steuert wie auf dem iPad nur in vier Richtungen
function glutBot(takt) {
  let t = 0, e = { x: 0, y: 0 }, ziel = 0;
  return S => {
    t -= GLUT.DT; if (t > 0) return { x: e.x, y: e.y, a: false, b: false };
    t = takt; const C = S.spieler[0], b = glutTraegt(S, 0), H = GLUT.H; let z, a = false, ruf = false;
    if (b) {
      const T = S.spieler[5]; if (C.seit < takt * 1.5) ziel = T.y > H / 2 ? 45 : H - 45;
      z = { x: GLUT.W - 105, y: ziel };
      if (C.x > GLUT.W - 165 && Math.abs(T.y - H / 2) > 6) { const ecke = T.y > H / 2 ? -1 : 1; e = { x: 0, y: ecke }; return { x: 0, y: ecke, a: true, b: false }; }
    } else {
      const f = S.baelle.filter(x => x.warte <= 0 && !(x.wer >= 0 && x.wer < 3)).sort((p, q) => glutAbstand(p, C) - glutAbstand(q, C))[0];
      z = f ? { x: f.x + f.vx * 0.2, y: f.y + f.vy * 0.2 } : { x: GLUT.W - 150, y: H / 2 };
      if (f && f.wer >= 3 && glutAbstand(S.spieler[f.wer], C) < GLUT.GRIFF - 4) a = true;
      if (S.baelle.some(x => x.wer === 1 || x.wer === 2) && C.x > 200) ruf = true;
    }
    const dx = z.x - C.x, dy = z.y - C.y; e = Math.abs(dx) > Math.abs(dy) ? { x: Math.abs(dx) > 5 ? Math.sign(dx) : 0, y: 0 } : { x: 0, y: Math.abs(dy) > 5 ? Math.sign(dy) : 0 };
    return { x: e.x, y: e.y, a, b: ruf };
  };
}
function glutSimuliere(A, bot, seed, hilfe) {
  const S = glutNeu(A, seed, hilfe);
  for (let i = 0; i < 60 * 400 && !S.fertig; i++) glutSchritt(S, GLUT.DT, bot(S));
  return S;
}
