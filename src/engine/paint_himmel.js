// ===== Nachthimmel durchs Fernrohr: Sterne, Sternbilder, Mond, Berge, Raunwald und die Ruine im Norden =====
// himmelBild(c, P, v, time, o) zeichnet einen runden Fernrohr-Ausschnitt um die Blickrichtung v = {az, alt}.
// o: { cx, cy, r, k (Bildpunkte je Grad), aktiv (Sternbild im Fadenkreuz), gefunden ({id:true}), licht (0..1), kreuz }
const HIMMEL_STERNE = (() => {
  let s = 0x2f6b1d3;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = [];
  for (let i = 0; i < 900; i++) {
    const az = -130 + rnd() * 260, alt = -1 + Math.pow(rnd(), 0.85) * 96, h = rnd();
    out.push({ az, alt, hell: h < 0.06 ? 3 : h < 0.3 ? 2 : 1, ph: rnd() * 6.28, milch: false });
  }
  // Milchstraße: dichter, blasser Sternenschleier quer über den Himmel
  for (let i = 0; i < 700; i++) {
    const az = -130 + rnd() * 260, alt = 38 + 22 * Math.sin(az * 0.024 + 0.6) + (rnd() - 0.5) * (10 + rnd() * 8);
    out.push({ az, alt, hell: 0, ph: rnd() * 6.28, milch: true });
  }
  return out;
})();

// Höhe (in Grad) der nahen Berge und des fernen Kamms je Himmelsrichtung; bei Norden eine Senke, durch die man die Ruine sieht
function himmelBerg(az) {
  const s = 7 + 2.6 * Math.sin(az * 0.11 + 1) + 2.2 * Math.abs(Math.sin(az * 0.23 + 2.2)) * 1.4 - 1 + 1.1 * Math.sin(az * 0.71) + 0.5 * Math.sin(az * 1.9);
  const senke = Math.min(1, Math.max(0, (Math.abs(az) - 4) / 12));
  return 1.2 + (s - 1.2) * senke * senke * (3 - 2 * senke);
}
function himmelKamm(az) { return 3.2 + 1.2 * Math.sin(az * 0.07 + 0.4) + 0.7 * Math.sin(az * 0.21 + 1.3) + 0.3 * Math.sin(az * 0.9); }

