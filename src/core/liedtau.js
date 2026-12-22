// ===== Das eingefrorene Phönixlied (Q23, Phase 3): Regeln ohne Grafik =====
// Raureif hat Wörter aus dem Lied gefroren. Jörns Spieluhr spielt, Charly singt die fehlenden Wörter der Reihe nach.
// Rätsel: luecken [{zeile, wort, opts, tipp}] – zeile 1..24 in data/lied.json, wort steht wörtlich in der Zeile.
function liedtauNeu() { return { i: 0, fehl: 0, fehlHier: 0 }; }
function liedtauWahl(P, S, wort) {
  const L = P.luecken[S.i]; if (!L) return 'fertig';
  if (wort !== L.wort) { S.fehl++; S.fehlHier++; return 'falsch'; }
  S.i++; S.fehlHier = 0;
  return S.i >= P.luecken.length ? 'fertig' : 'ok';
}
// Die vier Zeilen der laufenden Strophe; zustand: 'da', 'eis' (Lücke noch zu), 'jetzt' (gesuchtes Wort), 'fehlt' (Zeile gibt es noch nicht)
function liedtauStrophe(P, S) {
  const L = P.luecken[Math.min(S.i, P.luecken.length - 1)], s0 = Math.floor((L.zeile - 1) / 4) * 4;
  return [1, 2, 3, 4].map(k => {
    const z = s0 + k; if (z >= P.bis) return { zeile: z, zustand: 'fehlt' };
    const j = P.luecken.findIndex(x => x.zeile === z);
    if (j < 0 || j < S.i) return { zeile: z, zustand: 'da', wort: j < 0 ? null : P.luecken[j].wort };
    return { zeile: z, zustand: j === S.i ? 'jetzt' : 'eis', wort: P.luecken[j].wort };
  });
}
