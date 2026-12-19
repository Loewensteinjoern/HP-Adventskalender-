// ===== Heimflug auf Skarn (Q20): Regeln ohne Grafik =====
// Charly sitzt auf Skarns Rücken und blickt nach vorn (Ich-Sicht). Vor ihr liegt eine Ebene von −1 bis 1 (links/rechts,
// unten/oben); Hindernisse, Glutringe und die Lichtkegel von Raureifs Wächtern kommen auf sie zu. Hinter ihnen jagen
// Frostschatten her: Der „Vorsprung“ schrumpft ständig. Glutringe geben Turbo (schneller, Vorsprung wächst),
// Zusammenstöße und Entdecktwerden kosten Vorsprung. Ist er weg, beginnt nur dieser Abschnitt neu (kein Game Over).
// Wege messen in „Wegsekunden“: bei normalem Tempo kommt man pro Sekunde eine Einheit voran.
const DRACHE = {
  DT: 1 / 120,
  V: 1.5,            // Lenkgeschwindigkeit (Ebene je Sekunde)
  TRAEG: 9,          // wie schnell Skarn der Lenkung folgt
  RADIUS: 0.09,      // Charly und Skarns Kopf
  SICHT: 4,          // so weit voraus sieht man Dinge kommen
  TURBO_T: 2.2, TURBO_V: 1.6, TURBO_PLUS: 6,
  TREFFER: 20, ENTDECKT: 28, SCHUTZ: 0.9,
  START: 60,
  RING_R: 0.24, LICHT_R: 0.4, LICHT_ZEIT: 0.35,
};

