// ===== Sternwarte (Q12): Kacheln und Objekte für Sternstiege und Sternwarte =====

Object.assign(PAINT_TILE, {
  // Dachstuhl der Sternstiege: Schieferdach von innen, Balken, durch Ritzen funkeln Sterne
  sterndach(p, R, nb) {
    p.r(0, 0, 32, 32, '#1a1a2c');
    for (let i = 0; i < 5; i++) p.px((R() * 32) | 0, (R() * 20) | 0, R() < 0.5 ? '#cfd8f8' : '#ffffff');
    p.r(0, 0, 32, 2, '#2a2034'); p.r(13, 0, 6, 32, '#3e2a1c'); p.r(13, 0, 2, 32, '#5a3e28'); p.r(18, 0, 1, 32, '#24160e');
    if (nb.down && nb.down !== 'Z') {
      // untere Wandkante: grobe Turmsteine
      p.r(0, 18, 32, 14, '#4a4858'); p.r(0, 18, 32, 1, '#6a6878');
      for (let y = 18; y < 32; y += 7) { p.r(0, y, 32, 1, '#34323e'); const o = ((y / 7) | 0) % 2 ? 8 : 0; for (let x = o; x < 32; x += 16) p.r(x, y, 1, 7, '#34323e'); }
      p.r(0, 30, 32, 2, '#2a2832');
    }
  },
  // Schmale Holzstiege mit Querleisten (Sternstiege)
  holzstiege(p, R, nb) {
    p.r(0, 0, 32, 32, '#5a3a24');
    for (let y = 0; y < 32; y += 8) { p.r(0, y, 32, 6, '#7a5032'); p.r(0, y, 32, 1, '#9a6a42'); p.r(0, y + 6, 32, 2, '#3a2416'); }
    for (let i = 0; i < 4; i++) p.px(3 + ((R() * 26) | 0), 2 + ((R() * 4) | 0) + i * 8, '#2a1a10');
    if (R() < 0.35) p.r((R() * 26) | 0, 1 + ((R() * 3) | 0) * 8, 5, 1, '#eef4ff');
    if (nb.left === 'Z') p.r(0, 0, 3, 32, 'rgba(10,8,20,0.35)');
  },
  // Dielen der Sternwarte im Schnee, ab und zu ein eingelassener Messingstern
  sternboden(p, R, nb) {
    p.r(0, 0, 32, 32, '#6a4c34');
    for (let y = 0; y < 32; y += 8) { p.r(0, y, 32, 1, '#856046'); p.r(0, y + 7, 32, 1, '#4a3222'); p.r((nb.x * 11 + y * 3) % 32, y, 1, 7, '#4a3222'); }
    for (let i = 0; i < 4; i++) { const x = (R() * 26) | 0, y = (R() * 26) | 0; p.ell(x + 3, y + 3, 4 + ((R() * 3) | 0), 2, '#dfe8f6'); p.px(x + 2, y + 2, '#ffffff'); }
    if ((nb.x * 5 + nb.y * 3) % 11 === 0) {
      p.r(15, 8, 2, 16, '#c8a040'); p.r(8, 15, 16, 2, '#c8a040'); p.r(13, 13, 6, 6, '#c8a040'); p.px(16, 16, '#fff2b0');
    }
  },
  // Zinnen der Sternwarte: dahinter der freie Nachthimmel
  zinne(p, R, nb) {
    const boden = ch => ch === 'Q' || ch === 'd';
    p.vgrad(0, 0, 32, 32, '#0c1028', '#1c2448', 4);
    for (let i = 0; i < 4; i++) p.px((R() * 32) | 0, (R() * 32) | 0, R() < 0.6 ? '#cfd8f8' : '#ffffff');
    const stein = (x, y, w, h) => { p.r(x, y, w, h, '#6a6878'); p.r(x, y, w, 1, '#8a8898'); p.r(x, y + h - 1, w, 1, '#44424e'); p.r(x, y - 2, w, 3, '#eef4ff'); };
    if (boden(nb.down)) {
      // Brüstung mit Zinnen (nach Norden)
      p.r(0, 18, 32, 14, '#5a5868'); p.r(0, 18, 32, 1, '#7a7888'); p.r(0, 25, 32, 1, '#44424e'); p.r(10, 18, 1, 7, '#44424e'); p.r(22, 25, 1, 7, '#44424e');
      p.r(0, 16, 32, 3, '#eef4ff');
      if ((nb.x % 2) === 0) stein(4, 6, 24, 12);
    } else if (boden(nb.up)) {
      // niedrige Brüstung nach Süden, dahinter tief unten das Land
      p.r(0, 0, 32, 10, '#5a5868'); p.r(0, 0, 32, 3, '#eef4ff'); p.r(0, 9, 32, 1, '#34323e');
      p.r(0, 10, 32, 22, '#0a0e20'); if (R() < 0.5) p.px((R() * 30) | 0, 20 + ((R() * 10) | 0), '#ffcf6a');
    } else if (boden(nb.left) || boden(nb.right)) {
      const x = boden(nb.right) ? 18 : 0;
      p.r(x, 0, 14, 32, '#5a5868'); p.r(x, 0, 14, 32, '#5a5868'); p.r(boden(nb.right) ? 18 : 12, 0, 2, 32, '#eef4ff');
      for (let y = 4; y < 32; y += 8) p.r(x, y, 14, 1, '#44424e');
    }
  },
});

