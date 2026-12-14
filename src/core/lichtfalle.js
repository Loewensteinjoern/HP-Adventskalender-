// ===== Lichtfalle (Boss Klirr, Q15): Kerzen-Umschalträtsel =====
// Luxa auf eine Kerze kippt sie und ihre direkten Nachbarn um (an ↔ aus). Ziel jeder Phase: alle Kerzen hell –
// dann schnappt die Lichtfalle zu. Formen: Ring (n Kerzen im Kreis, Nachbarn links/rechts) oder Gitter
// (w × h, Nachbarn oben/unten/links/rechts). Klirr sitzt immer auf einer dunklen Kerze.
const LF = { MAX_BFS: 1 << 16 };

function lfAnzahl(ph) { return ph.form === 'gitter' ? ph.w * ph.h : ph.n; }
function lfNachbarn(ph, i) {
  if (ph.form === 'gitter') {
    const x = i % ph.w, y = Math.floor(i / ph.w), out = [i];
    if (x > 0) out.push(i - 1); if (x < ph.w - 1) out.push(i + 1);
    if (y > 0) out.push(i - ph.w); if (y < ph.h - 1) out.push(i + ph.w);
    return out;
  }
  return [i, (i + ph.n - 1) % ph.n, (i + 1) % ph.n];
}
// Startzustand: Liste der Kerzen, die an sind (true) – aus ph.aus (Indizes der dunklen Kerzen)
function lfStart(ph) { const n = lfAnzahl(ph), a = []; for (let i = 0; i < n; i++) a.push(ph.aus.indexOf(i) < 0); return a; }
function lfDruecke(ph, an, i) { const b = an.slice(); lfNachbarn(ph, i).forEach(k => { b[k] = !b[k]; }); return b; }
function lfFertig(an) { return an.every(Boolean); }
// Kleinste Zahl von Luxa-Zaubern bis alles hell ist (Breitensuche über Bitmasken), -1 = unlösbar
function lfMinZuege(ph, an) {
  const n = lfAnzahl(ph); if (n > 16) return -1;
  const maske = an.reduce((m, v, i) => m | (v ? 0 : 1 << i), 0);
  const kipp = []; for (let i = 0; i < n; i++) kipp.push(lfNachbarn(ph, i).reduce((m, k) => m | 1 << k, 0));
  const dist = new Map([[maske, 0]]), q = [maske];
  while (q.length) {
    const s = q.shift(); if (s === 0) return dist.get(s);
    kipp.forEach(k => { const t = s ^ k; if (!dist.has(t)) { dist.set(t, dist.get(s) + 1); q.push(t); } });
  }
  return -1;
}
// Wohin Klirr huscht: die dunkle Kerze, die am weitesten von Charlys Auswahl weg ist (bei Gleichstand die erste)
function lfKlirrPlatz(ph, an, sel) {
  const n = lfAnzahl(ph), dunkel = []; for (let i = 0; i < n; i++) if (!an[i]) dunkel.push(i);
  if (!dunkel.length) return -1;
  const abst = i => ph.form === 'gitter' ? Math.abs(i % ph.w - sel % ph.w) + Math.abs(Math.floor(i / ph.w) - Math.floor(sel / ph.w)) : Math.min((i - sel + n) % n, (sel - i + n) % n);
  return dunkel.reduce((b, i) => (abst(i) > abst(b) ? i : b), dunkel[0]);
}
// Auswahl bewegen: Ring ◀▶ (und ▲▼) gehen eine Kerze weiter, Gitter wie auf dem Steuerkreuz
function lfBewege(ph, sel, d) {
  const n = lfAnzahl(ph);
  if (ph.form !== 'gitter') return (sel + (d === 'right' || d === 'down' ? 1 : n - 1)) % n;
  const x = sel % ph.w, y = Math.floor(sel / ph.w);
  if (d === 'left' && x > 0) return sel - 1; if (d === 'right' && x < ph.w - 1) return sel + 1;
  if (d === 'up' && y > 0) return sel - ph.w; if (d === 'down' && y < ph.h - 1) return sel + ph.w;
  return sel;
}
// Eine kürzeste Lösung (Liste der Kerzen, auf die Luxa muss) – für Tests und den Lösungs-Check
function lfLoesung(ph, an) {
  const n = lfAnzahl(ph); if (n > 16) return null;
  const kipp = []; for (let i = 0; i < n; i++) kipp.push(lfNachbarn(ph, i).reduce((m, k) => m | 1 << k, 0));
  const start = an.reduce((m, v, i) => m | (v ? 0 : 1 << i), 0), von = new Map([[start, null]]), q = [start];
  while (q.length) {
    const s = q.shift();
    if (s === 0) { const out = []; let k = s; while (von.get(k)) { out.unshift(von.get(k).i); k = von.get(k).s; } return out; }
    kipp.forEach((m, i) => { const t = s ^ m; if (!von.has(t)) { von.set(t, { s, i }); q.push(t); } });
  }
  return null;
}
