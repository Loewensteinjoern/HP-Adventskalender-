// ===== Päckchen ohne Schildchen (N14): Wem gehört welches Päckchen? Regeln ohne Grafik =====
// wahl[i] = Nummer der Person in P.personen für Päckchen i (-1 = noch kein Name)
function paketNeu(P) { return P.pakete.map(() => -1); }
function paketDreh(P, wahl, i, d) { const n = P.personen.length + 1; wahl[i] = ((wahl[i] + 1 + d + n) % n) - 1; return wahl; }
// 'offen' = ein Päckchen ohne Namen oder ein Name doppelt, sonst 'falsch' oder 'richtig'
function paketPruefen(P, wahl) {
  if (wahl.some(w => w < 0) || new Set(wahl).size !== wahl.length) return 'offen';
  return wahl.every((w, i) => P.personen[w].id === P.pakete[i].fuer) ? 'richtig' : 'falsch';
}
