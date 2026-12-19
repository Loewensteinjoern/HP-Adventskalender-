// ===== Die Bodenplatten im Säulengang (Q20): Regeln ohne Grafik =====
// Der Boden besteht aus Steinplatten mit eingemeißelten Zahlen oder Rechnungen. Tragen nur die Platten, deren Wert
// eine Primzahl ist; jede andere bricht, und Charly rutscht zurück an den Anfang. Charly startet unterhalb der
// untersten Reihe und muss oben hinaus. Der Kern-Test rechnet jede Platte unabhängig nach und prüft, dass die
// Primzahl-Platten genau einen Weg bilden.
const PLATTEN = { HOCH: { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 } };

// Wert einer Plattenaufschrift: Zahlen, Hochzahlen (2⁷), Fakultät (5!), +, −, · (Punkt vor Strich, links nach rechts)
function plattenWert(t) {
  const s = String(t).replace(/\s+/g, ''), H = PLATTEN.HOCH;
  let i = 0;
  const zahl = () => { let n = ''; while (i < s.length && s[i] >= '0' && s[i] <= '9') n += s[i++]; if (!n) return NaN; let v = Number(n);
    let e = ''; while (i < s.length && H[s[i]] !== undefined) e += H[s[i++]]; if (e) v = Math.pow(v, Number(e));
    while (s[i] === '!') { i++; let f = 1; for (let k = 2; k <= v; k++) f *= k; v = f; }
    return v; };
  const produkt = () => { let v = zahl(); while (s[i] === '·' || s[i] === '*') { i++; v *= zahl(); } return v; };
  let v = produkt();
  while (i < s.length && (s[i] === '+' || s[i] === '−' || s[i] === '-')) { const op = s[i++]; const w = produkt(); v = op === '+' ? v + w : v - w; }
  return i === s.length ? v : NaN;
}
function plattenPrim(n) {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}
// Trägt die Platte (Spalte x, Reihe y; Reihe 0 = oben)?
function plattenTraegt(A, x, y) { const r = A.felder[y]; return !!r && x >= 0 && x < r.length && plattenPrim(plattenWert(r[x])); }
// Start: unterhalb der untersten Reihe, Spalte A.start. Ziel: aus der obersten Reihe nach oben hinaus.
function plattenNeu(A) { return { x: A.start, y: A.felder.length, weg: [], fehl: 0 }; }
// Ein Schritt (dx, dy). Ergebnis: 'rand' (geht nicht), 'ok', 'fertig', 'bricht' (zurück zum Start)
function plattenSchritt(A, S, dx, dy) {
  const H = A.felder.length, W = A.felder[0].length, nx = S.x + dx, ny = S.y + dy;
  if (S.y === H && dy !== -1) return 'rand';
  if (ny === -1) { if (S.y !== 0) return 'rand'; S.y = -1; return 'fertig'; }
  if (nx < 0 || nx >= W || ny < 0 || ny > H) return 'rand';
  if (ny === H) return 'rand';
  if (!plattenTraegt(A, nx, ny)) { S.fehl++; S.bruch = [nx, ny]; S.x = A.start; S.y = H; S.weg = []; return 'bricht'; }
  S.x = nx; S.y = ny; S.weg.push([nx, ny]); return 'ok';
}
// Kürzester Weg über tragende Platten von (x, y) nach oben hinaus (für Diegos Nase und den Test); null = keiner
function plattenWeg(A, x, y) {
  const H = A.felder.length, W = A.felder[0].length, key = (a, b) => a + ',' + b;
  const start = [x, y], prev = {}, q = [start]; prev[key(x, y)] = null;
  while (q.length) {
    const [cx, cy] = q.shift();
    if (cy === 0 && plattenTraegt(A, cx, cy)) { const w = []; let k = key(cx, cy); while (k && k !== key(x, y)) { const [a, b] = k.split(',').map(Number); w.unshift([a, b]); k = prev[k]; } return w; }
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (cy === H && dy !== -1) continue;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H || prev[key(nx, ny)] !== undefined || !plattenTraegt(A, nx, ny)) continue;
      prev[key(nx, ny)] = key(cx, cy); q.push([nx, ny]);
    }
  }
  return null;
}
// Diegos Nase: die nächste tragende Platte auf dem Weg nach oben
function plattenSpur(A, S) { const w = plattenWeg(A, S.x, S.y); return w && w.length ? w[0] : null; }
