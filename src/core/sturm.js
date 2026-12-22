// ===== Raureifs Eiswind (Q23, Phase 2): Regeln ohne Grafik =====
// Böen kommen von links, oben oder rechts und kündigen sich an. Charly dreht den Custodia-Schild in die Richtung (◀▲▶)
// und hält ihn mit A. Halten kostet Kraft, Loslassen lässt sie zurückkommen – wer immer hält, steht ohne Schild da.
// Trifft eine Böe länger als STURM.GNADE Sekunden ungeschützt, kostet das ein Herz (höchstens eines je Böe).
const STURM = { RICHT: ['left', 'up', 'right'], HERZEN: 3, GNADE: 0.3, VERBRAUCH: 0.5, ERHOLUNG: 0.62, WIEDER: 0.25 };
function sturmZufall(seed) { let s = (seed || 1) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
// Hilfe ab dem dritten Fehlversuch: Ankündigung und Pausen werden länger (höchstens 30 %)
function sturmHilfe(versuch) { return 1 + 0.1 * Math.max(0, Math.min(3, (versuch || 0) - 1)); }
// Böenplan eines Abschnitts: [{dir, t0, t1, warn}], doppelte Böen folgen fast ohne Pause aus einer anderen Richtung
function sturmPlan(A, seed, hilfe) {
  const rnd = sturmZufall(seed), h = hilfe || 1, B = []; let t = 1.2, dir = null;
  for (let i = 0; i < A.n; i++) {
    const doppelt = A.doppelt && i > 0 && i % A.doppelt === 0;
    t += (doppelt ? 0.45 : A.pause[0] + rnd() * (A.pause[1] - A.pause[0])) * h;
    const wahl = STURM.RICHT.filter(d => d !== dir || (!doppelt && rnd() < 0.25)); dir = wahl[Math.floor(rnd() * wahl.length)];
    const dauer = (doppelt ? 0.75 : 1) * (A.dauer[0] + rnd() * (A.dauer[1] - A.dauer[0]));
    B.push({ dir, t0: t, t1: t + dauer, warn: A.warn * h }); t += dauer;
  }
  return B;
}
function sturmNeu(A, seed, hilfe) {
  const B = sturmPlan(A, seed, hilfe);
  return { t: 0, boeen: B, ende: B[B.length - 1].t1 + 0.8, kraft: 1, leer: false, dir: 'up', halt: false, herzen: STURM.HERZEN, offen: 0, i: 0, getroffen: {}, fertig: null };
}
function sturmBoe(S) { return S.boeen.find(b => S.t >= b.t0 && S.t < b.t1) || null; }
// Angekündigte Böen (noch nicht da, aber schon zu sehen)
function sturmWarnung(S) { return S.boeen.filter(b => S.t < b.t0 && S.t >= b.t0 - b.warn); }
function sturmSchild(S) { return S.halt && !S.leer && S.kraft > 0; }
// Ein Zeitschritt; e: {dir, halt}. Ergebnis: 'treffer', 'block' (Böe überstanden), 'sieg', 'aus' oder null
function sturmSchritt(S, dt, e) {
  if (S.fertig) return S.fertig;
  if (e.dir && STURM.RICHT.indexOf(e.dir) >= 0) S.dir = e.dir;
  S.halt = !!e.halt;
  const vor = sturmBoe(S); S.t += dt;
  if (sturmSchild(S)) { S.kraft = Math.max(0, S.kraft - STURM.VERBRAUCH * dt); if (S.kraft === 0) S.leer = true; }
  else { if (!S.halt || S.leer) S.kraft = Math.min(1, S.kraft + STURM.ERHOLUNG * dt); if (S.leer && S.kraft >= STURM.WIEDER) S.leer = false; }
  const b = sturmBoe(S); let r = null;
  if (vor && vor !== b) { if (!S.getroffen[S.boeen.indexOf(vor)]) r = 'block'; S.offen = 0; }
  if (b && !(sturmSchild(S) && S.dir === b.dir)) {
    S.offen += dt; const nr = S.boeen.indexOf(b);
    if (S.offen > STURM.GNADE && !S.getroffen[nr]) { S.getroffen[nr] = true; S.herzen--; r = 'treffer'; if (S.herzen <= 0) return (S.fertig = 'aus'); }
  }
  if (S.t >= S.ende) return (S.fertig = 'sieg');
  return r;
}
// Test-Mitspieler: sieht eine Ankündigung erst nach "spaet" Sekunden, dreht den Schild und hält ihn nur während der Böe
function sturmBot(spaet) {
  return S => {
    const b = S.boeen.find(x => S.t < x.t1 && S.t >= x.t0 - x.warn + (spaet || 0));
    return b ? { dir: b.dir, halt: S.t >= b.t0 - 0.1 } : { dir: null, halt: false };
  };
}
function sturmSimuliere(A, bot, seed, hilfe) {
  const S = sturmNeu(A, seed, hilfe);
  for (let i = 0; i < 60 * 180 && !S.fertig; i++) sturmSchritt(S, 1 / 60, bot(S));
  return S;
}