function dracheZufall(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const dracheWert = (paar, k) => paar[0] + (paar[1] - paar[0]) * Math.min(1, Math.max(0, k));
const dracheKlemme = (v, a, b) => Math.max(a, Math.min(b, v));
// Hilfe nach vielen Fehlversuchen: ab dem 3. verlorenen Versuch je 8 % weniger Verfolgungsdruck (höchstens 24 %)
function dracheHilfe(fehl) { return fehl >= 3 ? Math.max(0.76, 1 - 0.08 * (fehl - 2)) : 1; }

// Feste Teile eines Hindernisses als Rechtecke [x0, y0, x1, y1]; um den freien Punkt (fx, fy) bleibt immer Platz
function dracheFormen(art, fx, fy, rnd) {
  const L = 0.32; // halbe Breite der Lücke
  if (art === 'wand') { // Eiswand mit Loch
    const hx = 0.36, hy = 0.32;
    return [[-1.2, -1.2, 1.2, fy - hy], [-1.2, fy + hy, 1.2, 1.2], [-1.2, fy - hy, fx - hx, fy + hy], [fx + hx, fy - hy, 1.2, fy + hy]];
  }
  if (art === 'spitzen') { // Eisspitzen von unten, Lücke um fx
    const r = [];
    if (fx - L > -1) r.push([-1.2, -1.2, fx - L, 0.2 + rnd() * 0.8]);
    if (fx + L < 1) r.push([fx + L, -1.2, 1.2, 0.2 + rnd() * 0.8]);
    return r;
  }
  if (art === 'balken') { // gebrochene Brücke quer, Lücke um fy
    const r = [];
    if (fy - L > -1) r.push([-1.2, Math.max(-1.2, fy - L - 0.5), 1.2, fy - L]);
    if (fy + L < 1) r.push([-1.2, fy + L, 1.2, Math.min(1.2, fy + L + 0.5)]);
    return r;
  }
  // Eisbrocken: zwei Brocken neben dem freien Punkt
  const r = [];
  for (let i = 0; i < 2; i++) {
    for (let k = 0; k < 8; k++) {
      const cx = -0.8 + rnd() * 1.6, cy = -0.8 + rnd() * 1.6, w = 0.25 + rnd() * 0.15;
      if (Math.abs(cx - fx) > w + L || Math.abs(cy - fy) > w + L) { r.push([cx - w, cy - w, cx + w, cy + w]); break; }
    }
  }
  return r;
}
// Wo der Lichtkegel eines Wächters zur Wegzeit d die Ebene trifft
function dracheLicht(e, d) {
  const u = d - e.t;
  return { x: e.cx + e.ax * Math.sin(e.w * u + e.p), y: e.cy + e.ay * Math.sin(e.w2 * u + e.p2) };
}

// Plan eines Abschnitts (immer gleich für Abschnitt und Versuch)
function drachePlan(P, a, versuch, hilfe) {
  const A = P.abschnitte[a], rnd = dracheZufall((P.seed || 20) * 7919 + a * 104729 + (versuch || 0) * 31337), h = hilfe || 1;
  const ev = [];
  const lichtAb = [];
  for (let i = 0; i < A.lichter; i++) lichtAb.push(A.laenge * (i + 1) / (A.lichter + 1));
  let t = A.vorlauf || 2.5, fx = 0, fy = 0, nr = 0;
  while (t < A.laenge - 1) {
    const k = t / A.laenge, abstand = dracheWert(A.abstand, k) / h;
    // Ein Wächter mit Lichtkegel: in dieser Zeit keine Hindernisse, nur ein lockender Ring
    if (lichtAb.length && t >= lichtAb[0]) {
      lichtAb.shift();
      const dauer = A.lichtDauer || 3;
      ev.push({ art: 'licht', t, dauer, cx: (rnd() - 0.5) * 0.4, cy: (rnd() - 0.5) * 0.4, ax: 0.6 + rnd() * 0.2, ay: 0.4 + rnd() * 0.2,
        w: (A.lichtTempo || 1.6) / h, w2: (A.lichtTempo || 1.6) * 1.37 / h, p: rnd() * 6.28, p2: rnd() * 6.28, r: DRACHE.LICHT_R });
      const L = ev[ev.length - 1], rt = t + dauer * 0.5, sp = dracheLicht(L, rt);
      ev.push({ art: 'ring', t: rt, x: dracheKlemme(-sp.x * 0.9, -0.8, 0.8), y: dracheKlemme(-sp.y * 0.9, -0.8, 0.8), r: DRACHE.RING_R });
      t += dauer + 1.2; continue;
    }
    // Der freie Punkt darf nur so weit springen, wie Skarn in der Zeit (minus Reaktion) gelenkt werden kann
    const weit = Math.max(0.3, DRACHE.V * (abstand - 0.45) * 0.8);
    const nfx = dracheKlemme(fx + (rnd() * 2 - 1) * weit, -0.75, 0.75), nfy = dracheKlemme(fy + (rnd() * 2 - 1) * weit, -0.7, 0.7);
    // Zwischen zwei Hindernissen hängt oft ein Glutring auf dem Weg
    if (nr > 0 && rnd() < (A.ringe || 0.5)) ev.push({ art: 'ring', t: t - abstand / 2, x: (fx + nfx) / 2, y: (fy + nfy) / 2, r: DRACHE.RING_R });
    fx = nfx; fy = nfy;
    const art = A.formen[Math.floor(rnd() * A.formen.length) % A.formen.length];
    ev.push({ art, t, fx, fy, teile: dracheFormen(art, fx, fy, rnd) });
    nr++; t += abstand;
  }
  ev.sort((x, y) => x.t - y.t);
  return ev;
}
function dracheNeu(P, a, versuch, hilfe) {
  const A = P.abschnitte[a];
  return { a, d: 0, x: 0, y: 0, vx: 0, vy: 0, vorsprung: DRACHE.START, turbo: 0, schutz: 0, ringe: 0, treffer: 0, entdeckt: 0,
    plan: drachePlan(P, a, versuch, hilfe), laenge: A.laenge, schwund: A.schwund * (hilfe || 1), ende: null, t: 0 };
}
function dracheTrifft(e, x, y) {
  const r = DRACHE.RADIUS;
  return e.teile.some(q => x + r > q[0] && x - r < q[2] && y + r > q[1] && y - r < q[3]);
}
// Ein Zeitschritt; ein = {links, rechts, hoch, runter}. Liefert Ereignisse für Bild und Ton.
function dracheSchritt(S, dt, ein) {
  const out = [];
  if (S.ende) return out;
  S.t += dt;
  const tx = ((ein && ein.rechts) ? 1 : 0) - ((ein && ein.links) ? 1 : 0), ty = ((ein && ein.hoch) ? 1 : 0) - ((ein && ein.runter) ? 1 : 0);
  const k = Math.min(1, dt * DRACHE.TRAEG);
  S.vx += (tx * DRACHE.V - S.vx) * k; S.vy += (ty * DRACHE.V - S.vy) * k;
  S.x = dracheKlemme(S.x + S.vx * dt, -1, 1); S.y = dracheKlemme(S.y + S.vy * dt, -1, 1);
  const tempo = S.turbo > 0 ? DRACHE.TURBO_V : 1;
  S.d += tempo * dt;
  S.vorsprung -= S.schwund * dt;
  if (S.turbo > 0) { S.vorsprung += DRACHE.TURBO_PLUS * dt; S.turbo = Math.max(0, S.turbo - dt); }
  if (S.schutz > 0) S.schutz -= dt;
  for (const e of S.plan) {
    if (e.fertig || e.t > S.d) continue;
    if (e.art === 'licht') {
      if (S.d > e.t + e.dauer) { e.fertig = true; continue; }
      const L = dracheLicht(e, S.d);
      if (Math.hypot(L.x - S.x, L.y - S.y) < e.r) {
        e.im = (e.im || 0) + dt;
        if (e.im >= DRACHE.LICHT_ZEIT && !e.gesehen) { e.gesehen = true; S.vorsprung -= DRACHE.ENTDECKT; S.entdeckt++; out.push({ art: 'entdeckt' }); }
      }
      continue;
    }
    e.fertig = true;
    if (e.art === 'ring') {
      if (Math.hypot(e.x - S.x, e.y - S.y) <= e.r) { S.turbo = DRACHE.TURBO_T; S.ringe++; out.push({ art: 'ring' }); }
      else out.push({ art: 'ring_vorbei' });
    } else if (S.schutz <= 0 && dracheTrifft(e, S.x, S.y)) {
      S.vorsprung -= DRACHE.TREFFER; S.schutz = DRACHE.SCHUTZ; S.treffer++; out.push({ art: 'treffer', form: e.art });
    } else out.push({ art: 'vorbei' });
  }
  S.vorsprung = Math.min(100, S.vorsprung);
  if (S.vorsprung <= 0) { S.vorsprung = 0; S.ende = 'gefangen'; out.push({ art: 'gefangen' }); }
  else if (S.d >= S.laenge) { S.ende = 'geschafft'; out.push({ art: 'geschafft' }); }
  return out;
}
// Mitspieler für Tests und Rauchtest: sieht voraus, weicht aus, holt Ringe, meidet das Licht.
// reakt: so viele Wegsekunden braucht er, bevor er auf etwas Neues reagiert; ringe: holt er Ringe?
function dracheBot(reakt, ringe) {
  return S => {
    const vor = S.plan.filter(e => !e.fertig && e.t - S.d > (e.art === 'licht' ? -99 : 0) && e.t - S.d < DRACHE.SICHT - (reakt || 0));
    const hind = vor.find(e => e.teile), ring = ringe !== false ? vor.find(e => e.art === 'ring' && (!hind || e.t < hind.t)) : null;
    const licht = vor.find(e => e.art === 'licht' && e.t <= S.d + 0.5 && S.d <= e.t + e.dauer);
    let gx = S.x, gy = S.y;
    if (ring) { gx = ring.x; gy = ring.y; } else if (hind) { gx = hind.fx; gy = hind.fy; }
    if (licht) {
      // Unter mehreren Punkten den nehmen, der vom Licht (jetzt und gleich) weit weg und dem Ziel nah ist
      let best = null;
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
        const cx = -0.9 + i * 0.225, cy = -0.9 + j * 0.225;
        let gefahr = 0;
        for (const dd of [0, 0.25, 0.5]) { const L = dracheLicht(licht, S.d + dd); gefahr += Math.max(0, licht.r + 0.25 - Math.hypot(L.x - cx, L.y - cy)) * 10; }
        const sc = gefahr + Math.hypot(cx - gx, cy - gy) * (ring ? 0.8 : 0.2) + Math.hypot(cx - S.x, cy - S.y) * 0.3;
        if (!best || sc < best.sc) best = { sc, cx, cy };
      }
      gx = best.cx; gy = best.cy;
    }
    const tot = 0.04;
    return { rechts: gx - S.x > tot, links: S.x - gx > tot, hoch: gy - S.y > tot, runter: S.y - gy > tot };
  };
}
// Spielt einen Abschnitt mit einem Mitspieler durch (für Tests); liefert das Endzustand-Objekt
function dracheSimuliere(P, a, bot, versuch, hilfe) {
  const S = dracheNeu(P, a, versuch, hilfe);
  for (let i = 0; i < 200 / DRACHE.DT && !S.ende; i++) dracheSchritt(S, DRACHE.DT, bot ? bot(S) : null);
  return S;
}
