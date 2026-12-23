// ===== Vollbild-Schritte der Szenen (Q24): Gravur der Spieluhr und Abspann =====
// Beide Texte stehen in data/welt.json: "gravur" {text, leer} und "abspann" (Liste von Zeilen).
//   "# …" Überschrift · "@figur Name" mit Figur · "=glut|geheim|schmuck|stufe" Charlys eigene Zahlen · "~" Wasserzeichen · "" Abstand
const ABSPANN_TEMPO = 27;
function gravurText() { const g = DATA.welt.gravur || {}; return (g.text || '').trim() || g.leer || ''; }
function abspannZeilen() {
  const s = G.save, wert = { glut: 'Glutsplitter gefunden: ' + s.glut.length, geheim: 'Geheimnisse entdeckt: ' + s.secrets.length + ' von ' + allSecretIds().length, schmuck: 'Schmuckstücke am Baum: ' + G.schmuckZahl(), stufe: 'Charlys Stufe: ' + s.stufe };
  let y = 0;
  return DATA.welt.abspann.map(z => {
    const e = z === '' ? { art: 'luft', h: 26 } : z[0] === '#' ? { art: 'titel', text: z.slice(1).trim(), h: 34 } : z[0] === '@' ? { art: 'figur', char: z.slice(1).split(' ')[0], text: z.slice(z.indexOf(' ') + 1), h: 50 }
      : z[0] === '=' ? { art: 'text', text: wert[z.slice(1)], h: 24 } : z === '~' ? { art: 'text', text: WATERMARK, klein: true, h: 24 } : { art: 'text', text: z, h: 24 };
    e.y = y; y += e.h; return e;
  });
}
Object.assign(SZ, {
  // Liefert true, wenn das Vollbild fertig ist
  vollbildSchritt(dt) {
    const V = this.vollbild; if (!V) return true; V.t += dt;
    if (V.art === 'gravur') { const a = IN.take('a') || IN.take('b'); if (!V.klang && V.t > 0.8) { V.klang = true; AU.melodie(DATA.lied.melodie[3], DATA.lied.takt); } return a && V.t > 2; }
    if (!V.zeilen) { V.zeilen = abspannZeilen(); const l = V.zeilen[V.zeilen.length - 1]; V.ende = VIEW_H + l.y + l.h; }
    V.rasch = IN.isDown('a') || G.miniBot; V.y += dt * ABSPANN_TEMPO * (G.miniBot ? 60 : V.rasch ? 6 : 1);
    if (V.y < V.ende) return false;
    V.schluss = (V.schluss || 0) + dt; return V.schluss > 2 && (IN.take('a') || !!G.miniBot);
  },
  vollbildZeichnen(c, time) {
    const V = this.vollbild; if (!V) return;
    c.save(); c.globalAlpha = clamp(V.t / 0.8, 0, 1); if (V.art === 'gravur') this.gravurBild(c, time); else this.abspannBild(c, time); c.restore();
  },
  // Jörns Spieluhr von oben: aufgeklappter Deckel mit Messingplatte, darunter die Walze
  gravurBild(c, time) {
    const p = Pen(c), W = VIEW_W, H = VIEW_H, t = gravurText(); p.vgrad(0, 0, W, H, '#1c1226', '#4a2a20', 9);
    const g = c.createRadialGradient(W / 2, 170, 20, W / 2, 170, 300); g.addColorStop(0, 'rgba(255,200,120,0.42)'); g.addColorStop(1, 'rgba(255,160,70,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    p.r(66, 34, 380, 208, '#5a3a1c'); p.r(70, 38, 372, 200, '#d8b078'); for (let i = 0; i < 24; i++) p.r(70, 42 + i * 8 + (i % 3), 372, 1, i % 2 ? '#c89a60' : '#e4c08a');
    [[92, 60], [420, 60], [92, 216], [420, 216]].forEach(([x, y]) => { p.circ(x, y, 4, '#8a6a2a'); p.circ(x - 1, y - 1, 2, '#ffe69a'); });
    p.r(104, 62, 304, 152, '#8a6420'); p.r(106, 64, 300, 148, '#e8c050'); p.vgrad(108, 66, 296, 144, '#ffe69a', '#c8963a', 8);
    // Schrift: so groß wie möglich, höchstens fünf Zeilen, in das Messing graviert (helle Kante unten)
    let size = 24, z; for (; size > 12; size--) { z = this.gravurZeilen(c, t, size, 268); if (z.length * size * 1.35 <= 124 && z.length <= 6) break; }
    const lh = Math.round(size * 1.35), y0 = 138 - (z.length - 1) * lh / 2 + size * 0.35;
    z.forEach((s, i) => { R.text(s, W / 2 + 1, y0 + i * lh + 1, { size, align: 'center', serif: true, weight: 700, color: '#fff6d0', shadow: false }); R.text(s, W / 2, y0 + i * lh, { size, align: 'center', serif: true, weight: 700, color: '#5a3608', shadow: false }); });
    const k = (time * 90) % 420; if (k < 300) { c.save(); c.globalAlpha *= 0.35; for (let i = 0; i < 144; i += 2) { const x = 106 + k - i * 0.4; if (x > 108 && x < 392) p.r(x, 66 + i, 12, 2, '#ffffff'); } c.restore(); }
    // Unterteil mit Walze, Kamm und Kurbel
    p.r(58, 242, 396, 6, '#3a2412'); p.r(62, 248, 388, 92, '#7a4e28'); p.r(62, 248, 388, 3, '#b07c46'); p.r(78, 258, 356, 72, '#2a1a12');
    p.r(106, 278, 230, 30, '#c8963a'); p.r(106, 278, 230, 6, '#ffe69a'); p.r(106, 302, 230, 6, '#8a6420'); for (let i = 0; i < 60; i++) { const y = 280 + ((i * 11 + Math.floor(time * 16)) % 26); p.r(110 + (i * 37) % 222, y, 2, 2, '#5a3608'); }
    for (let i = 0; i < 26; i++) p.r(108 + i * 9, 312, 6, 12 - Math.floor(i / 4), '#a8b0c0');
    const a = time * 3, kx = 386, ky = 292; p.circ(kx, ky, 8, '#8a6420'); p.circ(kx, ky, 5, '#e8c050'); p.line(kx, ky, kx + Math.cos(a) * 20, ky + Math.sin(a) * 20, '#e8c050'); p.circ(kx + Math.cos(a) * 20, ky + Math.sin(a) * 20, 4, '#b8322a');
    if (G.testDay !== null && !((DATA.welt.gravur || {}).text || '').trim()) R.text('(Testmodus: Hier kommt Jörns Satz hin.)', W / 2, 20, { size: 11, align: 'center', color: '#ffc09a' });
    if (this.vollbild.t > 2 && Math.floor(time * 2) % 3) R.text('A: weiter', W / 2, 366, { size: 13, weight: 700, align: 'center', color: '#ffe6b0' });
  },
  gravurZeilen(c, text, size, breite) {
    c.font = '700 ' + size + 'px ' + R.SERIF; const out = [];
    text.split('\n').forEach(abs => { let cur = ''; abs.split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (cur && c.measureText(t).width > breite) { out.push(cur); cur = w; } else cur = t; }); out.push(cur); });
    return out;
  },
  abspannBild(c, time) {
    const V = this.vollbild, p = Pen(c), W = VIEW_W, H = VIEW_H, y0 = V.y || 0;
    p.vgrad(0, 0, W, H, '#0a0c24', '#3a2a58', 9);
    UI.stars.forEach(([x, y, k]) => { p.r(x | 0, y | 0, 1, 1, Math.sin(time * (0.5 + k) + k * 9) > -0.4 ? '#eef4ff' : '#7a86a8'); });
    UI.castle(time); p.r(0, 296, W, 88, '#d8e4f4'); p.r(0, 296, W, 3, '#eef4ff'); for (let x = 0; x < W; x += 23) p.ell(x, 298, 14, 4, '#eef4ff');
    // Der Phönix zieht seine Bahn über dem Schloss
    const a = time * 0.42, px = W / 2 + Math.cos(a) * 190, py = 62 + Math.sin(a * 2) * 26;
    for (let i = 1; i < 26; i++) { const b = a - i * 0.022, k = 1 - i / 26; p.r(W / 2 + Math.cos(b) * 190 + 23, 62 + Math.sin(b * 2) * 26 + 16 + (i % 3), 3, 3, 'rgba(255,' + (150 + Math.round(k * 80)) + ',80,' + (k * 0.6).toFixed(2) + ')'); }
    phoenixForm(p, Math.round(px), Math.round(py), 2, Math.sin(time * 7) > 0 ? 1 : 0);
    // Wer mitgespielt hat, spaziert unten durch den Schnee
    const zug = ['raureif_frei', 'charly', 'joern', 'diego', 'mailo', 'pit', 'lotte'], breit = W + zug.length * 44 + 110, platz = n => ((time * 22 - n * 44) % breit + breit) % breit - 100;
    zug.forEach((ch, i) => { const x = platz(i), fr = [0, 1, 0, 2][Math.floor(time * 6 + i) % 4]; p.ell(x + 16, 347, 11, 3, 'rgba(40,60,100,0.25)'); c.drawImage(SPR.get(ch, 'right', fr), Math.round(x), 348 - 40 + (ch === 'diego' || ch === 'mailo' ? 8 : 0)); });
    // Ganz am Ende stapft Skarn hinterher (schaut im Bild nach links, darum gespiegelt)
    if (!this.skarnZug) this.skarnZug = [0, 1].map(fr => { const b = mkCanvas(96, 104); PAINT_OBJ.skarn(Pen(b.getContext('2d')), fr, srand(5), 96, 104, 'frei'); outline(b, '#16263e'); return b; });
    { const x = Math.round(platz(zug.length + 1.4)), fr = Math.floor(time * 2) % 2; c.save(); c.translate(x + 96, 250 - fr * 2); c.scale(-1, 1); c.drawImage(this.skarnZug[fr], 0, 0); c.restore(); }
    for (let i = 0; i < 70; i++) { const x = (((i * 89 + Math.sin(time * 0.5 + i) * 18) % W) + W) % W, y = (i * 53 + time * (18 + (i % 5) * 7)) % H; p.r(x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2, i % 3 ? '#ffd36a' : '#fff2b0'); }
    // Text läuft durch die Bildmitte, oben und unten weich ausgeblendet
    const alpha0 = c.globalAlpha;
    if (V.zeilen && !V.schluss) { c.fillStyle = 'rgba(10,10,32,0.72)'; c.fillRect(76, 0, W - 152, 296);
      V.zeilen.forEach(z => {
        const y = 296 + z.y - y0; if (y < -60 || y > 340 || z.art === 'luft') return;
        c.globalAlpha = alpha0 * clamp(Math.min((y - 8) / 40, (286 - y) / 30), 0, 1); if (c.globalAlpha <= 0) return;
        if (z.art === 'titel') R.text(z.text, W / 2, y, { size: 19, weight: 700, serif: true, align: 'center', color: '#ffd36a' });
        else if (z.art === 'figur') { c.drawImage(SPR.get(z.char, 'down', 0), W / 2 - 110, Math.round(y - 26)); R.text(z.text, W / 2 - 66, y, { size: 15, weight: 600, serif: true, color: '#fff2d8' }); }
        else R.text(z.text, W / 2, y, { size: z.klein ? 9 : 14, weight: 600, serif: !z.klein, align: 'center', color: '#fff2d8' });
      });
      c.globalAlpha = alpha0; R.text('A gedrückt halten: schneller', W - 10, H - 8, { size: 10, align: 'right', color: '#5a5070', shadow: false });
    }
    if (V.schluss) {
      c.globalAlpha = alpha0 * clamp(V.schluss / 1.2, 0, 1); c.fillStyle = 'rgba(10,10,32,0.8)'; c.fillRect(0, 138, W, 104);
      R.text('Frohe Weihnachten, Charly!', W / 2, 178, { size: 32, weight: 700, serif: true, align: 'center', color: '#ffd36a', shadowCol: '#7a3a10' });
      R.text('Die Reise zum Winterphönix', W / 2, 206, { size: 16, serif: true, align: 'center', color: '#fff2d8' }); R.text(WATERMARK, W / 2, 230, { size: 9, align: 'center', color: '#e8dcc4' });
      if (V.schluss > 2 && Math.floor(time * 2) % 3) R.text('A: weiter', W / 2, 372, { size: 13, weight: 700, align: 'center', color: '#3a2a50', shadow: false });
    }
  },
});
