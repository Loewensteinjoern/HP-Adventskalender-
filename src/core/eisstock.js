// ===== Eisstock am Spiegelsee (N12): Charly gegen Diego, Physik ohne Grafik =====
// Draufsicht auf eine Eisbahn. Wer seinen Stock näher an die Daube (kleine Holzscheibe) bringt, gewinnt die Kehre
// und bekommt einen Punkt für jeden eigenen Stock, der näher liegt als der beste des Gegners. Stöcke stoßen sich
// gegenseitig und die Daube weg. Wer über den Rand rutscht, ist aus. Drei Kehren, bei Gleichstand eine Zusatzkehre.
const EIS = {
  DT: 1 / 240,
  BREIT: 108,        // halbe Bahnbreite (px)
  LAENGE: 290,       // Bahnlänge ab der Abwurfstelle
  DAUBE_Y: 228,
  R: 10, RD: 6,      // Radius Stock / Daube
  REIB: 62,          // Bremsung auf dem Eis (px/s²)
  VMIN: 105, VMAX: 215,
  WINKEL: 0.22,      // größter Abwurfwinkel (rad) nach links/rechts
  M_DAUBE: 0.4,      // die Daube ist leichter als ein Stock
  STOSS: 0.88,       // wie viel Schwung ein Zusammenstoß erhält
  STOECKE: 3, KEHREN: 3,
};

function eisZufall(seed) { let s = (seed >>> 0) || 7; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function eisGauss(rnd) { return (rnd() + rnd() + rnd() + rnd() - 2) * 0.866; }

function eisNeu() { return { kehre: 0, punkte: [0, 0], wurf: 0, steine: [], daube: { x: 0, y: EIS.DAUBE_Y, vx: 0, vy: 0 }, ergebnisse: [] }; }
function eisKehreNeu(S) { S.steine = []; S.wurf = 0; S.daube = { x: 0, y: EIS.DAUBE_Y, vx: 0, vy: 0 }; }
// Wer ist dran? Charly (0) beginnt jede Kehre, dann abwechselnd
function eisWer(S) { return S.wurf % 2; }

// Abwurf: kraft 0…1 zwischen VMIN und VMAX, winkel in rad (0 = geradeaus)
function eisWurf(S, wer, winkel, kraft) {
  const w = Math.max(-EIS.WINKEL, Math.min(EIS.WINKEL, winkel)), v = EIS.VMIN + (EIS.VMAX - EIS.VMIN) * Math.max(0, Math.min(1, kraft));
  S.steine.push({ x: 0, y: EIS.R, vx: Math.sin(w) * v, vy: Math.cos(w) * v, wer, aus: false });
  S.wurf++;
}

function eisStoss(a, b, ra, rb, ma, mb) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = ra + rb;
  if (d >= min || d === 0) return false;
  const nx = dx / d, ny = dy / d, ueber = (min - d) / 2;
  a.x -= nx * ueber; a.y -= ny * ueber; b.x += nx * ueber; b.y += ny * ueber;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return false;
  const j = (1 + EIS.STOSS) * rel / (1 / ma + 1 / mb);
  a.vx -= j / ma * nx; a.vy -= j / ma * ny; b.vx += j / mb * nx; b.vy += j / mb * ny;
  return rel > 25;
}
function eisBremse(o, dt) {
  const v = Math.hypot(o.vx, o.vy);
  if (v <= EIS.REIB * dt) { o.vx = 0; o.vy = 0; return; }
  const k = (v - EIS.REIB * dt) / v; o.vx *= k; o.vy *= k;
}
// Ein Rechenschritt; Ergebnis: Zahl der hörbaren Zusammenstöße
function eisSchritt(S, dt) {
  let klack = 0;
  const alle = S.steine.filter(s => !s.aus);
  alle.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; eisBremse(s, dt); });
  const D = S.daube; D.x += D.vx * dt; D.y += D.vy * dt; eisBremse(D, dt);
  for (let i = 0; i < alle.length; i++) {
    for (let j = i + 1; j < alle.length; j++) if (eisStoss(alle[i], alle[j], EIS.R, EIS.R, 1, 1)) klack++;
    if (eisStoss(alle[i], D, EIS.R, EIS.RD, 1, EIS.M_DAUBE)) klack++;
  }
  // Die Daube prallt an der Bande ab, die Stöcke rutschen in den Schnee
  if (Math.abs(D.x) > EIS.BREIT - EIS.RD) { D.x = Math.sign(D.x) * (EIS.BREIT - EIS.RD); D.vx = -D.vx * 0.6; }
  if (D.y > EIS.LAENGE - EIS.RD) { D.y = EIS.LAENGE - EIS.RD; D.vy = -D.vy * 0.6; }
  if (D.y < 60) { D.y = 60; D.vy = Math.abs(D.vy) * 0.6; }
  alle.forEach(s => { if (Math.abs(s.x) > EIS.BREIT + 2 || s.y > EIS.LAENGE + 4) { s.aus = true; s.vx = 0; s.vy = 0; } });
  return klack;
}
function eisRuht(S) { return S.steine.every(s => s.aus || (!s.vx && !s.vy)) && !S.daube.vx && !S.daube.vy; }
function eisRollen(S, dt) { for (let i = 0; i < 20000 && !eisRuht(S); i++) eisSchritt(S, dt || EIS.DT); }

