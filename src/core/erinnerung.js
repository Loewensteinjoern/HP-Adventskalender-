// ===== Raureifs Erinnerungswand im Thronsaal (Q21): Regeln ohne Grafik =====
// Acht Erinnerungssplitter tragen je eine Inschrift „vor … Wintern“ als Rechnung. Charly setzt sie der Reihe nach
// in die Eiswand – „wie er gelebt hat“, also das Älteste (die größte Zahl) zuerst. Ein falscher Splitter lässt die
// Reihe zerfallen (von vorn). Der Kern-Test rechnet jede Inschrift unabhängig nach und prüft, dass die Reihenfolge
// nach den Zahlen genau der erzählten Reihenfolge in data/puzzles.json entspricht.

// Wert einer Inschrift: alles, was die Bodenplatten können (Hochzahlen, Fakultät, +, −, ·),
// dazu die Summe „1+2+…+n“ (Auslassungspunkte) als Teil einer Rechnung.
// Die Rechnung einer Inschrift ohne „vor … Wintern“
function erinnerungRechnung(t) { return String(t).replace(/^\s*vor\s+/, '').replace(/\s+Wintern?\s*$/, ''); }
function erinnerungWert(t) {
  const s = erinnerungRechnung(t).replace(/\s+/g, '').replace(/(\d+)\+(\d+)\+…\+(\d+)/g, (m, a, b, n) => {
    a = +a; b = +b; n = +n; const d = b - a;
    if (d <= 0 || (n - a) % d) return 'x';
    const k = (n - a) / d + 1; return String(k * (a + n) / 2);
  });
  return plattenWert(s);
}
// Die richtige Reihenfolge: größte Zahl (am längsten her) zuerst
function erinnerungOrdnung(P) { return P.teile.slice().sort((a, b) => erinnerungWert(b.inschrift) - erinnerungWert(a.inschrift)).map(t => t.id); }
function erinnerungNeu() { return { gelegt: [], fehl: 0, fehlFolge: 0, zuletzt: null }; }
// Einen Splitter in die nächste Lücke setzen. Ergebnis: 'schon' (liegt schon), 'ok', 'fertig', 'falsch' (Reihe zerfällt)
function erinnerungLege(P, S, id) {
  if (S.gelegt.indexOf(id) >= 0) return 'schon';
  const O = erinnerungOrdnung(P);
  if (O[S.gelegt.length] !== id) { S.fehl++; S.fehlFolge++; S.zuletzt = id; S.gelegt = []; return 'falsch'; }
  S.gelegt.push(id); S.fehlFolge = 0; S.zuletzt = null;
  return S.gelegt.length === O.length ? 'fertig' : 'ok';
}
// Diegos Nase (ab dem zweiten Fehler): der Splitter, der als Nächstes passt
function erinnerungSpur(P, S) { return erinnerungOrdnung(P)[S.gelegt.length] || null; }
// Reihenfolge der Splitter auf dem Bildschirm (gemischt, sonst stünde die Lösung schon da)
function erinnerungAnzeige(P) { return (P.anzeige || P.teile.map(t => t.id)).map(id => P.teile.find(t => t.id === id)); }
