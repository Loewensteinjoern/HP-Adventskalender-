// ===== Raunwald (Q11): Kacheln und Objekte für Waldpfad, Raunwald und Hüterlichtung =====

Object.assign(PAINT_TILE, {
  // Dichter Tannenwald als Wand: dunkle Kronen, Schnee auf den Spitzen, unten Schatten
  tannenwald(p, R, nb) {
    p.r(0, 0, 32, 32, '#0e2418');
    const krone = (cx, top, s) => {
      for (let y = 0; y < s; y++) { const w = (y * 0.62 + 1) | 0; p.r(cx - w, top + y, w * 2, 1, y % 4 === 3 ? '#143a22' : '#1d4a2a'); }
      p.r(cx - 2, top, 4, 2, '#e8f0fc'); p.r(cx - ((s * 0.3) | 0), top + ((s * 0.45) | 0), (s * 0.6) | 0, 1, '#dfe8f6');
    };
    krone(8 + ((R() * 3) | 0), -2, 18); krone(24 - ((R() * 3) | 0), 4, 20); krone(14 + ((R() * 4) | 0), 14, 18);
    if (nb.down && nb.down !== 'V') { p.r(0, 28, 32, 4, 'rgba(6,14,10,0.6)'); p.r(0, 31, 32, 1, '#e2eaf6'); }
    for (let i = 0; i < 4; i++) p.px((R() * 32) | 0, (R() * 32) | 0, '#2a5a36');
  },
  // Unterholz im Schnee: verschneite Büsche und Zweige – hier lauern Überfälle
  unterholz(p, R) {
    p.r(0, 0, 32, 32, '#c4d2e8');
    for (let i = 0; i < 6; i++) p.px((R() * 32) | 0, (R() * 32) | 0, '#ffffff');
    [[3, 4], [17, 1], [8, 17], [21, 18]].forEach(([x, y]) => {
      const dx = (R() * 4) | 0;
      p.ell(x + 6 + dx, y + 8, 7, 5, '#2a4a30'); p.ell(x + 5 + dx, y + 6, 6, 4, '#3a6040');
      p.ell(x + 5 + dx, y + 4, 5, 2, '#eef4ff'); p.px(x + 2 + dx, y + 9, '#5e3820'); p.px(x + 10 + dx, y + 8, '#5e3820');
      if (R() < 0.4) p.px(x + 7 + dx, y + 6, '#c8282a');
    });
  },
  // Festgetretener Waldweg mit Fußspuren
  waldweg(p, R) {
    p.r(0, 0, 32, 32, '#d6dfec');
    for (let i = 0; i < 8; i++) p.px((R() * 32) | 0, (R() * 32) | 0, R() < 0.5 ? '#bcc8dc' : '#eef4ff');
    for (let i = 0; i < 3; i++) { const x = (R() * 26) | 0, y = (R() * 26) | 0; p.ell(x + 3, y + 3, 2, 3, '#aebcd2'); p.px(x + 3, y + 1, '#98a8c2'); }
    p.r(0, 0, 32, 1, 'rgba(150,170,200,0.4)');
  },
});

