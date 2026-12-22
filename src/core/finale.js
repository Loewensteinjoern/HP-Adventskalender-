// ===== Q24: Das ganze Phönixlied und Phoenix Hiemis – Regeln ohne Grafik =====
// Lied: Strophe für Strophe die nächste Zeile wählen. Zur Wahl stehen die noch fehlenden Zeilen dieser Strophe
// und einige aus anderen Strophen. Eine falsche Zeile: nur diese Strophe beginnt von vorn.
// Die 24. Zeile kennt niemand: Charly wählt am Ende aus mehreren Schlüssen den, der sich reimt.
function finalZeilen(L, P, s) { return L.zeilen.slice(s * 4, s * 4 + 4); }
function finalNeu(L, P, s, rnd) {
  const eigen = finalZeilen(L, P, s), letzte = s === L.zeilen.length / 4 - 1, bekannt = L.zeilen.length - 1; // Zeile 24 bleibt geheim
  const fremd = [], n = (P.fremde || [])[s] || 0; let i = 0;
  while (fremd.length < n && i++ < 500) { const k = Math.floor(rnd() * bekannt); if (Math.floor(k / 4) !== s && fremd.indexOf(L.zeilen[k]) < 0) fremd.push(L.zeilen[k]); }
  const wahl = eigen.slice(0, letzte ? 3 : 4).concat(fremd);
  for (let k = wahl.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [wahl[k], wahl[j]] = [wahl[j], wahl[k]]; }
  return { s, k: 0, eigen, letzte, wahl };
}
// Was steht gerade zur Wahl? (Bei der allerletzten Zeile die Schlüsse aus dem Rätsel)
function finalWahl(P, S) { return S.letzte && S.k === 3 ? P.schluesse : S.wahl.filter(z => S.eigen.slice(0, S.k).indexOf(z) < 0); }
// Liefert 'ok', 'strophe' (vollständig) oder 'falsch'
function finalSinge(P, S, zeile) {
  if (zeile !== S.eigen[S.k]) { S.k = 0; return 'falsch'; }
  S.k++; return S.k >= 4 ? 'strophe' : 'ok';
}
// Phoenix Hiemis: Die Glut atmet. A im hellsten Moment. runde = {takt: Sekunden je Atemzug, muster: Höhe der Atemzüge}
const RUF = { HELL: 0.84 };
function rufHelle(runde, t) {
  if (t < 0) return 0;
  const i = Math.floor(t / runde.takt), k = t / runde.takt - i, h = runde.muster[i % runde.muster.length];
  return h * Math.pow(Math.sin(Math.PI * k), 2);
}
function rufTrifft(runde, t) { return rufHelle(runde, t) >= RUF.HELL; }
// Wie lange der helle Moment dauert (Sekunden)
function rufFenster(runde) { return runde.takt * (1 - 2 * Math.asin(Math.sqrt(RUF.HELL)) / Math.PI); }
