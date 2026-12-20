// ===== Ruinen des ersten Winters (Q20) =====
// Objekte: Funkenspur, eingefrorene Ruinensäulen, gebrochene Türme, schwarzes Tor, Bodenplatten, Steintafel,
// Raureifs Eisthron, Eiswände mit Bildern, der Eisdrache Skarn (angekettet oder frei).

// Skarns Kopf als kleine Figur (Dialogbild und Sprechblase), 32×40
function drawSkarnKopf(fr) {
  const c = mkCanvas(32, 40), p = Pen(c.getContext('2d')), b = fr % 2;
  const S = '#8ab8dc', SH = '#cfe8fa', SD = '#4a7aa4';
  p.r(6, 14 + b, 22, 16, S); p.r(6, 14 + b, 22, 3, SH); p.r(6, 27 + b, 22, 3, SD);
  p.r(22, 20 + b, 9, 9, S); p.r(22, 27 + b, 9, 2, SD); p.px(29, 22 + b, '#1a2a44');
  p.r(10, 6 + b, 3, 9, SH); p.r(18, 4 + b, 3, 11, SH); p.px(11, 5 + b, '#ffffff'); p.px(19, 3 + b, '#ffffff');
  p.r(15, 18 + b, 5, 4, '#e8f8ff'); p.r(17, 19 + b, 2, 2, '#2a6ab8');
  p.r(4, 30, 26, 10, SD); p.r(4, 30, 26, 2, S);
  outline(c, '#16263e');
  return c;
}