Object.assign(PAINT_OBJ, {
  // Waldlaterne auf einem Holzpfahl: aus (Raureif im Glas) oder an (warmes Licht)
  waldlaterne(p, f, R, W, H, v) {
    const an = v === 'an';
    p.ell(16, H - 2, 7, 2, 'rgba(0,0,0,0.25)');
    p.r(14, 26, 5, H - 28, '#5e3820'); p.r(14, 26, 2, H - 28, '#7a4a2a'); p.r(11, H - 5, 11, 3, '#4a2c18');
    p.r(10, 8, 13, 17, '#2a2a34'); p.r(8, 5, 17, 4, '#2a2a34'); p.r(13, 2, 7, 3, '#2a2a34'); p.r(15, 0, 3, 2, '#2a2a34');
    p.r(8, 3, 17, 2, '#e8f0fc'); p.r(12, 24, 9, 2, '#2a2a34');
    if (an) {
      p.r(12, 10, 9, 13, '#ffcf6a'); p.r(13, 11, 3, 11, '#fff2b0');
      p.r(15, 13 + (f % 2), 3, 6, '#ff9a2a'); p.r(16, 15 + (f % 2), 1, 3, '#fff6d0');
    } else {
      p.r(12, 10, 9, 13, '#7a8ca8'); p.r(13, 11, 7, 11, '#a8c0dc');
      p.line(13, 12, 18, 20, '#e8f4ff'); p.line(19, 11, 14, 21, '#d8ecff'); p.px(16, 16, '#ffffff');
      p.r(16, 18, 1, 3, '#3a3a44');
    }
  },
  // Alter Wegstein im Nebel mit eingeritzter Rune (v = 1..4)
  wegstein(p, f, R, W, H, v) {
    const y0 = H - 34;
    p.ell(16, H - 3, 11, 3, 'rgba(0,0,0,0.25)');
    p.r(7, y0 + 6, 18, 26, '#6a6a78'); p.r(9, y0 + 2, 14, 6, '#6a6a78'); p.r(11, y0, 10, 3, '#6a6a78');
    p.r(7, y0 + 6, 4, 26, '#7e7e8c'); p.r(21, y0 + 8, 4, 24, '#55556a');
    p.r(9, y0 + 1, 14, 3, '#eef4ff'); p.r(7, y0 + 6, 3, 2, '#eef4ff');
    p.r(6, H - 6, 20, 4, '#e2eaf6');
    const c = '#2e2e3e', x = 13, y = y0 + 12;
    if (v === '1') { p.r(x + 2, y, 2, 12, c); p.line(x + 3, y, x + 6, y + 4, c); }
    else if (v === '2') { p.line(x, y, x + 3, y + 11, c); p.line(x + 6, y, x + 3, y + 11, c); }
    else if (v === '3') { p.r(x + 2, y, 2, 12, c); p.line(x, y + 3, x + 5, y + 3, c); p.line(x, y + 7, x + 5, y + 7, c); }
    else { p.line(x, y + 6, x + 3, y, c); p.line(x + 3, y, x + 6, y + 6, c); p.line(x, y + 6, x + 3, y + 12, c); p.line(x + 6, y + 6, x + 3, y + 12, c); }
    p.px(10, y0 + 18, '#8e8ea0'); p.px(19, y0 + 24, '#4a4a5a');
  },
  // Nebelwand über dem Weg zur Hüterlichtung (wabert langsam)
  nebelwand(p, f, R, W, H) {
    const o = f * 4;
    p.r(0, H - 30, W, 28, 'rgba(222,230,244,0.92)');
    for (let i = 0; i < 12; i++) {
      const x = ((i * 13 + o) % (W + 16)) - 8, y = H - 50 + ((i * 11) % 30);
      p.ell(x, y, 16, 10, 'rgba(206,218,238,0.85)'); p.ell(x + 5, y - 4, 10, 6, 'rgba(244,248,255,0.9)');
    }
    for (let i = 0; i < 10; i++) p.px((i * 23 + o * 3) % W, H - 8 - ((i * 7) % 18), '#ffffff');
  },
  // Der Hüterstein: großer Runenstein, vereist (v = 'eis') oder frei mit leuchtender Schrift
  hueterstein(p, f, R, W, H, v) {
    const y0 = H - 66, eis = v === 'eis';
    p.ell(32, H - 4, 26, 5, 'rgba(0,0,0,0.3)');
    p.r(16, y0 + 14, 32, 50, '#5e5e6e'); p.r(20, y0 + 6, 24, 10, '#5e5e6e'); p.r(26, y0, 12, 8, '#5e5e6e');
    p.r(16, y0 + 14, 6, 50, '#74748a'); p.r(42, y0 + 16, 6, 48, '#48485a');
    p.r(14, H - 8, 36, 5, '#e2eaf6'); p.r(24, y0, 16, 3, '#eef4ff');
    const rune = eis ? '#3a3a4c' : (f % 2 ? '#ffd36a' : '#ffb84a');
    for (let r = 0; r < 4; r++) {
      const y = y0 + 20 + r * 10;
      p.r(24, y, 2, 6, rune); p.line(28, y, 31, y + 5, rune); p.r(34, y + 1, 4, 2, rune); p.line(40, y + 5, 38, y, rune);
    }
    // Phönixzeichen oben
    p.r(30, y0 + 9, 4, 2, rune); p.px(29, y0 + 8, rune); p.px(34, y0 + 8, rune); p.px(31, y0 + 12, rune); p.px(32, y0 + 12, rune);
    if (eis) {
      p.r(12, y0 + 4, 40, H - y0 - 8, 'rgba(190,224,248,0.55)');
      p.r(12, y0 + 4, 40, 2, 'rgba(255,255,255,0.85)'); p.r(12, y0 + 4, 2, H - y0 - 8, 'rgba(255,255,255,0.6)');
      p.line(18, y0 + 12, 26, y0 + 34, 'rgba(255,255,255,0.5)'); p.line(44, y0 + 20, 40, y0 + 48, 'rgba(255,255,255,0.4)');
      for (let i = 0; i < 6; i++) p.r(14 + i * 6, H - 10, 2, 3 + (i % 3) * 2, '#c8e4f8');
    }
  },
  // Verriegelte Hintertür der Wildhüterhütte
  hintertuer(p) {
    p.r(4, 0, 24, 32, '#5e3820'); p.r(6, 2, 20, 28, '#7a4a2a');
    for (let x = 10; x < 26; x += 5) p.r(x, 2, 1, 28, '#5e3820');
    p.r(2, 13, 28, 5, '#3a2214'); p.r(2, 13, 28, 1, '#6a4428'); p.r(8, 14, 2, 3, '#a8a0b0'); p.r(22, 14, 2, 3, '#a8a0b0');
  },
});
