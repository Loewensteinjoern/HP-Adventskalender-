// ===== Schlüsselschlange (Klirrs Eisschloss, Q15) =====
// Ein Zauberschlüssel wächst wie eine Schlange über das Eis: Er sammelt Schlösser ein und wird mit jedem
// länger. Beißt er sich selbst, beginnt die Runde von vorn. Am Rand gleitet er hinaus und kommt auf der
// anderen Seite wieder herein. Rein rechnerisch, ohne Zeichnen (wird von Spiel und Tests benutzt).
const SCHL = {
  GEGEN: { up: 'down', down: 'up', left: 'right', right: 'left' },
  D: { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] },
  QUEUE: 3,
};
function schlRng(seed) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function schlNeu(P, seed) {
  const w = P.w, h = P.h, y = Math.floor(h / 2), x = Math.floor(w / 2) - 2;
  const S = { w, h, ziel: P.ziel, koerper: [{ x: x + 2, y }, { x: x + 1, y }, { x, y }], dir: 'right', queue: [], n: 0, rng: schlRng(seed), schloss: null, ende: null };
  schlSchlossSetzen(S);
  return S;
}
function schlBelegt(S, x, y, ohneSchwanz) {
  const k = ohneSchwanz ? S.koerper.slice(0, -1) : S.koerper;
  return k.some(c => c.x === x && c.y === y);
}
function schlSchlossSetzen(S) {
  const frei = [];
  for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (!schlBelegt(S, x, y)) frei.push({ x, y });
  S.schloss = frei.length ? frei[Math.floor(S.rng() * frei.length)] : null;
}
// Neue Richtung vormerken (höchstens drei, nie direkt rückwärts)
function schlLenke(S, d) {
  const last = S.queue.length ? S.queue[S.queue.length - 1] : S.dir;
  if (!SCHL.D[d] || d === last || d === SCHL.GEGEN[last] || S.queue.length >= SCHL.QUEUE) return false;
  S.queue.push(d); return true;
}
function schlVor(S, p, d) { const [dx, dy] = SCHL.D[d]; return { x: (p.x + dx + S.w) % S.w, y: (p.y + dy + S.h) % S.h }; }
// Ein Feld weiter: 'ok', 'schloss' (eingesammelt), 'biss' (sich selbst erwischt) oder 'fertig'
function schlSchritt(S) {
  if (S.ende) return S.ende;
  if (S.queue.length) S.dir = S.queue.shift();
  const n = schlVor(S, S.koerper[0], S.dir);
  const frisst = !!S.schloss && S.schloss.x === n.x && S.schloss.y === n.y;
  if (schlBelegt(S, n.x, n.y, !frisst)) { S.ende = 'biss'; return 'biss'; }
  S.koerper.unshift(n);
  if (!frisst) { S.koerper.pop(); return 'ok'; }
  S.n++;
  if (S.n >= S.ziel) { S.ende = 'fertig'; S.schloss = null; return 'fertig'; }
  schlSchlossSetzen(S);
  return 'schloss';
}
// Für Tests und den Testmodus: kürzester sicherer Weg zum Schloss (Breitensuche), sonst irgendein freies Feld
function schlBotRichtung(S) {
  const k = S.koerper, key = p => p.x + ',' + p.y, block = new Set(k.slice(0, -1).map(key));
  const start = k[0], ziel = S.schloss, prev = new Map([[key(start), null]]), q = [start];
  const dirs = ['up', 'right', 'down', 'left'].filter(d => d !== SCHL.GEGEN[S.dir]);
  while (q.length && ziel) {
    const p = q.shift(); if (p.x === ziel.x && p.y === ziel.y) break;
    for (const d of ['up', 'right', 'down', 'left']) {
      if (p === start && dirs.indexOf(d) < 0) continue;
      const n = schlVor(S, p, d), kk = key(n);
      if (block.has(kk) || prev.has(kk)) continue;
      prev.set(kk, { p, d }); q.push(n);
    }
  }
  if (ziel && prev.has(key(ziel))) {
    let kk = key(ziel), schritt = prev.get(kk);
    while (schritt && schritt.p !== start) { kk = key(schritt.p); schritt = prev.get(kk); }
    if (schritt) return schritt.d;
  }
  return dirs.find(d => { const n = schlVor(S, start, d); return !block.has(key(n)); }) || S.dir;
}
