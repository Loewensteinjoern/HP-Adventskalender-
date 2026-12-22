// ===== Das Phönixheiligtum (Q24) =====
// Objekte: das große Nest (kalt/funke/hell/phoenix/leer), Wandbild mit dem ersten Phönix, Goldsäulen, Festtafel-Zubehör.
// Phönix aus dem Titelbild, s = Pixelgröße; flap = Flügel eine Zeile höher
function phoenixForm(p, x, y, s, flap) {
  const PC = { o: '#ff8a2a', y: '#ffd36a', Y: '#fff2b0', W: '#ffffff' };
  PHOENIX.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '.') continue; const fl = ch === 'y' && (i < 8 || i > 14); p.r(x + i * s, y + (j - (fl ? flap : 0)) * s, s, s, PC[ch]); } });
}
Object.assign(PAINT_OBJ, {
  heiligtumsnest(p, f, R, W, H, v) {
    const m = W / 2, b = f % 2, y = H - 24;
    // Sockel aus hellem Stein mit Goldkante
    p.ell(m, H - 5, 44, 5, 'rgba(0,0,0,0.35)'); p.r(m - 40, H - 20, 80, 15, '#8a7a72'); p.r(m - 40, H - 20, 80, 2, '#e8c050'); p.r(m - 44, H - 8, 88, 4, '#6a5c58'); p.r(m - 44, H - 8, 88, 1, '#c8a040');
    for (let i = 0; i < 5; i++) { p.r(m - 34 + i * 16, H - 15, 4, 5, '#c8a040'); p.r(m - 33 + i * 16, H - 14, 2, 3, '#fff2b0'); }
    if (v !== 'leer' && v !== 'kalt') p.ell(m, y - 2, 42, 14, v === 'funke' ? 'rgba(255,150,60,0.18)' : 'rgba(255,190,90,0.34)');
    // Nest aus Zweigen, goldene Halme dazwischen
    p.ell(m, y + 1, 38, 11, '#4a2e18'); p.ell(m, y - 2, 36, 10, '#7a4e2a');
    for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, x = m + Math.round(Math.cos(a) * 33), yy = y - 1 + Math.round(Math.sin(a) * 9); p.r(x - 5, yy, 11, 1, i % 3 === 0 ? '#e8b84a' : i % 2 ? '#9a6638' : '#3a2412'); }
    p.ell(m, y - 3, 25, 6, '#2a1a0e');
    if (v === 'kalt') { for (let i = 0; i < 9; i++) p.r(m - 30 + i * 7, y - 6 + (i % 3) * 3, 3, 2, '#dff2ff'); return; }
    p.ell(m, y - 3, 22, 5, '#6a240c'); for (let i = 0; i < 9; i++) p.r(m - 18 + i * 4, y - 5 + ((i + b) % 3), 2, 2, (i + b) % 2 ? '#ff8a2a' : '#ffd36a');
    if (v === 'leer') return;
    // Feder und Rose liegen im Nest
    for (let i = 0; i < 16; i++) p.r(m - 26 + i, y - 5 - Math.round(Math.sin(i / 16 * Math.PI) * 4), 1, 3, i % 3 ? '#ffd36a' : '#fff2b0');
    p.circ(m + 20, y - 7, 4, '#d8324a'); p.circ(m + 19, y - 8, 2, '#ff8a9a'); p.r(m + 23, y - 5, 5, 1, '#4a8a3a');
    if (v === 'funke' || v === 'hell') {
      const g = v === 'hell' ? 2 : 1; p.ell(m, y - 10 - b, 5 * g, 8 * g, '#ff8a2a'); p.ell(m, y - 9 - b, 3 * g, 6 * g, '#ffd36a'); p.ell(m, y - 7, 2 * g, 3 * g, '#fff6c8');
      p.px(m - 12, y - 20 - b * 3, '#ffd36a'); p.px(m + 11, y - 24 + b * 2, '#fff2b0'); if (g > 1) { p.r(m - 1, y - 28 - b * 2, 2, 5, '#ffb04a'); p.px(m + 6, y - 30 - b, '#fff2b0'); }
      return;
    }
    p.ell(m, y - 28, 40, 30, 'rgba(255,200,100,0.22)'); p.ell(m, y - 28, 26, 22, 'rgba(255,230,150,0.25)');
    phoenixForm(p, Math.round(m - PHOENIX[0].length * 1.5), y - 46, 3, b);
  },
  // Wandbild: der erste Phönix über vier Flammen, darunter ein kleiner Mann aus Schnee
  phoenixbild(p, f, R, W, H) {
    p.r(0, 0, W, H, '#5a3a1a'); p.r(2, 2, W - 4, H - 4, '#c8a040'); p.r(4, 4, W - 8, H - 8, '#2a1c3c'); p.vgrad(4, 4, W - 8, H - 8, '#1c1638', '#6a3040', 6);
    for (let i = 0; i < 20; i++) p.px(8 + ((R() * (W - 16)) | 0), 7 + ((R() * 24) | 0), '#ffe6b0');
    phoenixForm(p, Math.round(W / 2 - PHOENIX[0].length), 7, 2, 0);
    ['bernfuchs', 'eisvogel', 'tannenhirsch', 'sternbaer'].forEach((h, i) => { const x = W / 2 + [-58, -34, 34, 58][i]; p.ell(x, H - 14, 4, 6, '#ff8a2a'); p.ell(x, H - 13, 2, 4, '#fff2b0'); p.r(x - 5, H - 9, 10, 3, HAUS[h].b); });
    p.r(4, H - 6, W - 8, 2, '#f4f8ff'); p.circ(W / 2, H - 9, 3, '#f4f8ff'); p.circ(W / 2, H - 13, 2, '#f4f8ff');
  },
  // Goldene Säule mit Flamme obenauf
  goldsaeule(p, f, R, W, H) {
    const s = f % 2; p.ell(16, H - 4, 13, 4, 'rgba(0,0,0,0.35)'); p.r(5, H - 10, 22, 7, '#8a6a3a'); p.r(5, H - 10, 22, 1, '#e8c050');
    p.r(9, 24, 14, H - 34, '#b8904a'); p.r(9, 24, 4, H - 34, '#e8c878'); p.r(20, 24, 3, H - 34, '#8a6a34'); for (let y = 32; y < H - 12; y += 12) p.r(9, y, 14, 2, '#8a5a2a');
    p.r(6, 20, 20, 5, '#e8c050'); p.r(6, 20, 20, 1, '#fff2b0'); p.ell(16, 12 - s, 6, 9, '#ff8a2a'); p.ell(16, 13 - s, 4, 7, '#ffd36a'); p.ell(16, 16, 2, 3, '#fff6c8'); p.px(11 + s * 9, 3, '#ffd36a');
  },
  // Schneemann mit Eiskrone (nach dem Abspann baut Raureif ihn selbst)
  schneemann_krone(p, f, R, W, H) {
    p.ell(16, 46, 11, 9, '#f4f8ff'); p.ell(16, 44, 10, 7, '#ffffff'); p.ell(16, 30, 8, 7, '#f4f8ff'); p.circ(16, 17, 6, '#f4f8ff'); p.circ(15, 16, 5, '#ffffff');
    p.line(6, 30, 0, 24, '#5e3820'); p.line(26, 30, 31, 23, '#5e3820');
    p.r(13, 15, 2, 2, '#1a1a1a'); p.r(18, 15, 2, 2, '#1a1a1a'); p.r(16, 18, 5, 2, '#e8762a'); p.r(10, 22, 13, 3, '#2a3a6a'); p.r(19, 24, 3, 7, '#2a3a6a'); p.r(19, 30, 3, 1, '#ffe0a0');
    [[9, 6], [13, 9], [17, 7], [21, 6]].forEach(([x, h]) => { p.r(x, 12 - h, 2, h, '#a8d4f4'); p.px(x, 12 - h, '#ffffff'); }); p.r(9, 11, 14, 2, '#8ac0ea');
    [30, 36].forEach(y => p.r(15, y, 3, 3, '#1a1a1a'));
  },
});
// Der Phönix auf der Spitze des Schmuckbaums (Weihnachtsfest)
Object.assign(PAINT_OBJ, {
  phoenix_spitze(p, f, R, W, H) {
    const b = f % 2; p.ell(W / 2, 36, 30, 24, 'rgba(255,210,110,0.2)'); p.ell(W / 2, 36, 20, 16, 'rgba(255,236,170,0.25)'); phoenixForm(p, Math.round(W / 2 - 23), 20, 2, b); p.px(8, 20 + b * 6, '#fff2b0'); p.px(55, 46 - b * 8, '#ffd36a');
  },
});