Object.assign(PAINT_OBJ, {
  // Goldene Tropfen des Phönixfunkens im Schnee (Abziehbild)
  funkenspur(p, f, R) {
    const pts = [[9, 12], [20, 18], [14, 24]];
    pts.forEach(([x, y], i) => { const on = (i + f) % 2 === 0; p.circ(x, y, 3, on ? '#ffb040' : '#e08a2a'); p.px(x - 1, y - 1, '#fff0b0'); if (on) p.ell(x, y, 5, 2, 'rgba(255,190,90,0.35)'); });
  },
  // Uralte Säule; zu: im blauen Eispanzer, Schrift darunter nur zu ahnen. v = 'frei': aufgetaut, Rune glüht golden
  ruinensaeule(p, f, R, W, H, v) {
    const frei = v === 'frei';
    p.ell(16, H - 3, 13, 3, 'rgba(0,0,0,0.3)');
    p.r(6, H - 9, 20, 7, '#6a6c7c'); p.r(6, H - 9, 20, 2, '#8a8c9c');
    p.r(8, 10, 16, H - 19, '#7a7c8c'); p.r(8, 10, 3, H - 19, '#9a9cac'); p.r(21, 10, 3, H - 19, '#5a5c6c');
    for (let y = 18; y < H - 12; y += 9) p.r(12, y, 8, 1, '#5a5c6c');
    p.r(5, 4, 22, 7, '#6a6c7c'); p.r(5, 4, 22, 2, '#9a9cac'); p.r(5, 0, 22, 4, '#eef4fc');
    const ry = Math.round(H / 2) - 6;
    if (frei) {
      p.circ(16, ry, 6, f ? '#ffd36a' : '#ffb84a'); p.circ(16, ry, 3, '#fff2c0');
      p.r(15, ry - 9, 2, 3, '#ffd36a'); p.r(15, ry + 7, 2, 3, '#ffd36a'); p.r(7, ry, 3, 2, '#ffd36a'); p.r(22, ry, 3, 2, '#ffd36a');
    } else {
      p.r(3, 2, 26, H - 6, 'rgba(110,170,240,0.55)'); p.r(3, 2, 26, 2, 'rgba(220,240,255,0.8)'); p.r(3, 2, 3, H - 6, 'rgba(200,230,255,0.5)');
      p.r(13, ry - 2, 6, 4, f ? 'rgba(255,190,90,0.7)' : 'rgba(255,190,90,0.4)');
      for (let i = 0; i < 5; i++) p.px(6 + ((R() * 20) | 0), 6 + ((R() * (H - 16)) | 0), '#ffffff');
    }
  },
  // Gebrochener Turm aus dunklem Stein, verschneit (Leinwand 64×116)
  ruinenturm(p, f, R, W, H) {
    p.ell(32, H - 3, 28, 4, 'rgba(0,0,0,0.35)');
    p.r(6, 24, 52, H - 28, '#4a4c5e'); p.r(6, 24, 6, H - 28, '#5e6074'); p.r(52, 24, 6, H - 28, '#383a4a');
    for (let y = 30; y < H - 6; y += 10) for (let x = 6 + ((y / 10) % 2) * 8; x < 58; x += 16) p.r(x, y, 14, 1, '#383a4a');
    // gebrochene Krone
    [[6, 14], [14, 4], [22, 18], [30, 10], [38, 22], [46, 8], [52, 16]].forEach(([x, y]) => { p.r(x, y, 7, 24 - y + 10, '#4a4c5e'); p.r(x, y, 7, 3, '#eef4fc'); });
    p.r(24, 52, 14, 22, '#14161e'); p.ell(31, 52, 7, 5, '#14161e');
    p.r(4, H - 10, 56, 6, '#dfe8f6'); p.r(4, H - 10, 56, 1, '#ffffff');
    for (let i = 0; i < 6; i++) p.r(8 + ((R() * 44) | 0), 30 + ((R() * 50) | 0), 4, 2, '#cfdcee');
  },
  // Mauerrest im Schnee
  mauerrest(p, f, R, W, H) {
    p.ell(16, H - 3, 14, 3, 'rgba(0,0,0,0.3)');
    p.r(3, 10, 26, H - 13, '#4a4c5e'); p.r(3, 10, 26, 2, '#5e6074'); p.r(3, 20, 26, 1, '#383a4a');
    p.r(2, 6, 14, 6, '#eef4fc'); p.r(18, 8, 12, 4, '#eef4fc');
  },
  // Schwarzes Tor mit vier Mulden; v = 'offen': Flügel offen, Runen glühen
  ruinentor(p, f, R, W, H, v) {
    const offen = v === 'offen';
    p.r(0, 6, 64, H - 6, '#22242e'); p.r(0, 6, 64, 3, '#3a3c4a'); p.r(0, 0, 64, 7, '#eef4fc');
    p.r(4, 12, 56, H - 14, offen ? '#0a0c14' : '#16181f');
    if (!offen) { p.r(31, 12, 2, H - 14, '#0a0c12'); for (let y = 20; y < H - 4; y += 12) { p.r(6, y, 24, 1, '#2a2c36'); p.r(34, y, 24, 1, '#2a2c36'); } }
    else { p.r(4, 12, 8, H - 14, '#22242e'); p.r(52, 12, 8, H - 14, '#22242e'); }
    [[18, 26], [46, 26], [18, 46], [46, 46]].forEach(([x, y], i) => {
      if (offen) { p.circ(x, y, 4, (i + f) % 2 ? '#ffd36a' : '#ffb84a'); p.px(x, y, '#fff2c0'); }
      else { p.circ(x, y, 4, '#0a0c12'); p.circ(x, y, 2, f ? '#2a3a5a' : '#1a2438'); }
    });
  },
  // Säulengang: Feld aus Steinplatten mit eingeritzten Zeichen (Abziehbild 192×224)
  plattenboden(p, f, R, W, H) {
    for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32) {
      p.r(x + 1, y + 1, 30, 30, '#5a6684'); p.r(x + 1, y + 1, 30, 2, '#7a86a4'); p.r(x + 1, y + 29, 30, 2, '#3a4460');
      for (let k = 0; k < 3; k++) p.r(x + 8 + k * 6, y + 14, 4, 1 + ((R() * 3) | 0), '#3a4460');
      if (R() < 0.18) { p.line(x + 6, y + 6, x + 24, y + 22, '#2a3248'); p.line(x + 24, y + 22, x + 20, y + 28, '#2a3248'); }
    }
  },
  // Steintafel mit dem Vers
  steintafel(p, f, R, W, H) {
    p.ell(16, H - 3, 12, 3, 'rgba(0,0,0,0.3)');
    p.r(13, H - 14, 6, 12, '#5a5c6c');
    p.r(3, 2, 26, H - 14, '#8a8c9c'); p.r(3, 2, 26, 2, '#aaacbc'); p.r(3, H - 14, 26, 2, '#5a5c6c');
    for (let y = 7; y < H - 18; y += 4) p.r(6, y, 14 + ((R() * 6) | 0), 1, '#4a4c5c');
  },
  // Raureifs Thron aus blauem Eis, Lehne mit Eiszacken (Leinwand 64×88)
  eisthron(p, f, R, W, H) {
    p.ell(32, H - 3, 28, 4, 'rgba(0,0,0,0.3)');
    p.r(8, H - 12, 48, 10, '#4e78a6'); p.r(8, H - 12, 48, 2, '#9cc8ec');
    p.r(12, 14, 40, H - 26, '#6a98c6'); p.r(12, 14, 4, H - 26, '#bfe0f6'); p.r(48, 14, 4, H - 26, '#3e6896');
    [[12, 2], [20, 8], [28, 0], [36, 8], [44, 2]].forEach(([x, y]) => { p.r(x, y, 8, 16 - y, '#8ac0ea'); p.px(x + 3, y, '#ffffff'); });
    p.r(10, H - 34, 44, 10, '#5a86b4'); p.r(10, H - 34, 44, 2, '#cfeaff');
    p.r(4, H - 40, 8, 26, '#5a86b4'); p.r(52, H - 40, 8, 26, '#5a86b4');
    p.r(22, H - 38, 20, 3, 'rgba(230,246,255,0.7)');
  },
  // Eiswand mit verschwommenem Bild darunter (Q21: Erinnerungen)
  // v = 'leer': gesprungen, dunkles Loch (Q21, bis die Splitter zurück sind); v = 'bild': die Erinnerung leuchtet warm
  eisbild(p, f, R, W, H, v) {
    if (v === 'leer') {
      p.r(0, 0, 64, 32, '#4a6a94'); p.r(4, 2, 56, 28, '#0a1224');
      for (const [x, y, w] of [[6, 4, 10], [40, 6, 14], [14, 22, 12], [44, 24, 10]]) p.r(x, y, w, 2, '#5a86b4');
      p.line(20, 2, 30, 30, '#7ab0dc'); p.line(46, 2, 36, 30, '#7ab0dc');
      return;
    }
    if (v === 'bild') {
      p.r(0, 0, 64, 32, '#7aa4cc'); p.r(4, 2, 56, 28, '#2a4a7a'); p.r(4, 2, 56, 2, '#cfeaff');
      p.ell(32, 17, 18, 10, f ? 'rgba(255,214,120,0.45)' : 'rgba(255,214,120,0.3)');
      p.ell(26, 20, 4, 5, '#e8f6ff'); p.r(23, 13, 7, 2, '#bfe6ff'); p.ell(38, 19, 3, 3, '#f0c090'); p.r(35, 22, 7, 7, '#c83a3a');
      return;
    }
    p.r(0, 0, 64, 32, '#5a86b4'); p.r(4, 2, 56, 28, '#7ab0dc'); p.r(4, 2, 56, 2, '#cfeaff');
    p.ell(32, 17, 16, 9, f ? 'rgba(220,240,255,0.35)' : 'rgba(220,240,255,0.2)');
    p.r(28, 12, 8, 12, 'rgba(240,250,255,0.35)'); p.r(27, 9, 10, 3, 'rgba(240,250,255,0.4)');
  },
  // Der Eisdrache Skarn, zusammengerollt; zu: drei Eisketten führen zum Thron. v = 'frei': ohne Ketten, Kopf erhoben (96×104)
  skarn(p, f, R, W, H, v) {
    const frei = v === 'frei' || v === 'kampf', b = f % 2, y0 = H - 64;
    const S = '#8ab8dc', SH = '#cfe8fa', SD = '#4a7aa4', SK = '#2c4c70';
    p.ell(48, H - 4, 44, 6, 'rgba(0,0,0,0.35)');
    // Schwanz und Körper
    p.ell(70, H - 14, 24, 9, SD); p.ell(70, H - 16, 22, 7, S);
    p.ell(46, H - 22, 34, 18, S); p.ell(46, H - 30, 30, 10, SH); p.ell(46, H - 12, 30, 6, SD);
    for (let x = 22; x < 74; x += 8) p.r(x, H - 40 + Math.round(Math.abs(x - 46) / 6), 4, 5, SH);
    // Flügel (angelegt oder gespreizt)
    if (frei) { for (let i = 0; i < 4; i++) p.line(46, H - 36, 8 + i * 6, y0 - 6 + i * 4 - b * 2, SK); p.r(10, y0 + 2 - b * 2, 30, 14, 'rgba(138,184,220,0.8)'); }
    else { p.ell(52, H - 34, 18, 8, SD); p.line(36, H - 36, 66, H - 40, SK); }
    // Hals und Kopf
    const kx = frei ? 14 : 16, ky = frei ? y0 - 2 - b : y0 + 22 + b;
    p.r(kx + 10, ky + 10, 12, frei ? 34 : 14, S);
    p.r(kx, ky, 26, 16, S); p.r(kx, ky, 26, 3, SH); p.r(kx - 8, ky + 6, 10, 9, S); p.r(kx - 8, ky + 13, 10, 2, SD);
    p.r(kx + 6, ky - 7, 3, 8, SH); p.r(kx + 16, ky - 9, 3, 10, SH);
    p.r(kx + 4, ky + 5, 5, 4, '#e8f8ff'); p.r(kx + 5, ky + 6, 2, 2, v === 'frei' ? '#ffd36a' : '#2a6ab8');
    p.px(kx - 6, ky + 9, '#1a2a44');
    if (!frei) {
      // Drei Eisketten vom Hals nach links zum Thron
      for (let k = 0; k < 3; k++) {
        const yy = ky + 8 + k * 6;
        for (let x = -2; x < kx + 12; x += 6) { p.r(x, yy + ((x / 6) % 2 ? 1 : 0), 5, 3, k === 1 ? '#9cd0f6' : '#7ab0dc'); p.px(x + 1, yy, '#e8f8ff'); }
      }
    }
  },
});
