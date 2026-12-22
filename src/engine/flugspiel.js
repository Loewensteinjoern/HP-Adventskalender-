// ===== Besenflug (Q19): Darstellung und Steuerung. Regeln und Wellen: src/core/flug.js =====
// ▲/▼ (oder A/B) wechseln die Ebene. Drei Abschnitte, je drei Herzen; sind sie weg, beginnt nur der Abschnitt neu.
const FLUG_Y0 = 92, FLUG_DY = 52, FLUG_X = 104;

// Eine Figur auf dem Besen, Seitenansicht nach rechts (52×42); ohne Angabe: Charly
function drawBesenflug(fr, look) {
  const L = look || LOOKS.charly, c = mkCanvas(52, 42), p = Pen(c.getContext('2d')), w = fr % 2;
  // Besenstiel und Reisig (hinten links)
  p.r(8, 29, 42, 3, '#7a4a26'); p.r(8, 29, 42, 1, '#a06a3a'); p.r(48, 28, 3, 4, '#5a3418');
  for (let i = 0; i < 7; i++) p.r(1 + (i % 2), 25 + i * 1.6, 12, 2, i % 2 ? '#c89a4a' : '#e0b860');
  p.r(11, 26, 3, 9, '#8a5a2a'); p.r(0, 27 + w, 3, 2, '#d8ae58'); p.r(0, 32 - w, 3, 2, '#b88a3a');
  // Umhang weht nach hinten
  for (let y = 14; y <= 30; y++) { const xb = Math.round(17 - (y - 14) * 0.6 - w * (y > 22 ? 2 : 0)), xf = 31; p.r(xb, y, xf - xb, 1, L.robe); p.r(xb, y, 2, 1, L.robeD); }
  p.r(9 - w * 2, 30, 8, 1, L.robeD);
  // Bein vorn, Stiefel auf dem Stiel
  p.r(27, 28, 8, 3, '#3a2a22'); p.r(33, 31, 3, 4, '#3a2a22'); p.r(33, 34, 6, 2, '#4a2e1e');
  // Oberkörper leicht nach vorn gebeugt, Schal flattert
  p.r(24, 15, 9, 13, L.robe); p.r(31, 15, 2, 13, L.robeL);
  p.r(22, 13, 11, 3, L.trim); p.r(12, 13 + w, 10, 2, L.trim); p.r(6, 14 + w * 2, 7, 2, shade(L.trim, -0.15));
  // Kopf mit wehenden Haaren und Brille
  if (L.long) { p.r(16, 5, 6, 3, L.hair); p.r(12, 6 + w, 6, 3, L.hair); p.r(8, 8 + w, 5, 2, L.hairD); }
  p.circ(31, 8, 6, L.skin); p.ell(29, 4, 7, 4, L.hair); p.r(22, 3, 7, 8, L.hair); p.r(25, 2, 5, 1, L.hairL);
  p.r(27, 8, 2, 3, L.skinD);
  const g = L.glasses; if (g) { p.r(33, 6, 4, 1, g); p.r(33, 9, 4, 1, g); p.r(33, 6, 1, 4, g); p.r(36, 6, 1, 4, g); p.r(29, 7, 4, 1, g); }
  p.r(34, 7, 2, 2, '#2a1a14'); if (g) p.px(35, 7, '#ffffff'); p.r(34, 12, 2, 1, '#b86a5a');
  // Arme greifen den Stiel
  p.r(31, 18, 3, 9, L.robeD); p.r(33, 26, 4, 3, L.skin); p.r(38, 26, 3, 3, L.skin);
  outline(c, '#24160f');
  return c;
}
SPR.besenflug = function (fr) { const k = 'besenflug' + fr; if (!this.cache[k]) this.cache[k] = drawBesenflug(fr); return this.cache[k]; };

