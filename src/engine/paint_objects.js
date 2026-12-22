// ===== Objekte und Möbel =====
// Aufruf: PAINT_OBJ[name](p, f, R, W, H) – Leinwand W×H, Grundfläche liegt unten (H - h*32 ist der Überstand nach oben)

function flame(p, x, y, f, big) {
  const h = (big ? 7 : 5) + [0, 1, -1, 1][f % 4];
  const sway = [0, 1, 0, -1][f % 4];
  p.r(x - 1, y - h + 2, 3, h - 1, '#ff9a2a');
  p.r(x - 1 + sway, y - h, 2, 3, '#ffd36a');
  p.r(x, y - h + 3, 1, h - 3, '#fff2b0');
}
function bookRow(p, R, x0, x1, yBase, hMax) {
  const cols = ['#8a2a2a', '#2a4a8a', '#3a6a3a', '#8a6a2a', '#5a2a6a', '#2a6a6a', '#a0522d', '#d0b080', '#6a1e1e', '#e09a2c'];
  let x = x0;
  while (x < x1 - 2) {
    const w = 2 + ((R() * 3) | 0), h = hMax - ((R() * 5) | 0), c = cols[(R() * cols.length) | 0];
    if (x + w > x1) break;
    if (R() < 0.08 && x + 6 < x1) { // schräg liegendes Buch
      for (let i = 0; i < 5; i++) p.r(x + i, yBase - 3 - i, 3, 3, c);
      x += 7; continue;
    }
    p.r(x, yBase - h, w, h, c); p.r(x, yBase - h, 1, h, shade(c, 0.2)); p.r(x + w - 1, yBase - h, 1, h, shade(c, -0.3));
    if (R() < 0.5) p.r(x, yBase - h + 2, w, 1, '#e8c050');
    x += w + (R() < 0.15 ? 1 : 0);
  }
}

