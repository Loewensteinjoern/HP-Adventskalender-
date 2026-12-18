// ===== Sternwalds Bahnen (Q19): Kurven aus Sternen im Fernrohr, Regeln ohne Grafik =====
// Im Fernrohr liegt ein Koordinatensystem (−4 … 4). Zu jeder Funktion verbindet Charly von links nach rechts alle
// Sterne, durch die der Graph geht. Daneben liegen Ködersterne (Punkte typischer Fehler). Der Kern-Test rechnet
// jede Funktion unabhängig nach.
const KURVEN = { BEREICH: 4 };
// Die Graphen zum Aufleuchten nach jeder Bahn (Schlüssel "graph" in den Rätseldaten)
const KURVEN_GRAPH = {
  gerade: x => -x / 2 + 1, betrag: x => Math.abs(x + 1) - 2, parabel: x => (x - 1) * (x - 1) - 4,
  exp: x => Math.pow(2, x) - 4, log: x => x > 0 ? Math.log2(x) + 1 : NaN, kubik: x => x * x * x - 3 * x,
};

function kurvenSterne(A) { return A.punkte.concat(A.koeder); }
function kurvenReihe(A) { return A.punkte.slice().sort((a, b) => a[0] - b[0]); }
// Ergebnis einer Wahl: 'ok' | 'fertig' | 'falsch' (Stern liegt nicht auf dem Graphen) | 'reihe' (liegt drauf, ist aber nicht der nächste) | 'doppelt'
function kurvenWahl(A, gewaehlt, p) {
  const gleich = (a, b) => a[0] === b[0] && a[1] === b[1];
  if (gewaehlt.some(g => gleich(g, p))) return 'doppelt';
  const reihe = kurvenReihe(A), soll = reihe[gewaehlt.length];
  if (soll && gleich(soll, p)) return gewaehlt.length + 1 === reihe.length ? 'fertig' : 'ok';
  return A.punkte.some(q => gleich(q, p)) ? 'reihe' : 'falsch';
}
