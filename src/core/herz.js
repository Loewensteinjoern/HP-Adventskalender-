// ===== Das Herz des Winters (Q23): Regeln ohne Grafik =====
// Vier Hausflammen mit den Kräften 1, 3, 9 und 27 brennen um ein Herz aus Eis. Jede Flamme wärmt (+1), ruht (0) oder
// kühlt (−1). Die Summe muss genau die Kälte des Herzens ausgleichen (ausgewogenes Dreiersystem: jede ganze Zahl von
// −40 bis 40 lässt sich auf genau eine Weise legen). Der Kern-Test probiert alle 81 Stellungen durch.
const HERZ_KRAFT = [1, 3, 9, 27];
function herzSumme(z) { return HERZ_KRAFT.reduce((a, k, i) => a + k * z[i], 0); }
// Die einzige Stellung für ein Ziel (oder null, wenn es keine gibt)
function herzLoesung(ziel) {
  let n = ziel; const z = [];
  for (let i = 0; i < 4; i++) { let r = ((n % 3) + 3) % 3; if (r === 2) r = -1; z.push(r); n = (n - r) / 3; }
  return n === 0 ? z : null;
}
function herzText(z) {
  const t = [3, 2, 1, 0].filter(i => z[i]).map((i, k) => (z[i] < 0 ? (k ? ' − ' : '−') : k ? ' + ' : '') + HERZ_KRAFT[i]).join('');
  return t || '0';
}