const PAINT_OBJ = {
  // Klirrs Chaos im Sternbär-Raum (Q15): umgeworfene Möbel als Labyrinth-Wände (Leinwand 32×44, Boden unten)
  truemmer(p, f, R, W, H, v) {
    const holz = '#6e4226', holzH = '#8a5a34', holzD = '#4a2c18', stoff = '#5a3a7a', stoffH = '#7a5aa0';
    const typ = v || ['stuhl', 'buecher', 'sessel', 'tisch', 'kiste', 'globus'][Math.floor(R() * 6)];
    p.ell(16, 40, 15, 3, 'rgba(0,0,0,0.35)');
    if (typ === 'stuhl') {
      // auf der Seite: Lehne liegt flach, Beine ragen schräg nach oben
      p.r(3, 30, 22, 7, holz); p.r(3, 30, 22, 2, holzH); p.r(20, 18, 7, 19, holz); p.r(20, 18, 2, 19, holzH);
      [[6, 22], [12, 20]].forEach(([x, y]) => { p.r(x, y, 3, 10, holzD); p.r(x, y, 1, 10, holz); });
      p.r(22, 22, 3, 2, stoff);
    } else if (typ === 'buecher') {
      [[2, 34, 14, '#8a2a2a'], [14, 33, 15, '#2a4a8a'], [5, 29, 13, '#3a6a3a'], [17, 27, 11, '#d0b080'], [8, 23, 12, '#5a2a6a'], [4, 37, 10, '#a86d40']].forEach(([x, y, w, c]) => {
        p.r(x, y, w, 4, c); p.r(x, y, w, 1, shade(c, 0.25)); p.r(x + w - 2, y + 1, 2, 2, '#f4ead8');
      });
      p.r(21, 20, 6, 8, '#e8dcc0'); p.r(21, 20, 6, 1, '#c8b898'); p.r(22, 22, 4, 1, '#8a7a60');
    } else if (typ === 'sessel') {
      // umgekippter Sessel, Polster nach vorn
      p.r(2, 20, 28, 18, stoff); p.r(2, 20, 28, 3, stoffH); p.r(4, 25, 24, 10, shade(stoff, -0.15));
      p.r(2, 36, 28, 3, holzD); [[4, 14], [24, 14]].forEach(([x, y]) => p.r(x, y, 4, 7, holz));
      for (let x = 6; x < 28; x += 6) p.px(x, 30, stoffH);
    } else if (typ === 'tisch') {
      // Tisch auf der Kante: Platte steht hochkant, Beine zeigen zur Seite
      p.r(4, 12, 8, 27, holz); p.r(4, 12, 2, 27, holzH); p.r(11, 12, 1, 27, holzD);
      [[12, 16], [12, 32]].forEach(([x, y]) => { p.r(x, y, 16, 4, holz); p.r(x, y, 16, 1, holzH); });
    } else if (typ === 'kiste') {
      p.r(3, 18, 26, 20, '#7a4a2a'); p.r(3, 18, 26, 2, '#9a623a'); p.r(3, 36, 26, 2, holzD);
      p.r(3, 18, 2, 20, '#5e3820'); p.r(27, 18, 2, 20, '#5e3820'); p.r(3, 27, 26, 2, '#5e3820');
      p.r(8, 13, 9, 6, '#b8322a'); p.r(12, 13, 2, 6, '#ffd36a'); p.r(18, 15, 7, 4, '#33508a');
    } else {
      // umgefallener Globus mit Ständer, Sterntisch-Splitter
      p.r(3, 34, 18, 3, holz); p.r(18, 22, 3, 14, holzD);
      p.circ(13, 26, 9, '#2a4a8a'); p.ell(11, 24, 4, 3, '#3a7a4a'); p.ell(16, 29, 3, 2, '#3a7a4a'); p.px(9, 21, '#8ab0e8');
      [[24, 35], [27, 32], [22, 38]].forEach(([x, y]) => p.r(x, y, 3, 2, '#c8b898'));
    }
    // Reif von Klirr
    for (let x = 2; x < 30; x += 5) p.px(x + (x % 3), 17 + (x % 7), '#cfeaff');
  },
  // Dunkelheit, so dicht wie eine Wand – erst Luxa vertreibt sie
  finsternis(p, f) {
    for (let i = 0; i < 70; i++) {
      const a = i * 2.39 + f * 0.6, r = 3 + (i % 13);
      p.r(16 + Math.cos(a) * r - 2, 26 + Math.sin(a) * r * 1.2 - 2, 5, 5, i % 3 ? '#04060c' : '#0a0e1c');
    }
    p.r(4, 10, 24, 32, 'rgba(2,3,8,0.85)');
    if (f % 4 === 1) { p.px(12, 22, '#3a5a9a'); p.px(19, 22, '#3a5a9a'); }
  },
  // Frostnacht: Das Feuer ist fast aus, nur blaue Glut glimmt, Reif kriecht über die Steine
  kamin_frost(p, f, R) {
    PAINT_OBJ.kamin(p, 0, R);
    p.r(27, 46, 42, 30, '#14182a'); p.ell(48, 46, 21, 8, '#14182a');
    p.r(32, 66, 30, 4, '#2a2a3a'); p.r(36, 62, 22, 4, '#222232');
    for (let x = 33; x < 61; x += 4) p.px(x + (f % 2), 69, f % 2 ? '#4a8ad8' : '#7ab8ff');
    [[42, 64], [50, 63]].forEach(([x, y], i) => { p.r(x, y - 3 - ((f + i) % 2), 3, 3, '#5a9ae8'); p.px(x + 1, y - 4 - ((f + i) % 2), '#bfe6ff'); });
    // Reif auf Sims und Umrandung
    for (let x = 0; x < 96; x += 3) { p.px(x, 18 + (x % 2), '#eaf8ff'); if (x % 9 === 0) p.r(x, 26, 1, 2 + (x % 4), '#cfeaff'); }
    for (let y = 30; y < 76; y += 4) { p.px(5 + (y % 3), y, '#cfeaff'); p.px(89 - (y % 3), y, '#cfeaff'); }
    [[30, 0], [48, 1], [66, 2]].forEach(([x]) => p.r(x - 2, 4, 4, 2, '#3a3a48'));
  },
  // Klirrs Eisschloss: Eis versiegelt den Kamin, sechs Schlösser mit Zahlenrädern frieren darin
  kamin_eis(p, f, R) {
    PAINT_OBJ.kamin_frost(p, f, R);
    p.r(22, 34, 52, 44, 'rgba(170,215,255,0.72)'); p.r(22, 34, 52, 3, 'rgba(235,248,255,0.9)');
    p.r(24, 38, 2, 36, 'rgba(255,255,255,0.45)'); p.r(60, 40, 1, 30, 'rgba(255,255,255,0.35)');
    for (let i = 0; i < 6; i++) {
      const x = 28 + (i % 3) * 16, y = 44 + Math.floor(i / 3) * 16;
      p.r(x + 2, y - 4, 6, 2, '#6a7a92'); p.r(x + 1, y - 3, 2, 4, '#6a7a92'); p.r(x + 7, y - 3, 2, 4, '#6a7a92');
      p.r(x, y, 10, 9, '#8a9ab2'); p.r(x, y, 10, 2, '#b0c0d8'); p.r(x + 3, y + 3, 4, 4, '#2a3448'); p.px(x + 4 + ((f + i) % 2), y + 4, '#9ad0ff');
    }
    [[30, 78], [44, 78], [58, 78], [70, 76]].forEach(([x, y], i) => p.r(x, y, 2, 3 + (i % 2) * 2, '#eaf8ff'));
  },
  // Jörn, zu Eis erstarrt, ein Päckchen fest in den Händen
  joern_eis(p, f, R) {
    const g = p.g, img = SPR.get('joern', 'right', 0), c = mkCanvas(32, 40), h = c.getContext('2d');
    h.drawImage(img, 0, 0); h.globalCompositeOperation = 'source-atop'; h.fillStyle = 'rgba(150,200,255,0.62)'; h.fillRect(0, 0, 32, 40); h.globalCompositeOperation = 'source-over';
    g.drawImage(c, 0, 0);
    // Päckchen mit Schleife vor der Brust
    p.r(15, 21, 10, 8, '#7a3a4a'); p.r(15, 21, 10, 1, '#9a5a6a'); p.r(19, 21, 2, 8, '#e8c050'); p.r(15, 24, 10, 1, '#e8c050'); p.r(17, 19, 2, 2, '#e8c050'); p.r(21, 19, 2, 2, '#e8c050');
    p.r(15, 21, 10, 8, 'rgba(170,215,255,0.35)');
    // Eiskruste
    p.r(5, 4, 22, 2, 'rgba(235,248,255,0.8)'); p.r(4, 10, 2, 26, 'rgba(235,248,255,0.6)'); p.r(27, 12, 2, 22, 'rgba(200,230,255,0.6)');
    [[8, 38], [12, 39], [20, 38], [25, 39]].forEach(([x, y]) => p.r(x, y - 3, 2, 3, '#eaf8ff'));
    [[9, 8], [22, 14], [11, 30], [24, 26], [16, 6]].forEach(([x, y]) => { p.px(x, y, '#ffffff'); p.px(x - 1, y, 'rgba(255,255,255,0.6)'); p.px(x + 1, y, 'rgba(255,255,255,0.6)'); });
  },
  // Custodia hält: das Feuer brennt, davor schimmert eine goldene Schutzkuppel mit wandernden Runen
  kamin_schutz(p, f, R) {
    PAINT_OBJ.kamin(p, f, R);
    for (let a = 0; a <= 32; a++) {
      const w = Math.PI * a / 32, x = Math.round(48 - Math.cos(w) * 30), y = Math.round(76 - Math.sin(w) * 36);
      p.px(x, y, (a + f) % 4 === 0 ? '#fff6c8' : 'rgba(255,220,120,0.85)'); p.px(x, y + 1, 'rgba(255,220,120,0.35)');
    }
    for (let i = 0; i < 4; i++) { const w = Math.PI * ((i * 8 + f * 2) % 32) / 32, x = Math.round(48 - Math.cos(w) * 26), y = Math.round(74 - Math.sin(w) * 31); p.r(x - 1, y - 1, 3, 3, '#ffe38a'); p.px(x, y, '#ffffff'); }
  },
  kamin(p, f, R) {
    // Steinumrandung
    p.r(4, 0, 88, 76, '#a88a6a');
    for (let y = 2; y < 76; y += 7) for (let x = 4 + ((y / 7) % 2 ? 6 : 0); x < 92; x += 12) { p.r(x, y, 11, 1, '#7e6450'); p.r(x + 11, y - 6, 1, 6, '#7e6450'); p.r(x, y + 1, 11, 1, '#c0a284'); }
    p.r(4, 0, 2, 76, '#7e6450'); p.r(90, 0, 2, 76, '#6a5242');
    // Feueröffnung mit Bogen
    p.ell(48, 44, 24, 10, '#2a140c'); p.r(24, 44, 48, 32, '#2a140c');
    p.ell(48, 46, 21, 8, '#3a1a12'); p.r(27, 46, 42, 30, '#3a1a12');
    for (let y = 50; y < 74; y += 5) for (let x = 28 + (y % 10 ? 5 : 0); x < 68; x += 10) p.r(x, y, 9, 1, '#2a120a');
    // Glutbett und Scheite
    p.r(30, 70, 36, 4, '#5a1a0a'); for (let x = 31; x < 65; x += 3) p.px(x + (f % 2), 71, f % 2 ? '#ff6a1a' : '#ffaa3a');
    p.r(32, 64, 30, 5, '#5a3218'); p.r(32, 64, 30, 1, '#7a4a28'); p.r(38, 60, 22, 5, '#4a2812'); p.r(38, 60, 22, 1, '#6a3e20');
    // Flammen (4 Bilder)
    const H = [[18, 24, 16, 20, 14], [20, 18, 24, 15, 18], [16, 22, 19, 24, 15], [21, 17, 22, 18, 20]][f];
    H.forEach((h, i) => {
      const x = 34 + i * 7, y = 64;
      p.r(x, y - h, 6, h, '#e0442a'); p.r(x + 1, y - h - 2, 4, 3, '#e0442a');
      p.r(x + 1, y - h + 4, 4, h - 4, '#ff8a2a'); p.r(x + 2, y - h + 9, 2, h - 9, '#ffd36a');
    });
    p.r(40, 52, 16, 10, 'rgba(255,240,170,0.55)');
    // Kaminsims mit Girlande, Kerzen und Strümpfen
    p.r(0, 18, 96, 8, '#5a341c'); p.r(0, 18, 96, 2, '#8a5a34'); p.r(0, 26, 96, 2, '#2e1a0e');
    for (let x = 2; x < 94; x += 5) { p.ell(x + 2, 16 + (x % 3), 4, 3, '#2f6a32'); p.px(x + 1, 15, '#4a8a3e'); }
    for (let x = 6; x < 94; x += 11) p.r(x, 18, 2, 2, '#c8282a');
    [[30, 0], [48, 1], [66, 2]].forEach(([x, k]) => { p.r(x - 2, 6, 4, 10, '#f4ead8'); p.r(x - 2, 6, 1, 10, '#fffaf0'); flame(p, x, 6, f + k, false); });
    p.r(18, 28, 9, 12, '#c8282a'); p.r(18, 28, 9, 3, '#f4ead8'); p.r(16, 37, 8, 5, '#c8282a');
    p.r(70, 28, 9, 12, '#4f6b2a'); p.r(70, 28, 9, 3, '#e09a2c'); p.r(72, 37, 8, 5, '#4f6b2a'); p.r(74, 32, 2, 2, '#e09a2c'); p.px(73, 31, '#e09a2c'); p.px(76, 31, '#e09a2c');
    // Herdplatte
    p.r(0, 76, 96, 18, '#8d7c6a'); p.r(0, 76, 96, 2, '#b0a08a'); p.r(0, 90, 96, 4, '#5e5246');
    for (let x = 0; x < 96; x += 16) p.r(x, 78, 1, 12, '#6e6052');
    // Schürhaken
    p.r(86, 56, 2, 22, '#3a3a40'); p.r(84, 54, 6, 2, '#5a5a62'); p.r(83, 76, 8, 2, '#2a2a30');
  },
  tuer(p) {
    p.ell(16, 20, 13, 12, '#3a2214'); p.r(3, 20, 26, 44, '#3a2214');
    p.ell(16, 21, 11, 10, '#7a4a2a'); p.r(5, 21, 22, 43, '#7a4a2a');
    for (let x = 5; x < 27; x += 5) p.r(x, 12, 1, 52, '#5e3820');
    [[8, 28], [23, 28], [8, 50], [23, 50]].forEach(([x, y]) => { p.r(x, y, 2, 2, '#2a2a30'); p.px(x, y, '#7a7a82'); });
    p.r(5, 36, 22, 2, '#3a3a40'); p.r(5, 54, 22, 2, '#3a3a40');
    p.r(22, 42, 3, 3, '#e8c050');
    // Kranz
    p.ell(16, 24, 7, 7, '#2f6a32'); p.ell(16, 24, 4, 4, '#7a4a2a');
    for (let a = 0; a < 6; a++) p.r(16 + Math.round(Math.cos(a) * 6) - 1, 24 + Math.round(Math.sin(a) * 6) - 1, 2, 2, '#c8282a');
    p.r(14, 29, 5, 3, '#e09a2c');
  },
  banner(p) {
    p.r(3, 5, 26, 2, '#5a3a20'); p.r(2, 4, 2, 4, '#e8c050'); p.r(28, 4, 2, 4, '#e8c050');
    p.r(5, 7, 22, 46, '#e09a2c'); p.r(7, 7, 18, 44, '#4f6b2a');
    for (let i = 0; i < 6; i++) { p.r(5 + i, 53 + i, 11 - i * 2 + 1, 1, '#e09a2c'); p.r(16 + i, 53 + i, 11 - i * 2, 1, '#e09a2c'); }
    // Fuchskopf
    p.ell(16, 28, 7, 6, '#e8762a');
    for (let i = 0; i < 5; i++) { p.r(10 + i, 18 + i, 3 - (i > 2 ? 1 : 0), 1, '#e8762a'); p.r(20 - i + 1, 18 + i, 3 - (i > 2 ? 1 : 0), 1, '#e8762a'); }
    p.r(11, 20, 1, 2, '#3a2010'); p.r(21, 20, 1, 2, '#3a2010');
    p.ell(13, 32, 3, 2, '#fff4e0'); p.ell(19, 32, 3, 2, '#fff4e0'); p.ell(16, 33, 2, 2, '#fff4e0');
    p.r(15, 33, 2, 2, '#2a1a12'); p.r(12, 27, 2, 2, '#2a1a12'); p.r(19, 27, 2, 2, '#2a1a12');
    p.r(9, 42, 14, 1, '#e8c050'); p.r(11, 45, 10, 1, '#e8c050');
  },
  wanduhr(p, f) {
    p.r(8, 2, 16, 60, '#5e3820'); p.r(8, 2, 16, 2, '#8a5a34'); p.r(9, 4, 1, 56, '#7a4a2a');
    p.r(6, 0, 20, 4, '#4a2c18');
    p.circ(16, 15, 6, '#e8c050'); p.circ(16, 15, 5, '#f4ead8');
    p.r(16, 11, 1, 5, '#2a1a12'); p.r(16, 15, 3, 1, '#2a1a12');
    p.r(11, 26, 10, 30, '#2a1a12');
    const sx = f ? 3 : -3;
    p.line(16, 27, 16 + sx, 48, '#c8a040'); p.circ(16 + sx, 49, 3, '#e8c050'); p.px(15 + sx, 48, '#fff2b0');
  },
  fenster(p, f) {
    p.r(2, 2, 60, 26, '#4a2c18');
    p.vgrad(5, 5, 54, 20, '#121c40', '#33508a', 4);
    p.circ(48, 10, 3, '#f4f0d0'); p.px(47, 9, '#ffffff');
    for (let i = 0; i < 14; i++) {
      const x = 5 + ((i * 37 + f * (i % 3 + 1) * 2) % 54), y = 5 + ((i * 23 + f * 3 + i) % 20);
      p.px(x, y, '#eef4ff');
    }
    p.r(5, 20, 54, 5, '#c8d8f0'); p.r(5, 20, 54, 1, '#eef4ff');
    p.r(31, 5, 2, 20, '#4a2c18'); p.r(5, 14, 54, 2, '#4a2c18');
    p.r(0, 26, 64, 4, '#7a4a2a'); p.r(0, 26, 64, 1, '#a86d40');
    p.r(2, 24, 18, 3, '#eef4ff'); p.r(40, 25, 20, 2, '#eef4ff');
    p.r(0, 0, 6, 28, '#4f6b2a'); p.r(58, 0, 6, 28, '#4f6b2a'); p.r(0, 0, 6, 2, '#e09a2c'); p.r(58, 0, 6, 2, '#e09a2c');
    p.r(1, 16, 5, 2, '#e09a2c'); p.r(58, 16, 5, 2, '#e09a2c');
  },
  regal_hoch(p, f, R) {
    p.r(1, 0, 62, 76, '#4a2c18'); p.r(1, 0, 62, 4, '#6e4428'); p.r(0, 0, 64, 2, '#8a5a34');
    p.r(4, 4, 56, 66, '#2a180e');
    [20, 38, 56].forEach(y => { p.r(4, y, 56, 3, '#6e4428'); p.r(4, y, 56, 1, '#8a5a34'); });
    bookRow(p, R, 5, 59, 20, 15); bookRow(p, R, 5, 59, 38, 15); bookRow(p, R, 5, 59, 56, 15);
    p.r(4, 59, 56, 11, '#3a2214'); bookRow(p, R, 6, 34, 70, 10);
    p.r(44, 64, 6, 6, '#c0603a'); p.r(45, 60, 4, 4, '#3a7a3a'); // kleine Topfpflanze
    p.r(1, 70, 62, 6, '#3a2214'); p.r(1, 74, 62, 2, '#24140a');
  },
  // Geheimes Regal in der Bibliothek: wie regal_hoch, aber ein Tisch schmal, mit feinem Mittelspalt und Kratzspuren unten (Q13)
  regal_geheim(p, f, R) {
    p.r(0, 0, 32, 72, '#4a2c18'); p.r(0, 0, 32, 4, '#6e4428'); p.r(0, 0, 32, 2, '#8a5a34');
    p.r(2, 4, 28, 60, '#2a180e');
    [18, 34, 50].forEach(y => { p.r(2, y, 28, 3, '#6e4428'); p.r(2, y, 28, 1, '#8a5a34'); });
    bookRow(p, R, 3, 29, 18, 13); bookRow(p, R, 3, 29, 34, 13); bookRow(p, R, 3, 29, 50, 13);
    p.r(2, 56, 28, 8, '#3a2214'); bookRow(p, R, 4, 24, 64, 8);
    p.r(0, 68, 32, 4, '#24140a');
    [[3, 65], [6, 65], [9, 65], [12, 65]].forEach(([x, y], i) => { for (let k = 0; k <= i; k++) p.px(x + k, y, '#1a0e08'); });
    p.r(15, 6, 1, 58, '#140a06');
  },
  sessel(p) {
    p.r(5, 2, 22, 22, '#4f6b2a'); p.r(5, 2, 22, 2, '#6f8f3a');
    p.px(11, 9, '#33481a'); p.px(20, 9, '#33481a'); p.px(16, 14, '#33481a');
    p.r(3, 16, 26, 22, '#4f6b2a'); p.r(2, 14, 6, 22, '#5d7a30'); p.r(24, 14, 6, 22, '#5d7a30');
    p.r(2, 14, 6, 2, '#7a9a44'); p.r(24, 14, 6, 2, '#7a9a44');
    p.r(8, 20, 16, 10, '#e09a2c'); p.r(8, 20, 16, 2, '#f4c35a');
    p.r(4, 36, 3, 6, '#3a2214'); p.r(25, 36, 3, 6, '#3a2214');
  },
  sessel_ruecken(p) {
    p.r(4, 18, 24, 18, '#4f6b2a');
    p.r(2, 18, 5, 18, '#5d7a30'); p.r(25, 18, 5, 18, '#5d7a30');
    p.ell(16, 12, 12, 8, '#4f6b2a'); p.r(4, 12, 24, 24, '#4f6b2a');
    p.r(5, 6, 22, 1, '#6f8f3a'); p.r(4, 34, 24, 2, '#33481a');
    p.r(4, 12, 1, 24, '#e09a2c'); p.r(27, 12, 1, 24, '#e09a2c');
    p.r(4, 36, 3, 6, '#3a2214'); p.r(25, 36, 3, 6, '#3a2214');
  },
  sofa_ruecken(p) {
    p.r(2, 14, 92, 24, '#4f6b2a'); p.r(2, 14, 92, 2, '#6f8f3a');
    p.r(0, 12, 8, 26, '#5d7a30'); p.r(88, 12, 8, 26, '#5d7a30'); p.r(0, 12, 8, 2, '#7a9a44'); p.r(88, 12, 8, 2, '#7a9a44');
    p.r(2, 36, 92, 2, '#33481a');
    for (let x = 12; x < 90; x += 22) p.r(x, 16, 1, 20, '#3e5520');
    p.r(56, 8, 26, 26, '#f0e4cc'); for (let y = 12; y < 34; y += 6) p.r(56, y, 26, 2, '#c8282a');
    for (let x = 57; x < 82; x += 3) p.px(x, 34, '#f0e4cc');
    p.r(14, 6, 14, 10, '#e09a2c'); p.r(14, 6, 14, 2, '#f4c35a');
    p.r(4, 38, 4, 5, '#3a2214'); p.r(88, 38, 4, 5, '#3a2214');
  },
  beistelltisch(p, f) {
    p.r(14, 22, 4, 18, '#4a2c18'); p.r(10, 38, 12, 3, '#3a2214');
    p.ell(16, 20, 12, 5, '#6e4428'); p.ell(16, 19, 12, 4, '#8a5a34');
    p.r(6, 15, 10, 4, '#2a4a8a'); p.r(6, 15, 10, 1, '#4a6aaa'); p.r(7, 13, 8, 2, '#8a2a2a');
    p.r(19, 9, 3, 9, '#f4ead8'); flame(p, 20, 9, f * 2, false);
  },
  stehlampe(p) {
    p.ell(16, 62, 7, 2, '#3a2214');
    p.r(15, 16, 2, 46, '#c8a040'); p.r(15, 16, 1, 46, '#e8c050');
    for (let i = 0; i < 14; i++) p.r(10 - i / 3, 2 + i, 12 + i * 2 / 3, 1, i < 2 ? '#f8d070' : '#f0b050');
    p.r(6, 15, 20, 2, '#c8762a'); p.r(8, 17, 16, 2, 'rgba(255,230,160,0.8)');
  },
  tisch_rund(p, f) {
    p.r(14, 26, 4, 16, '#3a2214'); p.r(46, 26, 4, 16, '#3a2214');
    p.ell(32, 22, 30, 9, '#5e3820'); p.ell(32, 21, 30, 8, '#7a4a2a'); p.ell(32, 20, 28, 6, '#8a5a34');
    p.ell(32, 18, 12, 5, '#2f6a32'); p.ell(32, 18, 7, 2, '#5e3820');
    for (let a = 0; a < 8; a++) p.r(32 + Math.round(Math.cos(a * 0.8) * 11), 18 + Math.round(Math.sin(a * 0.8) * 4), 2, 1, '#c8282a');
    [[23, 15], [29, 12], [36, 12], [42, 15]].forEach(([x, y], i) => { p.r(x - 1, y - 6, 3, 7, '#c8282a'); p.r(x - 1, y - 6, 1, 7, '#e85a4a'); flame(p, x, y - 6, f + i, false); });
    p.r(8, 16, 7, 7, '#f4ead8'); p.r(9, 16, 5, 2, '#6a3a1e'); p.r(15, 18, 2, 3, '#f4ead8');
    p.r(49, 17, 7, 7, '#e09a2c'); p.r(49, 15, 7, 3, '#ffffff'); p.r(51, 13, 3, 2, '#ffffff'); p.r(56, 19, 2, 3, '#e09a2c');
  },
  teppich(p) {
    p.ell(80, 48, 76, 44, '#a8661a'); p.ell(80, 48, 72, 40, '#e09a2c');
    p.ell(80, 48, 64, 34, '#4f6b2a'); p.ell(80, 48, 58, 29, '#e8a840');
    p.ell(80, 48, 44, 20, '#c07a24'); p.ell(80, 48, 40, 17, '#e8a840');
    for (let a = 0; a < 24; a++) { const x = 80 + Math.cos(a / 24 * 6.283) * 61, y = 48 + Math.sin(a / 24 * 6.283) * 31.5; p.r(x - 1, y - 1, 3, 3, '#f4c35a'); }
    for (let a = 0; a < 12; a++) { const x = 80 + Math.cos(a / 12 * 6.283) * 30, y = 48 + Math.sin(a / 12 * 6.283) * 13; p.r(x - 2, y - 1, 4, 2, '#4f6b2a'); }
    p.ell(80, 48, 9, 5, '#4f6b2a'); p.ell(80, 48, 5, 3, '#e8762a');
    for (let y = 30; y < 68; y += 3) { p.r(2, y, 4, 1, '#d8c8a0'); p.r(154, y, 4, 1, '#d8c8a0'); }
  },
  korb(p) {
    p.ell(16, 21, 15, 9, '#7a5028'); p.ell(16, 20, 14, 8, '#a87840');
    for (let x = 3; x < 30; x += 3) p.r(x, 15, 1, 12, '#7a5028');
    p.ell(16, 19, 11, 5, '#b8322a'); p.ell(16, 18, 9, 3, '#d04a3a');
  },
  // Doppelkörbchen für Diego und Mailo (ab Tag 8)
  korb2(p) {
    p.ell(32, 21, 31, 9, '#7a5028'); p.ell(32, 20, 30, 8, '#a87840');
    for (let x = 6; x < 59; x += 3) p.r(x, 15, 1, 12, '#7a5028');
    p.ell(32, 19, 27, 5, '#b8322a'); p.ell(32, 18, 25, 3, '#d04a3a');
  },
  // Vorderer Rand des Doppelkörbchens (wird über die Hunde gemalt, damit sie im Korb liegen)
  korb2_vorn(p) {
    for (let x = 1; x < 63; x++) {
      const u = (x + 0.5 - 32) / 31, v = (x + 0.5 - 32) / 27;
      if (Math.abs(u) >= 1) continue;
      const yb = Math.round(21 + 9 * Math.sqrt(1 - u * u));
      const yt = Math.abs(v) < 1 ? Math.round(20 + 5 * Math.sqrt(1 - v * v)) : Math.round(21 - 9 * Math.sqrt(1 - u * u));
      if (yb <= yt) continue;
      p.r(x, yt, 1, yb - yt, x % 3 === 0 ? '#7a5028' : '#a87840');
      p.r(x, yt, 1, 1, '#c8965a'); p.r(x, yb - 1, 1, 1, '#5a3a1c');
    }
  },
  pflanze(p) {
    p.r(9, 34, 14, 12, '#c0603a'); p.r(8, 32, 16, 3, '#d8784a'); p.r(9, 44, 14, 2, '#8a3e22'); p.r(10, 35, 2, 8, '#d8784a');
    [[16, 10, 5, 7], [9, 18, 5, 6], [23, 17, 5, 6], [12, 27, 5, 4], [21, 26, 5, 4], [16, 20, 4, 6], [6, 26, 3, 4], [26, 25, 3, 4]]
      .forEach(([x, y, rx, ry], i) => { p.ell(x, y, rx, ry, i % 2 ? '#2f6a32' : '#3a7a3a'); p.r(x - 1, y - ry + 1, 2, 1, '#5aa04a'); });
    p.r(15, 20, 2, 13, '#2a5a2a');
  },
  farn(p) {
    p.r(9, 32, 14, 12, '#4f6b2a'); p.r(8, 30, 16, 3, '#6f8f3a'); p.r(9, 42, 14, 2, '#33481a');
    for (let i = 0; i < 7; i++) {
      const a = -2.6 + i * 0.6, len = 14 + (i % 2) * 4;
      for (let s = 0; s < len; s++) {
        const x = 16 + Math.cos(a) * s, y = 30 + Math.sin(a) * s * 0.9 + s * s * 0.02;
        p.px(x, y, '#3a7a3a'); if (s % 3 === 0) { p.px(x - 1, y - 1, '#5aa04a'); p.px(x + 1, y - 1, '#4a8a3e'); }
      }
    }
  },
  buecherstapel(p) {
    [[6, 30, 20, '#8a2a2a'], [8, 26, 18, '#2a4a8a'], [5, 22, 21, '#3a6a3a'], [9, 18, 16, '#d0b080'], [7, 14, 18, '#5a2a6a']].forEach(([x, y, w, c]) => {
      p.r(x, y, w, 4, c); p.r(x, y, w, 1, shade(c, 0.25)); p.r(x + 1, y + 1, w - 2, 2, shade(c, 0.05)); p.r(x + w - 2, y + 1, 2, 2, '#f4ead8');
    });
  },
  kommode(p) {
    p.r(2, 14, 60, 34, '#6e4226'); p.r(0, 12, 64, 4, '#8a5a34'); p.r(0, 12, 64, 1, '#a86d40');
    [18, 28, 38].forEach(y => { p.r(5, y, 54, 8, '#7a4a2a'); p.r(5, y + 7, 54, 1, '#4a2c18'); p.r(30, y + 3, 4, 2, '#e8c050'); });
    p.r(4, 47, 4, 3, '#3a2214'); p.r(56, 47, 4, 3, '#3a2214');
    p.r(8, 2, 12, 10, '#e8c050'); p.r(9, 3, 10, 8, '#33508a'); p.r(11, 6, 6, 4, '#e8c27a'); p.r(12, 5, 2, 2, '#3a2a1e'); // Bild von Diego
    p.r(40, 4, 9, 9, '#cfe0ea'); p.r(40, 3, 9, 2, '#b8322a'); p.r(42, 8, 4, 2, '#c89a5a'); // Keksdose
    p.r(52, 8, 8, 4, '#c8282a'); p.r(52, 8, 8, 1, '#f4ead8');
  },
  // Nikolaus-Kiste: eine Holzkiste, aus der bunte Päckchen herausschauen
  // Finns Päckchen (N14) am Boden; v 'eins' = nur noch das siebte, blaue
  paeckchen(p, f, R, W, H, v) {
    const g = (x, y, w, h, c, b) => { p.r(x - 1, y - 1, w + 2, h + 2, '#1a1016'); p.r(x, y, w, h, c); p.r(x, y, w, 1, shade(c, 0.3)); p.r(x + (w >> 1) - 1, y, 2, h, b); p.r(x, y + (h >> 1), w, 2, b); p.r(x + (w >> 1) - 3, y - 2, 2, 2, b); p.r(x + (w >> 1) + 1, y - 2, 2, 2, b); };
    p.ell(16, 29, 14, 3, 'rgba(0,0,0,0.3)');
    if (v === 'eins') return g(9, 16, 14, 12, '#2f62b4', '#ffd36a');
    g(3, 10, 11, 9, '#7a4a9a', '#ffd36a'); g(16, 8, 13, 11, '#3a7a3a', '#f4ead8'); g(1, 19, 9, 9, '#c8322a', '#ffd36a'); g(12, 18, 10, 10, '#d8a838', '#b8322a'); g(23, 20, 8, 8, '#f4ead8', '#3a7a3a');
  },
  geschenkkiste(p) {
    p.r(2, 28, 28, 18, '#7a4a2a'); p.r(2, 28, 28, 2, '#9a623a'); p.r(2, 44, 28, 2, '#4a2c18');
    p.r(2, 28, 2, 18, '#5e3820'); p.r(28, 28, 2, 18, '#5e3820');
    p.r(5, 14, 10, 14, '#b8322a'); p.r(5, 14, 10, 2, '#8a241e'); p.r(9, 14, 2, 14, '#ffd36a');
    p.r(16, 10, 11, 18, '#3a6a3a'); p.r(16, 10, 11, 2, '#2a4a2a'); p.r(20, 10, 3, 18, '#e8c050');
    p.r(6, 4, 8, 10, '#33508a'); p.r(6, 4, 8, 2, '#22386a'); p.r(9, 4, 2, 10, '#f4ead8');
    [[9, 12], [21, 9], [9, 3]].forEach(([x, y]) => { p.r(x - 2, y, 2, 2, '#ffd36a'); p.r(x + 1, y, 2, 2, '#ffd36a'); });
  },
  tannenbaum(p, f) {
    p.r(10, 66, 12, 10, '#b8322a'); p.r(10, 66, 12, 2, '#e85a4a'); p.r(15, 66, 2, 10, '#e8c050');
    p.r(15, 60, 2, 6, '#5e3820');
    for (let i = 0; i < 4; i++) {
      const top = 6 + i * 13, w = 6 + i * 4;
      for (let y = 0; y < 16; y++) p.r(16 - (w * y / 16) - 2, top + y, (w * y / 16) * 2 + 4, 1, y % 4 === 3 ? '#1f5a26' : (i % 2 ? '#2f6a32' : '#2a6230'));
    }
    const lights = [[12, 22], [20, 26], [9, 36], [22, 40], [14, 46], [7, 54], [24, 56], [17, 32]];
    lights.forEach(([x, y], i) => p.r(x, y, 2, 2, ['#ff5a4a', '#ffd36a', '#6ab0ff', '#ff9ad0'][(i + f) % 4]));
    [[18, 18], [10, 44], [21, 50]].forEach(([x, y]) => { p.r(x - 2, y, 5, 1, '#e8c050'); p.r(x, y - 2, 1, 5, '#e8c050'); });
    p.r(5, 30, 6, 3, '#d8b080'); p.r(4, 29, 2, 2, '#d8b080'); p.r(4, 32, 2, 2, '#d8b080'); p.r(10, 29, 2, 2, '#d8b080'); p.r(10, 32, 2, 2, '#d8b080');
    p.r(14, 0, 4, 4, '#ffd36a'); p.r(12, 1, 8, 2, '#ffd36a'); p.px(15, 0, '#fff8d0');
  },
  friedas_haus(p, f) {
    p.r(4, 34, 4, 26, '#4a2c18'); p.r(56, 34, 4, 26, '#4a2c18');
    p.r(0, 28, 64, 7, '#7a4a2a'); p.r(0, 28, 64, 2, '#a86d40');
    p.r(4, 20, 56, 9, '#4f6b2a'); p.r(4, 20, 56, 2, '#6f8f3a'); p.r(6, 25, 52, 2, '#d8c088');
    // Häuschen
    p.r(9, 13, 14, 9, '#a86d40'); p.r(12, 16, 5, 6, '#3a2214');
    for (let i = 0; i < 5; i++) p.r(8 + i, 12 - i, 16 - i * 2, 1, '#b8322a');
    // Laufrad
    const cx = 44, cy = 12;
    p.circ(cx, cy, 9, '#9aa0a8'); p.circ(cx, cy, 8, '#2a2a34');
    for (let a = 0; a < 6; a++) { const ang = a * 1.047 + f * 0.26; p.line(cx, cy, cx + Math.round(Math.cos(ang) * 8), cy + Math.round(Math.sin(ang) * 8), '#7a8088'); }
    p.r(cx - 1, cy + 8, 2, 4, '#7a8088');
    // Frieda im Rad: weiß, schwarz, braun
    const b = f % 2;
    p.ell(cx, cy + 4, 5, 3, '#f4f0e8'); p.r(cx - 4, cy + 2 - b, 3, 3, '#2a2220'); p.r(cx + 1, cy + 2, 3, 2, '#b8763a');
    p.r(cx + 4, cy + 3, 2, 2, '#f4f0e8'); p.px(cx + 5, cy + 3, '#1a1010'); p.px(cx + 3, cy + 1, '#e8a0a0');
    p.px(cx - 3 + b * 2, cy + 7, '#e8a0a0'); p.px(cx + 1 - b * 2, cy + 7, '#e8a0a0');
    // Gitter
    for (let x = 5; x < 60; x += 3) p.r(x, 0, 1, 20, 'rgba(170,176,186,0.55)');
    p.r(4, 0, 56, 1, '#9aa0a8'); p.r(4, 0, 1, 21, '#9aa0a8'); p.r(59, 0, 1, 21, '#9aa0a8');
    p.r(56, 4, 3, 10, '#9cc8f4'); p.r(57, 14, 1, 3, '#9aa0a8');
  },
  portraet_ottokar(p, f) {
    p.r(4, 2, 56, 58, '#c8a040'); p.r(4, 2, 56, 2, '#f0d070'); p.r(4, 58, 56, 2, '#8a6a20');
    p.r(9, 7, 46, 48, '#2a3a2a');
    p.r(16, 40, 32, 15, '#8a8e98'); p.r(16, 40, 32, 2, '#b0b4be'); p.r(31, 42, 2, 13, '#6a6e78');
    p.ell(32, 28, 10, 11, '#e8c0a0'); p.r(22, 18, 20, 5, '#9a9ea8'); p.r(22, 17, 20, 2, '#c0c4cc'); p.r(31, 12, 2, 6, '#b8322a');
    p.r(26, 28, 4, 1, '#3a2a1e'); p.r(34, 28, 4, 1, '#3a2a1e');
    p.r(23, 32, 18, 3, '#8a5a30'); p.r(21, 33, 4, 2, '#8a5a30'); p.r(39, 33, 4, 2, '#8a5a30');
    p.r(31, 30, 2, 2, '#d8a080');
    if (f) { p.r(46, 12, 5, 1, '#f4ead8'); p.px(49, 13, '#f4ead8'); p.px(48, 14, '#f4ead8'); p.r(46, 15, 5, 1, '#f4ead8'); p.r(50, 8, 3, 1, '#f4ead8'); p.px(51, 9, '#f4ead8'); p.r(50, 10, 3, 1, '#f4ead8'); }
  },
  wandkerze(p, f) {
    p.r(13, 22, 6, 3, '#3a3a40'); p.r(15, 25, 2, 5, '#3a3a40'); p.r(11, 19, 10, 3, '#5a5a62');
    p.r(14, 9, 4, 10, '#f4ead8'); p.r(14, 9, 1, 10, '#fffaf0'); p.r(17, 12, 1, 3, '#e8dcc8');
    flame(p, 16, 9, f, true);
  },
  treppe_hoch(p) {
    p.r(4, 4, 56, 60, '#4e4652');
    p.ell(32, 18, 24, 14, '#4e4652');
    p.ell(32, 20, 20, 12, '#0e0c14'); p.r(12, 20, 40, 44, '#0e0c14');
    for (let i = 0; i < 7; i++) {
      const y = 60 - i * 6, w = 40 - i * 3, x = 32 - w / 2;
      p.r(x, y, w, 3, shade('#6e6472', -i * 0.1)); p.r(x, y + 3, w, 3, shade('#3e3644', -i * 0.1));
    }
    p.r(20, 26, 24, 3, '#c8d8f0'); p.r(22, 32, 20, 2, '#a8b8d8'); p.r(24, 24, 16, 2, '#eef4ff');
    for (let a = 0; a < 9; a++) { const ang = Math.PI + a * Math.PI / 8; p.r(32 + Math.cos(ang) * 22 - 2, 20 + Math.sin(ang) * 14 - 2, 5, 4, '#857a88'); }
  },
  ruestung(p) {
    p.ell(16, 64, 9, 2, '#2a2430');
    p.r(9, 56, 14, 6, '#3a3a40');
    p.r(11, 40, 4, 17, '#8a8e98'); p.r(17, 40, 4, 17, '#8a8e98'); p.r(11, 40, 1, 17, '#b0b4be');
    p.r(9, 18, 14, 22, '#9a9ea8'); p.r(9, 18, 14, 2, '#c0c4cc'); p.r(15, 20, 2, 18, '#7a7e88');
    p.ell(7, 20, 4, 3, '#8a8e98'); p.ell(25, 20, 4, 3, '#8a8e98');
    p.r(5, 22, 4, 16, '#7a7e88'); p.r(23, 22, 4, 16, '#7a7e88');
    p.r(10, 4, 12, 14, '#9a9ea8'); p.r(10, 4, 12, 2, '#c0c4cc'); p.r(11, 10, 10, 2, '#1a1a22'); p.r(15, 6, 2, 10, '#7a7e88');
    p.r(19, 1, 6, 4, '#2f6a32'); p.r(20, 2, 2, 2, '#c8282a'); p.r(23, 1, 2, 2, '#c8282a');
  },
  bank(p) {
    p.r(2, 0, 60, 10, '#7a4a2a'); p.r(2, 0, 60, 2, '#a86d40'); p.r(2, 9, 60, 1, '#4a2c18');
    p.r(28, 3, 8, 4, '#5e3820'); p.px(29, 2, '#5e3820'); p.px(34, 2, '#5e3820');
    p.r(0, 14, 64, 8, '#8a5a34'); p.r(0, 14, 64, 2, '#b07a48'); p.r(0, 21, 64, 1, '#4a2c18');
    p.r(4, 22, 4, 16, '#4a2c18'); p.r(56, 22, 4, 16, '#4a2c18'); p.r(4, 10, 4, 4, '#4a2c18'); p.r(56, 10, 4, 4, '#4a2c18');
  },
  // Winterrose: vereist (Standard) oder aufgetaut (v: "warm"), Q08
  winterrose(p, f, R, W, H, v) {
    p.r(9, 34, 14, 10, '#8a5632'); p.r(8, 32, 16, 3, '#a86d40'); p.r(9, 43, 14, 2, '#5e3820');
    const warm = v === 'warm', stem = warm ? '#2f6a32' : '#4a6a6a', bloom = warm ? '#c8282a' : '#bcd8ee';
    p.r(15, 20, 2, 13, stem);
    p.ell(16, 18, 7, 6, bloom); p.ell(16, 16, 5, 4, warm ? '#e04a3a' : '#eaf6ff');
    if (warm) { p.ell(11, 24, 3, 2, '#3a7a3a'); p.ell(21, 24, 3, 2, '#3a7a3a'); }
    else { p.px(12, 14, '#ffffff'); p.px(20, 15, '#ffffff'); p.px(16, 10, '#eaf6ff'); }
  },
  // Vier Winterrosen-Blüten in der Wärmekammer, Q08: gefroren (Standard) oder aufgetaut (v: "warm")
  blumen4(p, f, R, W, H, v) {
    p.r(13, 36, 6, 8, '#3a7a3a');
    const warm = v === 'warm';
    const farben = warm ? ['#c8282a', '#2a5ea8', '#e0b02a', '#eaf6ff'] : ['#bcd8ee', '#bcd8ee', '#bcd8ee', '#bcd8ee'];
    const pos = [[8, 25], [14, 20], [20, 25], [16, 30]];
    pos.forEach((xy, i) => { p.ell(xy[0], xy[1], 4, 3, farben[i]); p.px(xy[0], xy[1] - 1, warm ? '#fff2b0' : '#ffffff'); });
  },
  // Singende Blüte, Q08-Rätsel (wie die singenden Kerzen, nur Blumen statt Flammen)
  bluete(p, f) {
    p.r(14, 26, 4, 8, '#3a7a3a');
    const sway = f % 2 ? 1 : -1;
    p.ell(16 + sway, 20, 6, 5, '#d86a9a'); p.ell(16 + sway, 19, 4, 3, '#f0a0c0'); p.px(16 + sway, 19, '#fff2b0');
  },
  // Wärmestein, mit Advoco herangeholt, Q08
  waermestein(p, f) {
    p.ell(16, 26, 9, 6, '#8d7c6a'); p.ell(16, 24, 8, 5, '#b0a08a');
    const g = f % 2 ? '#ffb24a' : '#ff8a2a';
    p.ell(16, 24, 3, 2, g); p.px(16, 23, '#ffd36a');
  },
  // Tafel im vergessenen Klassenzimmer: Phönixkunde-Notizen (Standard) oder Kreide-Krone nach der Lösung (v: "krone"), Q09
  tafel(p, f, R, W, H, v) {
    p.r(4, 2, 120, 56, '#6a4a2a'); p.r(4, 2, 120, 4, '#8a6a3a');
    p.r(10, 6, 108, 46, '#2a3a2a');
    if (v === 'krone') {
      const cx = 64, cy = 28;
      p.line(cx - 14, cy + 8, cx - 14, cy - 4, '#eee'); p.line(cx + 14, cy + 8, cx + 14, cy - 4, '#eee'); p.line(cx - 14, cy + 8, cx + 14, cy + 8, '#eee');
      p.line(cx - 14, cy - 4, cx - 7, cy + 4, '#eee'); p.line(cx - 7, cy + 4, cx, cy - 8, '#eee'); p.line(cx, cy - 8, cx + 7, cy + 4, '#eee'); p.line(cx + 7, cy + 4, cx + 14, cy - 4, '#eee');
    } else {
      for (let i = 0; i < 4; i++) p.r(16, 12 + i * 8, 70, 1, 'rgba(235,235,235,0.5)');
      p.ell(96, 30, 10, 7, 'rgba(235,235,235,0.35)');
    }
  },
  // Eiszapfen-Falle, hängt quer über dem Gang, mit Levitas wegzuholen, Q09
  eiszapfen_falle(p, f) {
    for (let i = 0; i < 3; i++) {
      const x = 6 + i * 8, len = 18 + (i % 2) * 6;
      p.r(x, 2, 4, len, 'rgba(190,224,248,0.8)'); p.r(x, 2, 4, 3, '#eaf6ff'); p.ell(x + 2, 2 + len, 2, 3, 'rgba(190,224,248,0.8)');
    }
  },
  // Geflutete Stelle im Ostflügel-Gang, versperrt den Weg, bis das Schollenweg-Minispiel geschafft ist, Q09
  flutwasser_huegel(p, f) {
    p.r(0, 10, 32, 18, '#1c3a5c'); p.r(0, 10, 32, 2, '#3a5a82');
    p.ell(16, 20, 13, 6, '#dfeefc'); p.ell(16, 20, 8, 3, '#c3ddf2');
    p.r(4, 14, 7, 2, 'rgba(180,210,255,0.4)'); p.r(20, 24, 7, 2, 'rgba(180,210,255,0.4)');
  },
  // Herabgestürzter Dachbalken, versperrt den Weg im Dachboden – wird mit Levitas in der richtigen
  // Reihenfolge weggehoben (Q16). v wählt die Lage (0–3), damit der Haufen nicht gleichförmig wirkt.
  balken_dach(p, f, R, W, H, v) {
    const holz = '#6e4226', holzH = '#8a5a34', holzD = '#4a2c18';
    p.ell(16, 46, 15, 3, 'rgba(0,0,0,0.3)');
    const lage = v || 0;
    if (lage === 0) { p.r(2, 32, 28, 8, holz); p.r(2, 32, 28, 2, holzH); p.r(2, 38, 28, 2, holzD); for (let x = 4; x < 28; x += 6) p.r(x, 33, 1, 6, holzD); }
    else if (lage === 1) { p.r(0, 24, 20, 7, holz); p.r(0, 24, 20, 2, holzH); p.r(10, 34, 20, 7, holz); p.r(10, 34, 20, 2, holzH); }
    else if (lage === 2) { for (let y = 20; y < 44; y++) { const x = 4 + Math.round((y - 20) * 0.42); p.r(x, y, 9, 1, holz); } p.r(4, 20, 9, 2, holzH); }
    else { p.r(2, 28, 27, 7, holz); p.r(2, 28, 27, 2, holzH); p.r(2, 34, 27, 2, holzD); p.r(22, 16, 7, 14, holzD); p.r(22, 16, 2, 14, holz); }
    for (let i = 0; i < 5; i++) p.px(3 + ((i * 11) % 27), 22 + ((i * 7) % 20), '#9a8a68');
  },
  // Jörn ruht im Krankenflügel, bleich und fröstelnd, das Päckchen fest in den Händen (Q16, bis die
  // goldene Feder ihn wärmt). f wechselt leicht (Atem/Frösteln), zwei Decken-Töne.
  joern_bett(p, f, R, W, H) {
    const holz = '#6a4a2a', holzD = '#4a3018', decke = '#6a7a9a', deckeH = '#8a9cc0', deckeD = '#4e5c78', kissen = '#eee7d6';
    p.r(2, 30, 60, 4, holzD); p.r(2, 16, 4, 18, holz); p.r(58, 16, 4, 18, holz); p.r(2, 14, 60, 4, holzD);
    p.r(6, 8, 52, 22, decke); p.r(6, 8, 52, 3, deckeH);
    for (let x = 8; x < 56; x += 10) p.r(x, 10, 1, 18, deckeD);
    p.r(8, 2, 18, 9, kissen); p.r(8, 2, 18, 2, '#fffaf0');
    const froest = f % 2;
    p.ell(16, 6 + froest, 7, 6, '#e4d2bc'); p.r(10, 3 + froest, 12, 5, '#e4d2bc');
    p.r(9, 2 + froest, 14, 3, '#9a4a2a'); p.px(13, 6 + froest, '#2a1a12'); p.px(18, 6 + froest, '#2a1a12');
    // Päckchen, fest umklammert
    p.r(22, 12, 9, 7, '#8a3a2a'); p.r(22, 12, 9, 2, '#b85a3a'); p.r(25, 12, 3, 7, '#e8c050');
    for (let i = 0; i < 3; i++) p.px(6 + ((i * 17) % 50), 9 + ((i * 11) % 4), 'rgba(207,232,255,0.55)');
  },
  // Q17: Bogensteins Bleistiftstrich auf dem Boden (Spur): silbergraue Graphitstriche mit hellem Glanz
  bleistift(p) {
    const g = (x, y, l) => { p.r(x - 1, y + 1, l + 2, 3, 'rgba(20,20,28,0.35)'); p.r(x, y, l, 2, '#4a4a58'); p.r(x + 1, y, l - 2, 1, '#c4c4d4'); };
    g(3, 13, 9); g(13, 16, 8); g(21, 13, 8);
    p.px(12, 15, '#4a4a58'); p.px(20, 15, '#4a4a58');
  },
  // Q17: zerrissenes Kartenstück am Ende eines Bleistiftstrichs (funkelt leicht)
  kartenstueck(p, f) {
    p.ell(16, 22, 10, 3, 'rgba(0,0,0,0.3)');
    p.r(8, 12, 16, 10, '#e6d4a8'); p.r(8, 12, 16, 1, '#f6e8c4');
    p.r(8, 12, 2, 2, '#c8b488'); p.r(22, 19, 2, 3, '#c8b488');
    p.r(10, 15, 8, 1, '#8a6a3a'); p.r(10, 18, 5, 1, '#8a6a3a'); p.r(17, 17, 4, 1, '#c8a040');
    p.px(20, 14, '#3a2a1a'); p.px(21, 14, '#3a2a1a');
    if (f % 2) { p.px(25, 10, '#ffffff'); p.px(24, 9, '#fff6c8'); p.px(26, 9, '#fff6c8'); } else p.px(7, 11, '#fff6c8');
  },
  // Q17: Bogensteins Eichenkiste mit Eisenbändern und eingeritztem Kompass
  baumeisterkiste(p) {
    const holz = '#6e4626', holzH = '#8e6038', holzD = '#46280f', eisen = '#5a5a66';
    p.ell(16, 44, 14, 3, 'rgba(0,0,0,0.32)');
    p.r(3, 24, 26, 20, holz); p.r(3, 24, 26, 2, holzH); p.r(3, 42, 26, 2, holzD);
    p.r(2, 16, 28, 9, holzD); p.r(3, 15, 26, 3, holzH); p.r(3, 18, 26, 6, holz);
    p.r(7, 15, 3, 29, eisen); p.r(22, 15, 3, 29, eisen); p.r(7, 15, 1, 29, '#8a8a96'); p.r(22, 15, 1, 29, '#8a8a96');
    p.r(14, 25, 4, 5, '#c8a040'); p.px(15, 27, '#2a1a0a'); p.px(16, 27, '#2a1a0a');
    p.px(16, 18, '#e8c050'); p.px(16, 22, '#e8c050'); p.px(14, 20, '#e8c050'); p.px(18, 20, '#e8c050'); p.px(16, 20, '#fff0a0');
  },
  // Q17: Bogensteins wieder heile Karte auf einem Tisch in der Porträtgalerie (drei goldene Linien, Pfotenspuren)
  bauplan(p) {
    const holz = '#5e3e22', holzH = '#7e5632', holzD = '#3a2412';
    p.ell(32, 44, 28, 3, 'rgba(0,0,0,0.3)');
    p.r(6, 28, 4, 16, holzD); p.r(54, 28, 4, 16, holzD); p.r(2, 22, 60, 7, holz); p.r(2, 22, 60, 2, holzH);
    p.r(6, 8, 52, 17, '#e6d4a8'); p.r(6, 8, 52, 1, '#f6e8c4'); p.r(6, 24, 52, 1, '#b89a68');
    // Grundriss in Tinte
    p.r(14, 12, 18, 9, '#8a6a3a'); p.r(15, 13, 16, 7, '#e6d4a8'); p.r(36, 11, 8, 6, '#8a6a3a'); p.r(37, 12, 6, 4, '#e6d4a8');
    p.r(46, 14, 6, 7, '#8a6a3a'); p.r(47, 15, 4, 5, '#e6d4a8'); p.r(10, 18, 4, 4, '#8a6a3a');
    // drei goldene Abkürzungen
    p.line(18, 19, 26, 14, '#d8a830'); p.line(30, 18, 40, 15, '#d8a830'); p.line(42, 13, 49, 17, '#d8a830');
    // Diegos Pfotenspuren
    [[22, 20], [35, 19], [45, 20]].forEach(([x, y]) => { p.px(x, y, '#6a4a2a'); p.px(x + 1, y - 1, '#6a4a2a'); p.px(x - 1, y - 1, '#6a4a2a'); p.px(x, y - 2, '#6a4a2a'); });
  },
  // Q17 Haken: die vierte, eisblaue Linie zeichnet sich von selbst – von Norden (oben links) mitten ins Schloss
  bauplan_blau(p, f) {
    const c = f % 2 ? '#7ab8ff' : '#a8d4ff', glow = 'rgba(90,150,255,0.45)';
    const seg = [[6, 8, 14, 12], [14, 12, 20, 10], [20, 10, 26, 15], [26, 15, 30, 18]];
    seg.forEach(([a, b, c2, d]) => { p.line(a, b + 1, c2, d + 1, glow); p.line(a, b - 1, c2, d - 1, glow); });
    seg.forEach(([a, b, c2, d]) => { p.line(a, b, c2, d, c); p.line(a + 1, b, c2 + 1, d, c); });
    p.circ(30, 18, 3, glow); p.circ(30, 18, 2, '#cfe8ff'); p.px(30, 18, '#ffffff');
    if (f % 2) { p.px(7, 6, '#ffffff'); p.px(19, 8, '#ffffff'); p.px(27, 13, '#ffffff'); } else { p.px(11, 12, '#ffffff'); p.px(24, 11, '#ffffff'); }
  },
  // Unsichtbare Sperre vor einem noch verschlossenen Geheimgang (die Wand sieht aus wie immer)
  sperre() {},
  // Q17: Bogensteins Zeichen – ein kleiner Kompass, in den Stein geritzt, glimmt golden
  baumeister_zeichen(p, f) {
    const c = f % 2 ? '#e8c050' : '#c89a30', cx = 16, cy = 17;
    p.circ(cx, cy, 6, 'rgba(255,210,110,0.18)');
    p.r(cx, cy - 5, 1, 11, c); p.r(cx - 5, cy, 11, 1, c);
    p.px(cx - 2, cy - 2, c); p.px(cx + 2, cy - 2, c); p.px(cx - 2, cy + 2, c); p.px(cx + 2, cy + 2, c);
    p.px(cx, cy - 6, '#fff0a0'); p.px(cx, cy, '#fff0a0');
  },
  // Q17: geöffneter Geheimgang in der Wand – dunkle Öffnung mit Steinrahmen
  geheimgang_offen(p) {
    p.r(5, 6, 22, 26, '#8a7a66'); p.ell(16, 8, 11, 6, '#8a7a66');
    p.r(8, 9, 16, 23, '#140e0a'); p.ell(16, 10, 8, 5, '#140e0a');
    p.r(8, 28, 16, 4, '#2a1e16'); p.r(10, 24, 12, 2, '#22180f');
    p.px(6, 12, '#a89a86'); p.px(25, 18, '#a89a86'); p.px(7, 26, '#a89a86');
  },
};