Object.assign(PAINT_OBJ, {
  // Windglocke am Holzgalgen. v = Zustand + Nummer (1 = größte, tiefste Glocke … 5 = kleinste):
  // eis, riss, liegt (vom Haken gefallen), ohne (Klöppel fehlt), kaefig (eingesperrt), ok, schild (Custodia)
  windglocke(p, f, R, W, H, v) {
    const zust = String(v || 'ok').replace(/\d/g, ''), n = +(String(v).replace(/\D/g, '') || 3);
    const r = 11 - n, gx = 16, top = H - 50;
    p.ell(16, H - 3, 11, 3, 'rgba(0,0,0,0.3)');
    // Galgen: Pfosten links, Querbalken
    p.r(4, top - 10, 4, H - top + 7, '#5e3820'); p.r(4, top - 10, 1, H - top + 7, '#7a4a2a');
    p.r(4, top - 12, 22, 4, '#6a4428'); p.r(4, top - 12, 22, 1, '#8a5a34'); p.r(4, top - 13, 22, 2, '#eef4ff');
    p.r(2, H - 5, 8, 3, '#4a2c18');
    const glocke = (cx, cy, rr, schief) => {
      const kc = '#c8a040', kd = '#8a6a2a', kl = '#f0d070';
      for (let y = 0; y <= rr * 2; y++) {
        const hw = Math.round(rr * 0.45 + y * 0.32 + (y > rr * 1.6 ? 2 : 0)), yy = cy + y;
        p.r(cx - hw + (schief ? y >> 2 : 0), yy, hw * 2, 1, y < 2 ? kl : kc); p.px(cx + hw - 1 + (schief ? y >> 2 : 0), yy, kd);
      }
      p.r(cx - rr + 1 + (schief ? rr >> 1 : 0), cy + rr * 2, rr * 2 - 2, 2, kd);
      p.r(cx - 2, cy - 2, 4, 3, kd);
    };
    const swing = f % 2 && zust !== 'eis' && zust !== 'kaefig' ? 1 : 0;
    if (zust === 'liegt') {
      p.r(gx - 1, top - 8, 2, 6, '#3a3a40'); p.px(gx - 2 + swing * 2, top - 2, '#3a3a40');
      // auf der Seite im Schnee
      for (let x = 0; x <= r * 2; x++) { const hh = Math.round(r * 0.45 + x * 0.32); p.r(gx - r - 2 + x, H - 8 - hh, 1, hh * 2, x < 2 ? '#f0d070' : '#c8a040'); }
      p.r(gx - r - 4, H - 6, r * 2 + 8, 3, '#e2eaf6');
      return;
    }
    p.r(gx - 1, top - 8, 2, 6, '#3a3a40');
    glocke(gx + swing, top, r, false);
    if (zust !== 'ohne') { p.r(gx - 1 + swing, top + r * 2 - 1, 3, 4, '#5a4418'); p.px(gx + swing, top + r * 2 + 2, '#2a2014'); }
    if (zust === 'ohne') { p.r(gx - 3, top + r * 2 - 1, 6, 2, '#2a2014'); }
    if (zust === 'riss') { const y0 = top + 3; for (let i = 0; i < r * 2 - 2; i++) p.px(gx - 2 + ((i >> 1) % 2 ? 1 : -1) + (i >> 2), y0 + i, '#2a1a10'); }
    if (zust === 'eis') {
      p.r(gx - r - 4, top - 4, r * 2 + 8, r * 2 + 10, 'rgba(180,220,250,0.7)');
      p.r(gx - r - 4, top - 4, r * 2 + 8, 2, 'rgba(255,255,255,0.9)'); p.r(gx - r - 4, top - 4, 2, r * 2 + 10, 'rgba(255,255,255,0.6)');
      for (let i = 0; i < 4; i++) p.r(gx - r - 2 + i * ((r * 2 + 4) / 3 | 0), top + r * 2 + 6, 2, 3 + (i % 2) * 3, '#cfe8ff');
    }
    if (zust === 'kaefig') {
      const x0 = gx - r - 4, x1 = gx + r + 4;
      for (let x = x0; x <= x1; x += 4) p.r(x, top - 5, 1, r * 2 + 9, '#a88a3a');
      p.r(x0, top - 5, x1 - x0 + 1, 1, '#c8a040'); p.r(x0, top + r * 2 + 4, x1 - x0 + 1, 1, '#c8a040');
      p.r(gx - 2, top + r * 2 + 5, 5, 5, '#6a6a72'); p.r(gx - 1, top + r * 2 + 3, 3, 3, '#8a8a92'); p.px(gx, top + r * 2 + 7, '#2a2a30');
    }
    if (zust === 'schild') {
      const a = f % 2 ? 0.55 : 0.35;
      p.r(gx - r - 3, top - 3, 1, r * 2 + 6, 'rgba(255,220,120,' + a + ')'); p.r(gx + r + 2, top - 3, 1, r * 2 + 6, 'rgba(255,220,120,' + a + ')');
      p.r(gx - r - 2, top - 4, r * 2 + 4, 1, 'rgba(255,230,150,' + a + ')');
      p.px(gx + r + 1, top + 2 + f, '#fff2b0'); p.px(gx - r - 1, top + r + f, '#fff2b0');
    }
  },
  // Wetterfahne auf steinernem Sockel; v = 'schild': Custodia liegt als goldene Kuppel darüber
  wetterfahne(p, f, R, W, H, v) {
    p.ell(16, H - 3, 12, 3, 'rgba(0,0,0,0.3)');
    p.r(6, H - 16, 20, 14, '#6a6878'); p.r(6, H - 16, 20, 2, '#eef4ff'); p.r(6, H - 3, 20, 1, '#44424e'); p.r(6, H - 16, 3, 14, '#7a7888');
    p.r(15, H - 60, 2, 44, '#3a3a40'); p.px(15, H - 60, '#8a8a92');
    // Himmelsrichtungen
    p.r(9, H - 40, 14, 1, '#3a3a40'); p.r(5, H - 42, 3, 4, '#c8a040'); p.r(24, H - 42, 3, 4, '#c8a040');
    // Pfeil mit Feder dreht sich im Wind
    const dx = [0, 2, 0, -2][f % 4];
    p.r(8 + dx, H - 54, 16, 2, '#c8a040'); p.r(22 + dx, H - 56, 3, 6, '#f0d070'); p.r(6 + dx, H - 56, 4, 2, '#a88a3a'); p.r(6 + dx, H - 52, 4, 2, '#a88a3a');
    p.circ(16, H - 60, 2, '#f0d070');
    if (v === 'schild') {
      const a = f % 2 ? 0.5 : 0.35;
      for (let k = 0; k < 14; k++) { const ang = Math.PI + k / 13 * Math.PI; p.r(Math.round(16 + Math.cos(ang) * 15), Math.round(H - 28 + Math.sin(ang) * 34), 2, 2, 'rgba(255,224,130,' + a + ')'); }
      p.px(4 + f * 3, H - 44, '#fff2b0'); p.px(26 - f * 2, H - 30, '#fff2b0');
    }
  },
  // Großes Messing-Fernrohr auf einem Dreibein, zum Himmel gerichtet
  fernrohr(p, f, R, W, H) {
    p.ell(32, H - 4, 22, 4, 'rgba(0,0,0,0.3)');
    p.line(32, H - 30, 18, H - 4, '#4a2c18'); p.line(33, H - 30, 46, H - 4, '#4a2c18'); p.line(32, H - 30, 32, H - 3, '#5e3820');
    for (let i = 0; i < 30; i++) { const x = 14 + i, y = H - 26 - Math.round(i * 0.75), w = 7 - (i >> 3); p.r(x, y - (w >> 1), 2, w, i % 9 === 0 ? '#f0d070' : '#c8a040'); p.px(x, y + (w >> 1), '#8a6a2a'); }
    p.r(42, H - 52, 6, 4, '#2a2a40'); p.px(44, H - 51, f % 2 ? '#cfe8ff' : '#ffffff');
    p.r(12, H - 26, 4, 4, '#8a6a2a');
    p.r(16, H - 36, 20, 2, '#eef4ff');
  },
  // Verschlossene Turmtür zur Sternwarte (bis Tag 12)
  turmtuer(p) {
    p.r(5, 2, 22, 30, '#3a2214'); p.ell(16, 6, 11, 6, '#3a2214');
    p.r(7, 4, 18, 28, '#6a4428'); for (let x = 11; x < 25; x += 5) p.r(x, 4, 1, 28, '#4a2c18');
    p.r(7, 12, 18, 2, '#3a3a40'); p.r(7, 24, 18, 2, '#3a3a40'); p.r(20, 17, 3, 4, '#c8a040'); p.px(21, 19, '#2a1a10');
    p.r(13, 6, 6, 4, '#2a2a40'); p.px(15, 7, '#ffffff');
  },
});
