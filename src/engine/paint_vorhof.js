// ===== Vorhof des Phönixheiligtums (Q23) =====
// Objekte: Feuerschalen (vereist/leer/mit Hausflamme), Herz des Winters, offenes Heiligtumstor, abgelegte Eiskrone mit Funken.
// Kristallherz um (x, y), etwa 40×40; art: 'kalt' oder 'warm'
function herzForm(p, x, y, art) {
  const W = art === 'warm', a = W ? '#e08a3a' : '#4a8ad0', b = W ? '#ffc05a' : '#8ac8f4', d = W ? '#a8541e' : '#2a5a9a', l = W ? '#fff2c0' : '#eaf8ff';
  for (let i = 0; i < 34; i++) {
    const t = i / 33, br = i < 10 ? 18 : Math.round(18 * (1 - (i - 10) / 24)); if (br < 1) continue;
    if (i < 6) { const k = Math.round(Math.sqrt(1 - Math.pow((6 - i) / 6, 2)) * 9); p.r(x - 9 - k, y - 18 + i, k * 2, 1, b); p.r(x + 9 - k, y - 18 + i, k * 2, 1, a); }
    else { p.r(x - br, y - 18 + i, br, 1, t < 0.45 ? b : a); p.r(x, y - 18 + i, br, 1, t < 0.6 ? a : d); }
  }
  p.line(x, y - 12, x - 10, y - 4, l); p.line(x - 10, y - 4, x, y + 13, l); p.line(x, y - 12, x + 9, y - 3, b); p.line(x + 9, y - 3, x, y + 13, d);
  p.r(x - 13, y - 14, 5, 3, l); p.px(x - 14, y - 10, l);
}
Object.assign(PAINT_OBJ, {
  // v: 'I:eis', 'II:leer', 'III:tannenhirsch' … – Kerben am Sockel nennen die Schale
  feuerschale(p, f, R, W, H, v) {
    const [nr, st] = String(v || 'I:leer').split(':'), n = { I: 1, II: 2, III: 3, IV: 4 }[nr] || 1;
    p.ell(16, H - 3, 13, 3, 'rgba(0,0,0,0.35)');
    p.r(9, H - 18, 14, 15, '#5a5a70'); p.r(9, H - 18, 4, 15, '#7a7a92'); p.r(7, H - 5, 18, 3, '#44445a');
    for (let i = 0; i < n; i++) p.r(16 - n * 2 + i * 4, H - 13, 2, 6, '#e8c050');
    p.ell(16, H - 21, 14, 6, '#8a6a3a'); p.ell(16, H - 23, 13, 4, '#c8a050'); p.ell(16, H - 23, 10, 3, '#2a1e16');
    if (st === 'leer') return;
    if (st === 'eis') {
      p.ell(16, H - 27, 13, 9, 'rgba(150,205,250,0.85)'); p.ell(13, H - 30, 6, 4, 'rgba(235,248,255,0.9)'); p.line(18, H - 34, 22, H - 24, '#ffffff');
      [6, 12, 20, 26].forEach((x, i) => p.r(x, H - 19, 2, 5 + (i % 2) * 4, '#dff2ff')); return;
    }
    const c = HAUS[st] || HAUS.bernfuchs, s = f ? 1 : 0;
    p.ell(16, H - 31 - s, 8, 10, '#ff8a2a'); p.ell(16, H - 30 - s, 5, 8, '#ffd36a'); p.ell(16, H - 27, 3, 4, '#fff2c0');
    p.px(11 + s * 8, H - 42, '#ffd36a'); p.r(9, H - 21, 14, 2, c.b);
  },
  // Das Herz des Winters schwebt über einem Eissockel (3 Kacheln breit, mittig)
  winterherz(p, f, R, W, H, v) {
    const art = v === 'warm' ? 'warm' : 'kalt', y = 24 + [0, 1, 2, 1][f % 4], m = W / 2;
    p.ell(m, H - 5, 26, 5, 'rgba(0,0,0,0.3)'); p.r(m - 18, H - 18, 36, 13, '#6a9ac8'); p.r(m - 18, H - 18, 36, 2, '#dff2ff'); p.r(m - 13, H - 24, 26, 7, '#8ab8dc'); p.r(m - 13, H - 24, 26, 1, '#ffffff');
    p.ell(m, H - 25, 9, 2, art === 'warm' ? '#ffe6a0' : '#bfe8ff');
    herzForm(p, m, y, art);
  },
  // Heiligtumstor mit offenen Flügeln: dahinter blaues Licht
  heiligtumstor_offen(p, f, R, W, H, v) {
    const G = v === 'gold';
    p.r(0, 0, W, H, '#1a1620'); p.r(4, 4, W - 8, H - 4, '#3a2a1a'); p.ell(W / 2, 14, W / 2 - 6, 12, '#3a2a1a');
    p.r(16, 10, W - 32, H - 10, G ? '#5a2a14' : '#0c1c40'); p.r(26, 14, W - 52, H - 14, G ? '#b8682a' : '#1c3c78'); p.r(36, 20, W - 72, H - 20, G ? '#ffd07a' : '#3a6ab0');
    [[8, 1], [W - 18, 0]].forEach(([x, l]) => { p.r(x, 10, 10, H - 10, l ? '#7a5a2a' : '#5a4020'); p.r(l ? x : x + 9, 10, 1, H - 10, '#e8c050'); for (let y = 16; y < H; y += 12) p.r(x + 1, y, 8, 1, '#3a2a14'); });
    for (let i = 0; i < 12; i++) p.px(28 + ((R() * 40) | 0), 18 + ((R() * 40) | 0), G ? '#fff2b0' : '#cfe8ff');
    p.r(4, 2, W - 8, 3, G ? '#ffe6a0' : '#cfeaff');
  },
  // Raureifs Krone, abgelegt im Schnee; in der Mitte der Funke. v = 'gross': er ist gewachsen
  winterkrone(p, f, R, W, H, v) {
    const g = v === 'gross', b = H - 8, s = f % 2;
    p.ell(16, H - 4, 15, 4, 'rgba(255,255,255,0.75)');
    [[4, 12], [10, 18], [16, 22], [22, 18], [28, 12]].forEach(([x, h]) => { for (let k = 0; k < h; k++) p.r(x - Math.round((h - k) / h * 2), b - k, 1 + Math.round((h - k) / h * 3), 1, k % 5 ? '#a8d4f4' : '#e8f8ff'); });
    p.r(2, b - 3, 28, 6, '#8ac0ea'); p.r(2, b - 3, 28, 1, '#ffffff');
    if (v === 'leer') { p.r(8, b + 4, 2, 2, '#9ad0ff'); return; }
    if (g) { p.ell(16, b - 16 - s, 7, 10, '#ff8a2a'); p.ell(16, b - 14 - s, 5, 7, '#ffd36a'); p.ell(16, b - 12, 2, 4, '#fff6c8'); p.line(15, b - 24, 9, b - 30 - s, '#ffb03a'); p.line(17, b - 24, 23, b - 30 - s, '#ffb03a'); }
    else { p.ell(16, b - 9, 3, 4 + s, '#ff9a3a'); p.ell(16, b - 8, 1, 2, '#fff2b0'); }
  },
});
