// ===== Blüten-Lauf (wie der Dino-Lauf im Browser): Physik und Strecken ohne Grafik =====
// Charly läuft von links nach rechts, die Welt zieht vorbei. A springt über Eishügel, B (gedrückt halten) duckt
// unter einem Windhauch durch. Jede Berührung: der Durchgang beginnt von vorn. Der Kern-Test spielt alle Durchgänge nach.
const LAUF = {
  DT: 1 / 240,        // feste Rechenschritte (unabhängig von der Bildrate)
  G: 1900,            // Schwerkraft in px/s²
  SPRUNG: 560,        // Absprunggeschwindigkeit in px/s (Sprunghöhe gut 80 px, etwa 0,6 s in der Luft)
  SCHNELL: 3,         // B in der Luft: so viel schneller geht es wieder nach unten
  DUCK_MIN: 0.45,     // ein kurzer Druck auf B duckt mindestens so lange
  PUFFER: 0.12,       // A kurz vor der Landung zählt noch als Sprung
  STEH: { w: 16, h: 38 },
  DUCK: { w: 22, h: 21 },
  RAND: 2,            // so viel Nachsicht an jeder Kante (fühlt sich fairer an)
  // Hindernisse: Breite, Höhe, Abstand der Unterkante über dem Boden
  ARTEN: { h: { w: 20, h: 16, y: 0 }, H: { w: 26, h: 25, y: 0 }, HH: { w: 46, h: 17, y: 0 }, W: { w: 40, h: 70, y: 25 } },
};

// Strecke eines Durchgangs aus den Rätseldaten: "h1.8 W1.6 …" = Hindernis und Sekunden bis zum nächsten
function laufStrecke(P, r, tempo) {
  const hind = [];
  let x = (P.vorlauf || 1.8) * tempo;
  String(P.runden[r]).trim().split(/\s+/).forEach(tok => {
    const m = /^([A-Za-z]+)([\d.]+)$/.exec(tok), a = m && LAUF.ARTEN[m[1]];
    if (!a) return;
    hind.push({ art: m[1], x: Math.round(x), w: a.w, h: a.h, y: a.y });
    x += parseFloat(m[2]) * tempo;
  });
  return { hind, ziel: Math.round(x) };
}

function laufNeuStand(tempo) { return { x: 0, hoehe: 0, v: 0, boden: true, duck: false, duckT: 0, puffer: 0, tempo }; }

// Ein Rechenschritt. ein = { sprung: A gerade gedrückt, duckDruck: B gerade gedrückt, duckHalten: B wird gehalten }
function laufSchritt(S, dt, ein) {
  if (ein.sprung) S.puffer = LAUF.PUFFER;
  if (ein.duckDruck) S.duckT = LAUF.DUCK_MIN;
  if (S.puffer > 0 && S.boden) { S.v = LAUF.SPRUNG; S.boden = false; S.duckT = 0; S.puffer = 0; S.sprang = true; }
  S.puffer = Math.max(0, S.puffer - dt);
  S.duckT = Math.max(0, S.duckT - dt);
  if (!S.boden) {
    S.v -= LAUF.G * (ein.duckHalten || ein.duckDruck ? LAUF.SCHNELL : 1) * dt;
    S.hoehe += S.v * dt;
    if (S.hoehe <= 0) { S.hoehe = 0; S.v = 0; S.boden = true; }
  }
  S.duck = S.boden && (ein.duckHalten || S.duckT > 0);
  S.x += S.tempo * dt;
}

// Berührt Charly ein Hindernis? (liefert das Hindernis oder null)
function laufTreffer(S, strecke) {
  const b = S.duck ? LAUF.DUCK : LAUF.STEH, R = LAUF.RAND;
  const x0 = S.x + R, x1 = S.x + b.w - R, y0 = S.hoehe + R, y1 = S.hoehe + b.h - R;
  return strecke.hind.find(o => x1 > o.x + R && x0 < o.x + o.w - R && y1 > o.y + R && y0 < o.y + o.h - R) || null;
}

// Hilfe nach vielen Fehlversuchen im selben Durchgang: ab dem 4. Fehler jedes Mal etwas langsamer (höchstens 24 %)
function laufTempo(P, r, fehl) { return P.tempo[r] * (fehl >= 4 ? Math.max(0.76, 1 - 0.08 * (fehl - 3)) : 1); }

// Ein einfacher Mitspieler für Tests: springt/duckt eine feste Zeit vor dem Hindernis
function laufBot(S, strecke, vorher) {
  const b = S.duck ? LAUF.DUCK : LAUF.STEH;
  const o = strecke.hind.find(h => h.x + h.w > S.x);
  if (!o) return { sprung: false, duckDruck: false, duckHalten: false };
  const abstand = o.x - (S.x + b.w), lead = vorher * S.tempo;
  if (o.y > 0) return { sprung: false, duckDruck: false, duckHalten: abstand <= lead + 6 };
  return { sprung: S.boden && abstand <= lead && abstand > lead - S.tempo * 0.05, duckDruck: false, duckHalten: false };
}
// Spielt einen Durchgang durch; Ergebnis: 'ziel' oder das berührte Hindernis
function laufSimuliere(P, r, spieler, tempo) {
  const strecke = laufStrecke(P, r, tempo || P.tempo[r]), S = laufNeuStand(tempo || P.tempo[r]);
  for (let i = 0; i < 400000; i++) {
    laufSchritt(S, LAUF.DT, spieler(S, strecke));
    const t = laufTreffer(S, strecke);
    if (t) return { ziel: false, treffer: t, x: S.x };
    if (S.x >= strecke.ziel) return { ziel: true, x: S.x };
  }
  return { ziel: false, treffer: null };
}