Object.assign(G, {
  flugNeu() {
    const M = this.mini, P = M.raetsel, h = flugHilfe(M.fehl);
    M.S = flugNeuStand(flugPlan(P, M.abschnitt, M.versuch, h));
    M.phase = 'bereit'; M.t = 0; M.acc = 0; M.hilfe = h < 1; M.wackeln = 0;
  },
  updateFlug(dt) {
    const M = this.mini, P = M.raetsel;
    if (IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('flug_abbruch'); return; }
    M.t += dt; M.wackeln = Math.max(0, M.wackeln - dt);
    if (M.phase !== 'flug') {
      IN.clear();
      if (M.phase === 'bereit' && M.t > (M.versuch ? 1.3 : 2.6)) { M.phase = 'flug'; M.t = 0; }
      else if (M.phase === 'aus' && M.t > 2) { M.versuch++; M.fehl++; this.flugNeu(); }
      else if (M.phase === 'ok' && M.t > 2.2) {
        M.abschnitt++; M.fehl = 0; M.versuch = 0;
        if (M.abschnitt >= P.abschnitte.length) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); return; }
        this.flugNeu();
      }
      return;
    }
    const S = M.S;
    let ein = { hoch: IN.take('up') || IN.take('a'), runter: IN.take('down') || IN.take('b') };
    IN.clear();
    M.acc += Math.min(dt, 0.1);
    while (M.acc >= FLUG.DT) {
      M.acc -= FLUG.DT;
      if (this.miniBot) ein = flugBot(S, 0.12);
      const zuvor = S.ziel, r = flugSchritt(S, FLUG.DT, ein);
      if (S.ziel !== zuvor) AU.sfx('wusch');
      ein = {};
      if (r === 'treffer') { AU.sfx('autsch'); M.wackeln = 0.35; }
      if (r === 'aus') { AU.sfx('kalt'); M.phase = 'aus'; M.t = 0; M.wackeln = 0.5; return; }
      if (r === 'ziel') { AU.sfx('fund'); M.phase = 'ok'; M.t = 0; return; }
    }
  },
});

