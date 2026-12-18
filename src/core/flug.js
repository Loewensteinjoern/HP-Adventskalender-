// ===== Besenflug (Q19): Charly jagt auf dem Besen dem Phönixfunken hinterher =====
// Seitenansicht ohne Grafik: Charly fliegt links auf einer von fünf Ebenen, Frostschatten kommen in Wellen von rechts.
// ▲/▼ wechseln die Ebene. In jeder Welle ist mindestens eine Ebene frei, und sie ist von der freien Ebene der
// Welle davor aus erreichbar. Tempo und Dichte steigen. Jeder Abschnitt hat drei Herzen; sind sie weg, beginnt
// nur dieser Abschnitt von vorn (kein Game Over). Der Kern-Test spielt alles mit einem Mitspieler nach.
const FLUG = {
  DT: 1 / 240,
  EBENEN: 5,
  WECHSEL: 0.11,     // Sekunden für den Wechsel um eine Ebene
  SPAWN: 470,        // so weit rechts von Charly tauchen die Schatten auf (px)
  TREFF_X: 20,       // Abstand in x, ab dem es eine Berührung ist
  TREFF_Y: 0.62,     // Abstand in Ebenen, ab dem es eine Berührung ist (beim Wechseln ist man kurz „zwischen“ zwei Ebenen)
  SCHUTZ: 1.1,       // nach einem Treffer so lange unverwundbar
  HERZEN: 3,
};

