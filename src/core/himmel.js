// ===== Nachthimmel durchs Fernrohr der Sternwarte (Kern, ohne Grafik, testbar) =====
// Himmelsrichtung az in Grad: -90 = Westen, 0 = Norden, +90 = Osten (180°-Blick vom Dach nach Norden).
// Höhe alt in Grad: 0 = Horizont, 90 = senkrecht nach oben.
// Ein Sternbild steht mit seiner Mitte bei (az, alt); seine Sterne sind Abstände [daz, dalt] in Grad.
const HIMMEL = { AZ_MIN: -90, AZ_MAX: 90, ALT_MIN: 6, ALT_MAX: 80, TEMPO: 34, FANG: 6, RUINE_FANG: 9 };

function himmelSchwenk(v, dx, dy, dt) {
  return {
    az: clamp(v.az + dx * HIMMEL.TEMPO * dt, HIMMEL.AZ_MIN, HIMMEL.AZ_MAX),
    alt: clamp(v.alt + dy * HIMMEL.TEMPO * dt, HIMMEL.ALT_MIN, HIMMEL.ALT_MAX)
  };
}
function himmelSterne(P, id) {
  const b = P.sternbilder[id];
  return b.sterne.map(s => ({ az: b.az + s[0], alt: b.alt + s[1] }));
}
// Welches Sternbild liegt im Fadenkreuz? (das nächste innerhalb des Fangradius) – sonst 'ruine' oder null
function himmelImKreuz(P, v) {
  let best = null, bd = HIMMEL.FANG;
  Object.keys(P.sternbilder).forEach(id => {
    const b = P.sternbilder[id], d = Math.hypot(b.az - v.az, b.alt - v.alt);
    if (d < bd) { bd = d; best = id; }
  });
  if (best) return best;
  if (P.ruine && Math.abs(P.ruine.az - v.az) < HIMMEL.RUINE_FANG && v.alt - P.ruine.alt < HIMMEL.RUINE_FANG + 4) return 'ruine';
  return null;
}
// Grobe Richtungsangabe für Tipps: „hoch im Nordosten“
function himmelRichtung(az, alt) {
  const r = az < -60 ? 'Westen' : az < -25 ? 'Nordwesten' : az <= 25 ? 'Norden' : az <= 60 ? 'Nordosten' : 'Osten';
  const h = alt >= 55 ? 'hoch oben' : alt >= 30 ? 'halbhoch' : 'tief';
  return h + ' im ' + r;
}