Object.assign(UI, {
  flug(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, S = M.S, W = VIEW_W, H = VIEW_H, A = P.abschnitte[M.abschnitt];
    const mod = (a, n) => ((a % n) + n) % n, sx = S.weg, ab = M.abschnitt;
    const dx = M.wackeln > 0 ? Math.round(Math.sin(time * 80) * 3) : 0;
    c.save(); c.translate(dx, 0);
    // Nachthimmel – je weiter oben, desto dunkler und sternenreicher
    const himmel = [['#0a1030', '#2c3f6e'], ['#080c26', '#24345e'], ['#050818', '#1a2448']][ab] || ['#0a1030', '#2c3f6e'];
    p.vgrad(-4, 0, W + 8, H, himmel[0], himmel[1], 8);
    for (let i = 0; i < 40 + ab * 20; i++) if (Math.floor(time * 1.5 + i * 0.9) % 11) p.px(mod((i * 137 + 31) - sx * 0.02, W), 40 + (i * 71) % 260, i % 3 ? '#cfd8f0' : '#ffffff');
    // Mond
    p.circ(W - 70, 74, 18, '#f4ecc8'); p.circ(W - 64, 70, 3, '#ded4ac'); p.circ(W - 76, 80, 2, '#ded4ac');
    // Hintergrund je Abschnitt
    if (ab === 0) {
      // Spiegelsee mit Mondspur, dahinter Ufer mit Tannen und das Schloss in der Ferne
      for (let i = -1; i < 3; i++) { const bx = i * 360 - mod(sx * 0.08, 360); p.ell(bx + 180, 318, 190, 34, '#1c2a4a'); }
      const kx = Math.round(60 - sx * 0.05);
      if (kx > -160) { p.r(kx, 250, 90, 60, '#141c36'); p.r(kx + 10, 214, 16, 40, '#141c36'); p.r(kx + 60, 222, 14, 32, '#141c36'); p.r(kx + 14, 230, 4, 6, '#ffcf6a'); p.r(kx + 40, 270, 4, 6, '#ffcf6a'); p.r(kx + 64, 236, 4, 6, '#ffcf6a'); }
      p.r(-4, 326, W + 8, H - 326, '#b8cce8'); p.r(-4, 326, W + 8, 2, '#e6f0ff');
      for (let i = 0; i < 12; i++) { const x = mod(i * 97 - sx * 0.9, W + 40) - 20; p.r(x, 336 + (i * 13) % 30, 18 + (i % 3) * 8, 1, '#dbe8fa'); }
      p.r(W - 82, 330, 24, 2, '#f8f2d8'); p.r(W - 78, 340, 16, 2, '#f8f2d8');
    } else if (ab === 1) {
      for (let i = -1; i < 4; i++) { const hx = i * 220 - mod(sx * 0.12, 220); p.ell(hx + 110, 360, 150, 50, '#1a2846'); }
      for (let i = -1; i < 12; i++) {
        const tx = i * 52 - mod(sx * 0.6, 52) + 20, h = 3 + (mod(i + Math.floor(sx * 0.6 / 52), 3));
        p.r(tx - 2, 372, 4, 12, '#2a1e14');
        for (let k = 0; k < h; k++) { const w = 34 - k * 8, y = 362 - k * 12; p.r(tx - w / 2, y, w, 12, k % 2 ? '#14281e' : '#1a3226'); p.r(tx - w / 2 + 2, y, w - 4, 2, '#dfe8f6'); }
      }
    } else {
      // Wolkenbänke ziehen schnell vorbei
      for (let i = -1; i < 6; i++) { const wx = i * 140 - mod(sx * 0.5, 140); p.ell(wx + 70, 352 + (i % 2) * 8, 80, 22, '#2a3866'); p.ell(wx + 60, 344, 46, 12, '#34457a'); }
      for (let i = -1; i < 4; i++) { const wx = i * 200 - mod(sx * 0.25, 200); p.ell(wx + 100, 60 + (i % 2) * 14, 70, 10, 'rgba(60,76,130,0.5)'); }
    }
    // Ebenen: kleine Sterne am linken Rand zeigen die fünf Höhen
    for (let e = 0; e < FLUG.EBENEN; e++) { const y = FLUG_Y0 + e * FLUG_DY; c.globalAlpha = 0.35; for (let x = 6; x < 40; x += 8) p.r(x, y, 2, 1, '#9ab8e8'); c.globalAlpha = 1; }
    // Frostschatten
    const foe = n => SPR.cache['flugfoe' + n] || (SPR.cache['flugfoe' + n] = FOES.frostschatten(n)), fr = Math.floor(time * 5) % 2;
    S.schatten.forEach(o => {
      const x = Math.round(FLUG_X + o.x), y = FLUG_Y0 + o.e * FLUG_DY;
      if (x < -40 || x > W + 40) return;
      for (let j = 3; j > 0; j--) { c.globalAlpha = 0.12 / j; p.ell(x + 8 + j * 9, y + 2, 12, 9, '#9ab8ff'); }
      c.globalAlpha = o.getroffen ? 0.08 : 0.22; p.ell(x, y - 2, 20, 22, '#bcd8ff');
      c.globalAlpha = o.getroffen ? 0.3 : 1;
      c.drawImage(foe(fr), x - 16, y - 22 + Math.round(Math.sin(time * 4 + o.x * 0.05) * 2));
      c.globalAlpha = 1;
    });
    // Charly
    const cy = FLUG_Y0 + S.y * FLUG_DY, bob = Math.round(Math.sin(time * 6) * 1.5);
    const blink = S.schutz > 0 && Math.floor(time * 14) % 2;
    if (M.phase === 'aus') {
      c.save(); c.translate(FLUG_X, cy); c.rotate(Math.min(0.6, M.t * 1.2)); c.drawImage(SPR.besenflug(0), -28, -24 + Math.min(40, M.t * 30)); c.restore();
    } else if (!blink) {
      const okX = M.phase === 'ok' ? Math.min(W, M.t * M.t * 160) : 0;
      c.drawImage(SPR.besenflug(Math.floor(time * 8) % 2), FLUG_X - 28 + okX, cy - 24 + bob);
    }
    // Schneefall
    for (let i = 0; i < 40; i++) {
      const fx = mod(i * 89 - time * (60 + (i % 5) * 20) - sx * 0.5, W + 20) - 10, fy = mod(i * 53 + time * (30 + (i % 7) * 6), H + 20) - 10;
      p.r(fx, fy, i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#f4f8ff');
    }
    c.restore();
    // Anzeige oben: Abschnitt, Herzen, wie weit bis zum Funken
    c.fillStyle = 'rgba(10,14,30,0.76)'; c.fillRect(0, 0, W, 38);
    R.text('Abschnitt ' + (ab + 1) + ' von ' + P.abschnitte.length + ' · ' + A.name, 12, 25, { size: 14, weight: 700, color: '#ffd36a', serif: true });
    for (let i = 0; i < FLUG.HERZEN; i++) {
      const hx = W - 236 + i * 18, voll = i < S.herzen, col = voll ? '#ff6a7a' : '#3a3050';
      p.r(hx, 14, 4, 4, col); p.r(hx + 6, 14, 4, 4, col); p.r(hx - 1, 16, 12, 4, col); p.r(hx + 1, 20, 8, 2, col); p.r(hx + 3, 22, 4, 2, col);
      if (voll) p.r(hx + 1, 15, 2, 1, '#ffd0d6');
    }
    const bx = W - 160, bw = 120, k = clamp(S.t / S.plan.dauer, 0, 1);
    p.r(bx, 17, bw, 6, '#2a3256'); p.r(bx, 17, Math.round(bw * k), 6, '#ffb04a');
    const g = c.createRadialGradient(bx + bw + 12, 20, 0, bx + bw + 12, 20, 12); g.addColorStop(0, 'rgba(255,240,180,1)'); g.addColorStop(1, 'rgba(255,140,40,0)');
    c.fillStyle = g; c.fillRect(bx + bw, 8, 24, 24); p.r(bx + bw + 10, 18, 4, 4, '#fff6c8');
    p.circ(Math.round(bx + bw * k), 20, 4, '#e09a2c');
    c.fillStyle = 'rgba(10,14,30,0.62)'; c.fillRect(0, H - 24, W, 24);
    R.text('▲ oder A: höher  ·  ▼ oder B: tiefer  ·  Menü: aufgeben', W / 2, H - 8, { size: 11, align: 'center', color: '#e8ecf8' });
    const gross = (t, y, col) => R.text(t, W / 2, y, { size: 24, weight: 700, align: 'center', color: col || '#ffffff', serif: true });
    const klein = (t, y, col) => R.text(t, W / 2, y, { size: 13, weight: 700, align: 'center', color: col || '#f4ead8' });
    if (M.phase === 'bereit') {
      if (M.versuch) gross('Versuch ' + (M.versuch + 1) + ' – los!', 120);
      else { gross(M.t < 1.8 ? A.name + ' …' : 'Los!', 112); if (ab === 0) klein('Weich den Frostschatten aus – in jeder Welle bleibt eine Lücke frei!', 140); }
      if (M.hilfe) klein('Die Schatten sind jetzt etwas langsamer.', 164, '#bfe0ff');
    } else if (M.phase === 'aus') {
      gross('Abgedrängt! Noch einmal.', 112, '#ffb49a');
      klein('Nur dieser Abschnitt beginnt von vorn.', 138);
      if (M.fehl >= 1) klein('Tipp: Schau schon auf die nächste Welle, während die vordere noch vorbeizieht.', 160, '#bfe0ff');
    } else if (M.phase === 'ok') {
      gross(ab + 1 >= P.abschnitte.length ? 'Der Funke ist ganz nah!' : 'Geschafft!', 108, '#b8f08a');
      if (ab + 1 < P.abschnitte.length) klein('Weiter – der Funke fliegt immer höher.', 134);
    }
  },
});