function himmelBild(c, P, v, time, o) {
  const p = Pen(c), cx = o.cx, cy = o.cy, r = o.r, k = o.k || 6;
  const X = az => cx + (az - v.az) * k, Y = alt => cy - (alt - v.alt) * k;
  const azAt = x => v.az + (x - cx) / k, altAt = y => v.alt + (cy - y) / k;
  const x0 = cx - r, x1 = cx + r, y0 = cy - r, y1 = cy + r;
  c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 6.2832); c.clip();
  // Himmel: am Horizont tiefblau, oben fast schwarz (in Stufen, wie gemalt)
  for (let y = y0; y < y1; y += 3) {
    const a = clamp(altAt(y) / 55, 0, 1), m = (u, w) => Math.round(u + (w - u) * a);
    p.r(x0, y, 2 * r, 3, rgbHex(m(44, 8), m(60, 12), m(110, 34)));
  }
  // Sterne (funkeln leicht), Milchstraße nur als blasser Schleier
  HIMMEL_STERNE.forEach(st => {
    const x = X(st.az), y = Y(st.alt);
    if (x < x0 || x > x1 || y < y0 || y > y1) return;
    const tw = 0.65 + 0.35 * Math.sin(time * 2.3 + st.ph);
    if (st.milch) { c.globalAlpha = 0.28 * tw; p.px(x, y, '#c8d4ff'); c.globalAlpha = 1; return; }
    c.globalAlpha = st.hell === 1 ? 0.45 * tw : st.hell === 2 ? 0.75 * tw : 1;
    p.px(x, y, st.hell === 3 ? '#ffffff' : '#cfd8f8');
    if (st.hell === 3) { c.globalAlpha = 0.45 * tw; p.px(x - 1, y, '#cfd8f8'); p.px(x + 1, y, '#cfd8f8'); p.px(x, y - 1, '#cfd8f8'); p.px(x, y + 1, '#cfd8f8'); }
    c.globalAlpha = 1;
  });
  // Mond (Sichel) im Westen
  { const mx = X(-84), my = Y(30), mr = Math.max(4, Math.round(1.7 * k));
    if (mx > x0 - mr && mx < x1 + mr && my > y0 - mr && my < y1 + mr) {
      const g = c.createRadialGradient(mx, my, 0, mx, my, mr * 3); g.addColorStop(0, 'rgba(220,230,255,0.25)'); g.addColorStop(1, 'rgba(220,230,255,0)');
      c.fillStyle = g; c.fillRect(mx - mr * 3, my - mr * 3, mr * 6, mr * 6);
      p.circ(mx, my, mr, '#eef2ff'); p.circ(mx + mr * 0.45, my - mr * 0.2, mr * 0.9, rgbHex(18, 24, 54));
      p.px(mx - mr * 0.5, my + 1, '#c8d0ea'); p.px(mx - mr * 0.6, my - mr * 0.4, '#c8d0ea');
    } }
  // Sternbilder: hellere Sterne; Linien nur im Fadenkreuz (weiß) oder wenn schon gefunden (golden)
  Object.keys(P.sternbilder).forEach(id => {
    const b = P.sternbilder[id], pts = b.sterne.map(s => [X(b.az + s[0]), Y(b.alt + s[1])]);
    if (pts.every(q => q[0] < x0 - 8 || q[0] > x1 + 8) || pts.every(q => q[1] < y0 - 8 || q[1] > y1 + 8)) return;
    const gef = o.gefunden && o.gefunden[id], akt = o.aktiv === id;
    if (gef || akt) {
      c.strokeStyle = gef ? 'rgba(255,211,106,0.75)' : 'rgba(220,232,255,' + (0.35 + 0.2 * Math.sin(time * 4)).toFixed(2) + ')';
      c.lineWidth = 1; c.beginPath();
      b.linien.forEach(([i, j]) => { c.moveTo(Math.round(pts[i][0]) + 0.5, Math.round(pts[i][1]) + 0.5); c.lineTo(Math.round(pts[j][0]) + 0.5, Math.round(pts[j][1]) + 0.5); });
      c.stroke();
    }
    pts.forEach((q, n) => {
      const tw = 0.8 + 0.2 * Math.sin(time * 1.7 + n * 1.3 + id.length);
      c.globalAlpha = 0.35 * tw; p.r(q[0] - 2, q[1] - 2, 5, 5, gef ? '#ffd36a' : '#bcd0ff');
      c.globalAlpha = 1; p.r(q[0] - 1, q[1] - 1, 2, 2, gef ? '#fff2b0' : '#ffffff');
    });
  });
  // Ferner Kamm (blass), dahinter liegt nichts mehr
  const sp = 2;
  for (let x = x0; x < x1; x += sp) {
    const az = azAt(x), h = himmelKamm(az), y = Y(h);
    if (y < y1) { p.r(x, y, sp, y1 - y, '#2c3a66'); p.r(x, y, sp, 2, '#5c6c9c'); }
  }
  // Die Ruine im Norden auf dem fernen Kamm: zerfallene Mauern, zwei gebrochene Türme, blauer Dunst
  if (P.ruine) {
    const rx = X(P.ruine.az), ry = Y(P.ruine.alt), u = k / 6;
    if (rx > x0 - 90 * u && rx < x1 + 90 * u && ry > y0 - 10 && ry < y1 + 80 * u) {
      const R2 = (dx, dy, w, h, col) => p.r(rx + dx * u, ry - (dy + h) * u, Math.max(1, w * u), Math.max(1, h * u), col);
      const dunst = 0.10 + 0.05 * Math.sin(time * 0.9);
      const g = c.createRadialGradient(rx, ry - 14 * u, 0, rx, ry - 14 * u, 60 * u);
      g.addColorStop(0, 'rgba(120,180,255,' + dunst.toFixed(3) + ')'); g.addColorStop(1, 'rgba(120,180,255,0)');
      c.fillStyle = g; c.fillRect(rx - 60 * u, ry - 74 * u, 120 * u, 120 * u);
      const M = '#141a30', K = '#232c4c', S = '#c4d2f0';
      R2(-34, 0, 68, 9, M);                           // Mauersockel
      R2(-34, 9, 14, 6, M); R2(-20, 9, 6, 3, M); R2(4, 9, 18, 7, M); R2(22, 9, 6, 4, M);   // zerbrochene Mauerkrone
      R2(-30, 0, 12, 30, M); R2(-30, 30, 4, 4, M); R2(-22, 30, 4, 6, M);                // linker Turm, oben gebrochen
      R2(12, 0, 14, 40, M); R2(12, 40, 4, 5, M); R2(17, 40, 4, 8, M); R2(22, 40, 4, 3, M); // hoher Turm rechts
      R2(-6, 0, 10, 20, M); R2(-6, 20, 10, 2, K);                                       // Torbogen-Pfeiler
      R2(-4, 0, 6, 12, '#070a16');                                                     // Torbogen
      R2(-27, 18, 3, 6, '#070a16'); R2(-22, 10, 3, 5, '#070a16'); R2(16, 30, 4, 6, '#070a16'); R2(16, 14, 3, 5, '#070a16');
      // Schnee auf Kanten
      R2(-30, 34, 4, 1, S); R2(-22, 36, 4, 1, S); R2(-34, 15, 14, 1, S); R2(4, 16, 18, 1, S); R2(12, 45, 4, 1, S); R2(17, 48, 4, 1, S); R2(22, 43, 4, 1, S); R2(-6, 22, 10, 1, S); R2(22, 13, 6, 1, S);
      // Blaues Licht im hohen Turmfenster
      const L = clamp(o.licht || 0, 0, 1);
      if (L > 0) {
        const lx = rx + 18 * u, ly = ry - 33 * u, lr = (16 + 52 * L) * u;
        const gl = c.createRadialGradient(lx, ly, 0, lx, ly, lr);
        gl.addColorStop(0, 'rgba(200,236,255,' + L.toFixed(3) + ')'); gl.addColorStop(0.25, 'rgba(110,180,255,' + (0.6 * L).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(60,120,255,0)');
        c.fillStyle = gl; c.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
        c.globalAlpha = L; R2(16, 30, 4, 6, '#bfe6ff'); R2(17, 31, 2, 4, '#ffffff'); c.globalAlpha = 1;
      }
    }
  }
  // Nahe Berge mit Schneekuppen (Senke im Norden)
  for (let x = x0; x < x1; x += sp) {
    const az = azAt(x), h = himmelBerg(az), y = Y(h);
    if (y < y1) {
      p.r(x, y, sp, y1 - y, '#1a2244');
      const kappe = Math.max(0, h - 3.5) * k * 0.4 + (h > 3.5 ? 2 : 0);
      if (kappe > 0) { p.r(x, y, sp, kappe, '#a8b8e0'); p.r(x, y + kappe, sp, 1, '#6a7aa8'); }
    }
  }
  // Raunwald: Tannenspitzen vor den Bergen, darunter die verschneite Ebene
  const yb = Y(-0.6);
  if (yb < y1 + 40) {
    const tx0 = Math.floor(azAt(x0) / 1.3) - 1, tx1 = Math.ceil(azAt(x1) / 1.3) + 1;
    for (let i = tx0; i <= tx1; i++) {
      const az = i * 1.3 + ((i * 7919) % 5) * 0.12, hh = (0.9 + ((i * 104729) % 7) * 0.12) * k, x = X(az);
      for (let j = 0; j < hh; j += 2) { const w = Math.max(1, Math.round((j / hh) * k * 0.7)); p.r(x - w, yb - hh + j, w * 2 + 1, 2, '#0c1226'); }
      p.px(x, yb - hh, '#dfe8f8');
    }
    if (yb < y1) {
      p.r(x0, yb, 2 * r, y1 - yb, '#2a3864');
      for (let x = x0 - (x0 % 6); x < x1; x += 6) for (let y = yb + 4; y < y1; y += 7) p.px(x + ((y * 3) % 5), y, '#4a5a8c');
    }
  }
  // Rand der Linse: dunkler Verlauf nach außen
  const vg = c.createRadialGradient(cx, cy, r * 0.62, cx, cy, r);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,8,0.75)');
  c.fillStyle = vg; c.fillRect(x0, y0, 2 * r, 2 * r);
  if (o.kreuz) {
    const col = o.aktiv ? 'rgba(255,211,106,0.9)' : 'rgba(255,230,180,0.45)';
    p.r(cx - 16, cy, 10, 1, col); p.r(cx + 7, cy, 10, 1, col); p.r(cx, cy - 16, 1, 10, col); p.r(cx, cy + 7, 1, 10, col);
    c.strokeStyle = col; c.beginPath(); c.arc(cx + 0.5, cy + 0.5, HIMMEL.FANG * k, 0, 6.2832); c.globalAlpha = 0.35; c.stroke(); c.globalAlpha = 1;
  }
  c.restore();
  // Messingfassung
  c.lineWidth = 6; c.strokeStyle = '#7a5a22'; c.beginPath(); c.arc(cx, cy, r + 3, 0, 6.2832); c.stroke();
  c.lineWidth = 2; c.strokeStyle = '#d8b05a'; c.beginPath(); c.arc(cx, cy, r + 1, 0, 6.2832); c.stroke();
  c.lineWidth = 1;
}

// Kleine Zeichnung eines Sternbilds für die Sternkarte (mit Linien)
function himmelSkizze(c, b, cx, cy, s, col) {
  const p = Pen(c), pts = b.sterne.map(q => [cx + q[0] * s, cy - q[1] * s]);
  c.strokeStyle = col || 'rgba(90,60,30,0.8)'; c.lineWidth = 1; c.beginPath();
  b.linien.forEach(([i, j]) => { c.moveTo(Math.round(pts[i][0]) + 0.5, Math.round(pts[i][1]) + 0.5); c.lineTo(Math.round(pts[j][0]) + 0.5, Math.round(pts[j][1]) + 0.5); });
  c.stroke();
  pts.forEach(q => p.r(q[0] - 1, q[1] - 1, 3, 3, '#3a2a1e'));
}