// Kleiner fester Zufall (immer gleich für Abschnitt und Versuch)
function flugZufall(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// Tempo, Abstand und Zahl der gesperrten Ebenen wachsen im Abschnitt von Anfang bis Ende
function flugWert(paar, k) { return paar[0] + (paar[1] - paar[0]) * Math.min(1, Math.max(0, k)); }
// Hilfe nach vielen Fehlversuchen: ab dem 3. verlorenen Versuch jedes Mal 6 % langsamer (höchstens 18 %)
function flugHilfe(fehl) { return fehl >= 3 ? Math.max(0.82, 1 - 0.06 * (fehl - 2)) : 1; }

// Plan eines Abschnitts: Wellen mit Zeitpunkt (wann sie bei Charly ankommen) und gesperrten Ebenen
function flugPlan(P, a, versuch, hilfe) {
  const A = P.abschnitte[a], rnd = flugZufall((P.seed || 19) * 7919 + a * 104729 + (versuch || 0) * 31337), h = hilfe || 1;
  const wellen = [];
  let t = A.vorlauf || 1.6, frei = 2;
  while (t < A.dauer) {
    const k = t / A.dauer, abstand = flugWert(A.abstand, k) / h;
    // Wie weit darf die freie Ebene springen? Man braucht Zeit zum Erkennen (gut 0,3 s) und zum Wechseln.
    const weit = Math.max(1, Math.min(3, Math.floor((abstand - 0.3) / 0.16)));
    let neu = frei + Math.round((rnd() * 2 - 1) * weit);
    neu = Math.max(0, Math.min(FLUG.EBENEN - 1, neu));
    const sperre = Math.min(FLUG.EBENEN - 1, Math.round(flugWert(A.sperre, k) + (rnd() - 0.5) * 0.9));
    const ebenen = [];
    for (let e = 0; e < FLUG.EBENEN; e++) if (e !== neu) ebenen.push(e);
    while (ebenen.length > sperre) ebenen.splice(Math.floor(rnd() * ebenen.length), 1);
    wellen.push({ t, ebenen, frei: neu });
    frei = neu; t += abstand;
  }
  return { wellen, dauer: A.dauer, tempo: A.tempo.map(v => v * h) };
}

function flugNeuStand(plan) {
  return { t: 0, y: 2, ziel: 2, herzen: FLUG.HERZEN, schutz: 0, schatten: [], naechste: 0, weg: 0, plan, treffer: 0 };
}
function flugTempo(S) { return flugWert(S.plan.tempo, S.t / S.plan.dauer); }

// Ein Rechenschritt. ein = { hoch: ▲ gerade gedrückt, runter: ▼ gerade gedrückt }. Ergebnis: 'treffer' | 'aus' | 'ziel' | null
function flugSchritt(S, dt, ein) {
  if (ein && ein.hoch) S.ziel = Math.max(0, S.ziel - 1);
  if (ein && ein.runter) S.ziel = Math.min(FLUG.EBENEN - 1, S.ziel + 1);
  const d = S.ziel - S.y, sch = dt / FLUG.WECHSEL;
  S.y = Math.abs(d) <= sch ? S.ziel : S.y + Math.sign(d) * sch;
  S.t += dt;
  const v = flugTempo(S);
  S.weg += v * dt;
  // Neue Schatten: so früh erzeugen, dass sie zum geplanten Zeitpunkt bei Charly sind
  const W = S.plan.wellen;
  while (S.naechste < W.length && W[S.naechste].t - S.t <= FLUG.SPAWN / v) {
    const w = W[S.naechste++], x = (w.t - S.t) * v;
    w.ebenen.forEach(e => S.schatten.push({ x, e, welle: S.naechste - 1 }));
  }
  S.schatten.forEach(o => { o.x -= v * dt; });
  S.schatten = S.schatten.filter(o => o.x > -60);
  S.schutz = Math.max(0, S.schutz - dt);
  if (S.schutz <= 0) {
    const o = S.schatten.find(s => !s.getroffen && Math.abs(s.x) < FLUG.TREFF_X && Math.abs(s.e - S.y) < FLUG.TREFF_Y);
    if (o) {
      o.getroffen = true; S.herzen--; S.treffer++; S.schutz = FLUG.SCHUTZ;
      return S.herzen <= 0 ? 'aus' : 'treffer';
    }
  }
  if (S.t >= S.plan.dauer && !S.schatten.some(s => s.x > -FLUG.TREFF_X)) return 'ziel';
  return null;
}

// Mitspieler für Tests: schaut immer nur auf die vorderste Welle, die noch nicht vorbei ist, und braucht
// "reaktion" Sekunden, bis er nach dem Vorbeiflug der letzten Welle (oder dem Auftauchen) lenkt. Dann steuert er
// zur nächsten freien Ebene. Kleine Reaktion = geübte Spielerin, große = zögerliche.
function flugBot(S, reaktion) {
  const vor = S.schatten.filter(o => o.x > -FLUG.TREFF_X && o.x < FLUG.SPAWN - 4);
  if (!vor.length) return {};
  const vorn = Math.min.apply(null, vor.map(o => o.welle));
  if (S.botWelle !== vorn) { S.botWelle = vorn; S.botAb = S.t + reaktion; }
  if (S.t < S.botAb || Math.abs(S.y - S.ziel) > 0.05) return {};
  const gesperrt = new Set(vor.filter(o => o.welle === vorn).map(o => o.e));
  if (!gesperrt.has(S.ziel)) return {};
  let best = null;
  for (let e = 0; e < FLUG.EBENEN; e++) if (!gesperrt.has(e) && (best === null || Math.abs(e - S.ziel) < Math.abs(best - S.ziel))) best = e;
  if (best === null) return {};
  return best < S.ziel ? { hoch: true } : { runter: true };
}

// Spielt einen Abschnitt durch; Ergebnis { ziel, treffer, t }
function flugSimuliere(P, a, spieler, versuch, hilfe) {
  const S = flugNeuStand(flugPlan(P, a, versuch, hilfe));
  for (let i = 0; i < 200000; i++) {
    const r = flugSchritt(S, FLUG.DT, spieler(S));
    if (r === 'aus') return { ziel: false, treffer: S.treffer, t: S.t };
    if (r === 'ziel') return { ziel: true, treffer: S.treffer, t: S.t };
  }
  return { ziel: false, treffer: S.treffer, t: S.t };
}