function eisAbstand(S, s) { return Math.hypot(s.x - S.daube.x, s.y - S.daube.y); }
// Wertung der Kehre: { wer: 0/1/-1, punkte }
function eisWertung(S) {
  const im = S.steine.filter(s => !s.aus).map(s => ({ wer: s.wer, d: eisAbstand(S, s) })).sort((a, b) => a.d - b.d);
  if (!im.length) return { wer: -1, punkte: 0 };
  const wer = im[0].wer, gegner = im.find(s => s.wer !== wer), grenze = gegner ? gegner.d : Infinity;
  return { wer, punkte: im.filter(s => s.wer === wer && s.d < grenze).length };
}
function eisKehreFertig(S) { return S.wurf >= EIS.STOECKE * 2 && eisRuht(S); }
// Kehre abrechnen; Ergebnis: 'weiter' | 'sieg' | 'niederlage'
function eisAbrechnen(S) {
  const w = eisWertung(S);
  if (w.wer >= 0) S.punkte[w.wer] += w.punkte;
  S.ergebnisse.push(w); S.kehre++;
  if (S.kehre >= EIS.KEHREN && S.punkte[0] !== S.punkte[1]) return S.punkte[0] > S.punkte[1] ? 'sieg' : 'niederlage';
  if (S.kehre >= EIS.KEHREN + 2) return 'niederlage';   // nach zwei Zusatzkehren immer noch gleich: neue Partie
  eisKehreNeu(S);
  return 'weiter';
}

// Welche Kraft braucht ein Stock, um genau bis zum Punkt (x, y) zu gleiten?
function eisZielWurf(x, y) {
  const d = Math.hypot(x, y - EIS.R), v = Math.sqrt(2 * EIS.REIB * d);
  return { winkel: Math.atan2(x, y - EIS.R), kraft: (v - EIS.VMIN) / (EIS.VMAX - EIS.VMIN) };
}
// Wie gut steht es für "wer" nach einem Probewurf? (Punkte der Kehre, sonst der kleinste eigene Abstand)
function eisBewerte(S, wer) {
  const w = eisWertung(S), eig = S.steine.filter(s => !s.aus && s.wer === wer).map(s => eisAbstand(S, s));
  const naechster = eig.length ? Math.min.apply(null, eig) : 200;
  return (w.wer === wer ? w.punkte * 100 : w.wer >= 0 ? -w.punkte * 100 : 0) - naechster;
}
function eisKopie(S) { return { kehre: S.kehre, punkte: S.punkte.slice(), wurf: S.wurf, steine: S.steine.map(x => Object.assign({}, x)), daube: Object.assign({}, S.daube), ergebnisse: [] }; }
// Diego (und der Test-Mitspieler) probiert viele Würfe im Kopf durch – anlegen, vorbeilegen, wegschießen –
// und nimmt den besten. Danach kommt die Ungenauigkeit dazu: streu = { winkel, kraft } (Standardabweichung).
function eisPlan(S, wer, rnd, streu) {
  let best = null, bw = -Infinity;
  for (let i = -10; i <= 10; i++) {
    const winkel = i * EIS.WINKEL / 10, d = (S.daube.y - EIS.R) / Math.cos(winkel) - EIS.R - EIS.RD;
    const k0 = (Math.sqrt(2 * EIS.REIB * Math.max(10, d)) - EIS.VMIN) / (EIS.VMAX - EIS.VMIN);
    [k0 - 0.04, k0, k0 + 0.05, 1].forEach(kraft => {
      const T = eisKopie(S); eisWurf(T, wer, winkel, kraft); eisRollen(T, 1 / 90);
      const w = eisBewerte(T, wer);
      if (w > bw) { bw = w; best = { winkel, kraft }; }
    });
  }
  return { winkel: best.winkel + eisGauss(rnd) * streu.winkel, kraft: best.kraft + eisGauss(rnd) * streu.kraft };
}
// Ganze Partie für Tests; spieler(S, rnd) liefert Charlys Wurf
function eisPartie(spieler, seed, diegoStreu) {
  const S = eisNeu(), rnd = eisZufall(seed), rndD = eisZufall(seed * 7 + 3);
  for (let n = 0; n < 200; n++) {
    const wer = eisWer(S), w = wer === 0 ? spieler(S, rnd) : eisPlan(S, 1, rndD, diegoStreu);
    eisWurf(S, wer, w.winkel, w.kraft); eisRollen(S);
    if (eisKehreFertig(S)) { const r = eisAbrechnen(S); if (r !== 'weiter') return { sieg: r === 'sieg', punkte: S.punkte.slice(), kehren: S.kehre }; }
  }
  return { sieg: false, punkte: S.punkte.slice() };
}
