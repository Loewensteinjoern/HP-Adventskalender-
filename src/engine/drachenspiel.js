// ===== Heimflug auf Skarn (Q20): Ich-Sicht, Darstellung und Steuerung. Regeln: src/core/drachenflug.js =====
// Charly sitzt auf Skarns Rücken. ◀▲▼▶ (gedrückt halten) lenkt. Die Mitte des Bildes ist die Stelle, an der Skarn
// durchfliegt: Lücken treffen, Glutringe holen (Turbo), Lichtkegeln der Wächter ausweichen.
const DV = { F: 150, Z0: 0.5 };

Object.assign(G, {
  // Vor dem Start fragt Skarn (lenkFrage im Rätsel): selbst lenken = Flugspiel, nicht lenken = Skarn fliegt allein heim (zählt als geschafft)
  dracheStart(cfg, onWin) {
    const P = DATA.puzzles[cfg.raetsel], F = P.lenkFrage;
    const los = () => {
      this.mini = { cfg, onWin, type: 'drachenflug', raetsel: P, abschnitt: 0, fehl: 0, versuch: 0 };
      this.dracheNeuAbschnitt(); this.mode = 'mini'; AU.sfx('wusch');
    };
    if (!F) return los();
    this.frageStellen(F.titel, F.opts, r => {
      if (r === 0) return los();
      if (r === 1) { AU.sfx('wusch'); return DLG.show(this.lines(F.allein), () => onWin()); }
      this.say('drache_abbruch');
    });
  },
  dracheNeuAbschnitt() {
    const M = this.mini, h = dracheHilfe(M.fehl);
    M.S = dracheNeu(M.raetsel, M.abschnitt, M.versuch, h);
    M.phase = 'bereit'; M.t = 0; M.acc = 0; M.hilfe = h < 1; M.wackeln = 0; M.blitz = 0; M.meldung = null; M.meldT = 0;
    M.bot = dracheBot(0.6, true);
  },
  dracheMeldung(text, col) { const M = this.mini; M.meldung = text; M.meldCol = col; M.meldT = 1.4; },
  updateDrache(dt) {
    const M = this.mini, P = M.raetsel;
    if (IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('drache_abbruch'); return; }
    M.t += dt; M.wackeln = Math.max(0, M.wackeln - dt); M.blitz = Math.max(0, M.blitz - dt); M.meldT = Math.max(0, M.meldT - dt);
    if (M.phase !== 'flug') {
      IN.clear();
      if (M.phase === 'bereit' && M.t > (M.versuch ? 1.4 : 2.8)) { M.phase = 'flug'; M.t = 0; }
      else if (M.phase === 'aus' && M.t > 2.4) { M.versuch++; M.fehl++; this.dracheNeuAbschnitt(); }
      else if (M.phase === 'ok' && M.t > 2.4) {
        M.abschnitt++; M.fehl = 0; M.versuch = 0;
        if (M.abschnitt >= P.abschnitte.length) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); return; }
        this.dracheNeuAbschnitt();
      }
      return;
    }
    const S = M.S;
    let ein = { links: IN.isDown('left'), rechts: IN.isDown('right'), hoch: IN.isDown('up'), runter: IN.isDown('down') };
    IN.clear();
    M.acc += Math.min(dt, 0.1);
    while (M.acc >= DRACHE.DT) {
      M.acc -= DRACHE.DT;
      if (this.miniBot) ein = M.bot(S);
      for (const r of dracheSchritt(S, DRACHE.DT, ein)) {
        if (r.art === 'ring') { AU.sfx('akkord'); M.blitz = 0.5; this.dracheMeldung('Turbo!', '#ffd36a'); }
        else if (r.art === 'treffer') { AU.sfx('autsch'); M.wackeln = 0.4; this.dracheMeldung('Autsch – gestreift!', '#ffb49a'); }
        else if (r.art === 'entdeckt') { AU.sfx('schuhu'); M.wackeln = 0.25; this.dracheMeldung('Entdeckt! Die Schatten kommen näher.', '#ff8a7a'); }
        else if (r.art === 'gefangen') { AU.sfx('kalt'); M.phase = 'aus'; M.t = 0; M.wackeln = 0.6; return; }
        else if (r.art === 'geschafft') { AU.sfx('fund'); M.phase = 'ok'; M.t = 0; return; }
      }
    }
  },
});

Object.assign(UI, {
  drachenflug(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, S = M.S, W = VIEW_W, H = VIEW_H, ab = M.abschnitt, A = P.abschnitte[ab];
    const mod = (a, n) => ((a % n) + n) % n;
    const turbo = S.turbo > 0, sk = z => DV.F / (z + DV.Z0);
    const shake = M.wackeln > 0 ? Math.sin(time * 70) * 4 : 0;
    // Kamera: leichte Schräglage beim Kurvenflug, Bild hebt und senkt sich mit
    c.save();
    c.translate(W / 2 + shake, H / 2);
    c.rotate(-S.vx * 0.1);
    const proj = (wx, wy, z) => { const s = sk(z); return [(wx - S.x) * s, -(wy - S.y) * s, s]; };
    // Himmel und ferne Landschaft je Abschnitt
    const himmel = [['#0c1434', '#34507e'], ['#0a1030', '#2c4470'], ['#080c26', '#3a3a6a']][ab] || ['#0c1434', '#34507e'];
    const hor = 6; // Horizont (Fluchtpunkt der Bodenstreifen)
    p.vgrad(-W, -H, W * 2, H + hor, himmel[0], himmel[1], 10);
    for (let i = 0; i < 50; i++) if (Math.floor(time * 1.3 + i) % 13) p.px(mod(i * 131 - S.x * 30, W * 1.4) - W * 0.7, -H / 2 + (i * 67) % (H / 2 + hor - 20), i % 3 ? '#cfd8f0' : '#ffffff');
    p.circ(Math.round(W * 0.3 - S.x * 20), Math.round(-120 + hor * 0.3), 16, '#f4ecc8'); p.circ(Math.round(W * 0.3 - S.x * 20) + 5, Math.round(-124 + hor * 0.3), 3, '#ded4ac');
    const fern = ['#1a2448', '#162a26', '#20233e'][ab] || '#1a2448';
    for (let i = -6; i < 7; i++) {
      const x = i * 70 - mod(S.x * 25 + S.d * 4, 70);
      if (ab === 0) { const h = 18 + (mod(i * 7, 5)) * 8; p.r(x, hor - h, 16, h, fern); p.r(x + 30, hor - h * 0.6, 22, h * 0.6, fern); p.r(x - 2, hor - h - 4, 20, 4, fern); }
      else if (ab === 1) { for (let k = 0; k < 3; k++) { const tx = x + k * 23, th = 22 + mod(i + k, 3) * 8; c.fillStyle = fern; c.beginPath(); c.moveTo(tx - 9, hor); c.lineTo(tx, hor - th); c.lineTo(tx + 9, hor); c.fill(); } }
      else { p.r(x, hor - 18, 24, 18, fern); c.fillStyle = fern; c.beginPath(); c.moveTo(x - 3, hor - 18); c.lineTo(x + 12, hor - 30); c.lineTo(x + 27, hor - 18); c.fill(); if (mod(i, 2)) p.r(x + 9, hor - 12, 5, 5, '#ffcf6a'); }
    }
    // Schneeboden mit vorbeiziehenden Streifen (Tempo)
    p.vgrad(-W, hor, W * 2, H, '#5a7098', '#c8d8ee', 8);
    for (let k = 0; k < 14; k++) {
      const z = k * 0.4 - mod(S.d, 0.4);
      if (z <= 0) continue;
      const y = Math.round(-(-1.6 - S.y) * sk(z));
      if (y < hor) continue;
      c.globalAlpha = Math.min(0.5, 0.15 + 0.08 * (14 - k) / 4); p.r(-W, y, W * 2, Math.max(1, Math.round(sk(z) / 60)), '#e8f0fc'); c.globalAlpha = 1;
    }
    // Dinge vor uns, von hinten nach vorn
    const vor = S.plan.filter(e => e.art !== 'licht' && e.t - S.d > -0.08 && e.t - S.d < DRACHE.SICHT + 0.5).sort((a, b) => b.t - a.t);
    for (const e of vor) {
      const z = Math.max(0.02, e.t - S.d), a = clamp((DRACHE.SICHT + 0.5 - z) / 1.2, 0, 1);
      c.globalAlpha = a;
      if (e.art === 'ring') {
        const [x, y, s] = proj(e.x, e.y, z), r = e.r * s, glut = 0.6 + 0.4 * Math.sin(time * 8 + e.t);
        if (e.fertig) continue;
        c.lineWidth = Math.max(2, r * 0.22);
        c.strokeStyle = 'rgba(255,170,60,' + (0.35 * glut) + ')'; c.beginPath(); c.arc(x, y, r + c.lineWidth * 0.6, 0, 6.283); c.stroke();
        c.strokeStyle = '#ffb040'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.stroke();
        c.lineWidth = Math.max(1, r * 0.07); c.strokeStyle = '#fff2b8'; c.beginPath(); c.arc(x, y, r - c.lineWidth, 3.6, 5.6); c.stroke();
        for (let k = 0; k < 4; k++) { const w = time * 3 + k * 1.57; p.r(x + Math.cos(w) * r - 1, y + Math.sin(w) * r - 1, 3, 3, '#fff6d0'); }
      } else this.dracheHindernis(c, p, e, z, proj, time);
      c.globalAlpha = 1;
    }
    // Wächterlicht: Turm am Horizont, Lichtkegel fällt auf die Ebene, auf der Skarn fliegt
    for (const e of S.plan) {
      if (e.art !== 'licht' || e.fertig) continue;
      const bis = e.t - S.d;
      if (bis > DRACHE.SICHT + 1) continue;
      const tx = Math.round((e.cx - S.x) * 60), ty = hor;
      p.r(tx - 6, ty - 42, 12, 42, '#141a30'); p.r(tx - 9, ty - 48, 18, 7, '#141a30'); p.r(tx - 3, ty - 46, 6, 4, '#fff6c8');
      if (bis > 0) {
        if (Math.floor(time * 4) % 2) R.text('!', tx, ty - 54, { size: 20, weight: 700, align: 'center', color: '#ffd36a' });
        continue;
      }
      const L = dracheLicht(e, S.d), [lx, ly, s] = proj(L.x, L.y, 0.05), r = e.r * s;
      c.fillStyle = 'rgba(255,246,200,0.22)';
      c.beginPath(); c.moveTo(tx - 3, ty - 44); c.lineTo(tx + 3, ty - 44); c.lineTo(lx + r, ly); c.lineTo(lx - r, ly); c.fill();
      const g = c.createRadialGradient(lx, ly, r * 0.2, lx, ly, r);
      g.addColorStop(0, 'rgba(255,250,220,0.7)'); g.addColorStop(0.8, 'rgba(255,240,180,0.4)'); g.addColorStop(1, 'rgba(255,240,180,0)');
      c.fillStyle = g; c.beginPath(); c.arc(lx, ly, r, 0, 6.283); c.fill();
    }
    // Ziel-Punkt: hier fliegt Skarn durch
    const imLicht = S.plan.some(e => e.art === 'licht' && !e.fertig && e.t <= S.d && Math.hypot(dracheLicht(e, S.d).x - S.x, dracheLicht(e, S.d).y - S.y) < e.r);
    c.strokeStyle = imLicht ? '#ff8a7a' : 'rgba(220,240,255,0.8)'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, 9, 0, 6.283); c.stroke(); p.r(-1, -1, 2, 2, c.strokeStyle);
    // Rand der Flugbahn: so weit kann Skarn ausweichen
    const ex = Math.max(Math.abs(S.x), Math.abs(S.y));
    if (ex > 0.85) { c.globalAlpha = (ex - 0.85) * 4; R.text('Weiter geht es nicht!', 0, -60, { size: 12, weight: 700, align: 'center', color: '#bfe0ff' }); c.globalAlpha = 1; }
    c.restore();
    // Turbo: Funken fliegen am Rand vorbei
    if (turbo || M.blitz > 0) {
      c.globalAlpha = Math.min(1, S.turbo + M.blitz);
      for (let i = 0; i < 24; i++) {
        const w = i * 2.4, k = mod(time * 2.2 + i * 0.137, 1), rr = 60 + k * k * 300;
        const x = W / 2 + Math.cos(w) * rr, y = H / 2 + Math.sin(w) * rr * 0.75;
        p.r(x, y, 2 + k * 4, 2, i % 2 ? '#ffd36a' : '#ffa040');
      }
      c.globalAlpha = 1;
    }
    if (M.blitz > 0) { c.fillStyle = 'rgba(255,200,90,' + (M.blitz * 0.5) + ')'; c.fillRect(0, 0, W, H); }
    // Skarns Kopf und Hals vor Charly (unten), schwingt mit der Lenkung
    this.dracheKopf(c, p, W / 2 + S.vx * 14 + shake, H, time, S);
    // Frost am Rand, wenn die Schatten aufholen
    if (S.vorsprung < 30) {
      const k = (30 - S.vorsprung) / 30 * (0.7 + 0.3 * Math.sin(time * 6));
      const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.7);
      g.addColorStop(0, 'rgba(160,200,255,0)'); g.addColorStop(1, 'rgba(160,200,255,' + (0.6 * k) + ')');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    // Anzeige oben: Abschnitt, Vorsprung vor den Schatten, Weg bis zum nächsten Ort
    c.fillStyle = 'rgba(10,14,30,0.78)'; c.fillRect(0, 0, W, 42);
    R.text('Abschnitt ' + (ab + 1) + ' von ' + P.abschnitte.length + ' · ' + A.name, 10, 17, { size: 13, weight: 700, color: '#ffd36a', serif: true });
    const wk = clamp(S.d / S.laenge, 0, 1);
    p.r(10, 26, 170, 5, '#2a3256'); p.r(10, 26, Math.round(170 * wk), 5, '#9ad0ff'); p.circ(Math.round(10 + 170 * wk), 28, 4, '#e8f6ff');
    R.text('Vorsprung', W - 236, 17, { size: 11, weight: 700, color: '#cfe0f4' });
    const vk = clamp(S.vorsprung / 100, 0, 1), vc = S.vorsprung < 30 ? '#ff8a7a' : '#8af0b0';
    p.r(W - 236, 24, 160, 8, '#2a3256'); p.r(W - 236, 24, Math.round(160 * vk), 8, vc);
    // kleine Frostschatten links am Balken, Skarn vorn
    for (let i = 0; i < 3; i++) p.ell(W - 244 + i * 4, 28 + (i % 2) * 2, 4, 5, 'rgba(190,220,255,0.8)');
    p.ell(Math.round(W - 236 + 160 * vk), 28, 6, 4, '#8ab8dc'); p.px(Math.round(W - 232 + 160 * vk), 27, '#1a2a44');
    R.text('◎ ' + S.ringe, W - 52, 31, { size: 14, weight: 700, color: '#ffb040' });
    c.fillStyle = 'rgba(10,14,30,0.62)'; c.fillRect(0, H - 22, W, 22);
    R.text('◀▲▼▶ gedrückt halten: lenken  ·  Glutringe = Turbo  ·  Menü: aufgeben', W / 2, H - 7, { size: 11, align: 'center', color: '#e8ecf8' });
    const gross = (t, y, col) => R.text(t, W / 2, y, { size: 24, weight: 700, align: 'center', color: col || '#ffffff', serif: true });
    const klein = (t, y, col) => R.text(t, W / 2, y, { size: 13, weight: 700, align: 'center', color: col || '#f4ead8' });
    if (M.phase === 'flug' && M.meldT > 0) { c.globalAlpha = Math.min(1, M.meldT * 2); gross(M.meldung, 96, M.meldCol); c.globalAlpha = 1; }
    if (M.phase === 'flug' && S.vorsprung < 30 && M.meldT <= 0) klein('Die Frostschatten holen auf – hol dir einen Glutring!', 96, '#bfe0ff');
    if (M.phase === 'flug') {
      const naechstesLicht = S.plan.find(e => e.art === 'licht' && !e.fertig);
      if (naechstesLicht && naechstesLicht.t - S.d < DRACHE.SICHT && naechstesLicht.t - S.d > 0 && M.meldT <= 0) klein('Ein Wächterturm! Bleib aus dem Lichtkegel.', 120, '#ffd36a');
    }
    if (M.phase === 'bereit') {
      if (M.versuch) gross('Versuch ' + (M.versuch + 1) + ' – los!', 110);
      else {
        gross(M.t < 1.9 ? A.name + ' …' : 'Los!', 104);
        if (ab === 0) { klein('Die Mitte des Bildes ist dein Weg: Flieg durch die Lücken.', 132); klein('Glutringe geben Turbo, das Licht der Wächter verrät dich.', 152); }
      }
      if (M.hilfe) klein('Die Frostschatten sind jetzt etwas langsamer.', 176, '#bfe0ff');
    } else if (M.phase === 'aus') {
      gross('Eingeholt! Skarn dreht um.', 104, '#ffb49a');
      klein('Nur dieser Abschnitt beginnt von vorn.', 130);
      if (M.fehl >= 1) klein('Tipp: Ringe liegen oft genau auf dem Weg zur nächsten Lücke.', 152, '#bfe0ff');
    } else if (M.phase === 'ok') {
      gross(ab + 1 >= P.abschnitte.length ? 'Da unten liegt das Schloss!' : 'Abgehängt!', 104, '#b8f08a');
      if (ab + 1 < P.abschnitte.length) klein('Weiter – ' + P.abschnitte[ab + 1].name + '.', 130);
    }
  },
  // Ein Hindernis auf der Ebene im Abstand z
  dracheHindernis(c, p, e, z, proj, time) {
    const near = clamp(1 - z / 4, 0, 1);
    const box = q => { const [x0, y0] = proj(q[0], q[3], z), [x1, y1] = proj(q[2], q[1], z); return [x0, y0, x1 - x0, y1 - y0]; };
    for (const q of e.teile) {
      const [x, y, w, h] = box(q);
      if (e.art === 'wand') {
        p.r(x, y, w, h, near > 0.5 ? '#7aa8d8' : '#5a84b4');
        c.fillStyle = 'rgba(220,240,255,0.35)'; c.fillRect(x, y, w, Math.max(1, h * 0.08));
        c.strokeStyle = '#2c4a74'; c.lineWidth = 1 + near * 2; c.strokeRect(x, y, w, h);
      } else if (e.art === 'spitzen') {
        const n = Math.max(2, Math.round((q[2] - q[0]) / 0.18)), sw = w / n, body = h * 0.45;
        p.r(x, y + h - body, w, body, '#4c76a8');
        c.fillStyle = '#9ccaf0';
        for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(x + i * sw, y + h - body + 1); c.lineTo(x + i * sw + sw / 2, y); c.lineTo(x + (i + 1) * sw, y + h - body + 1); c.fill(); }
        c.fillStyle = '#e8f6ff';
        for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(x + i * sw + sw * 0.35, y + h * 0.3); c.lineTo(x + i * sw + sw / 2, y); c.lineTo(x + i * sw + sw * 0.45, y + h * 0.3); c.fill(); }
      } else if (e.art === 'balken') {
        p.r(x, y, w, h, '#6a5a4a'); p.r(x, y, w, Math.max(1, h * 0.18), '#eef4fc');
        const n = 8; for (let i = 1; i < n; i++) p.r(x + (w * i) / n, y + h * 0.2, Math.max(1, near * 2), h * 0.8, '#4a3e32');
        c.strokeStyle = '#2a2018'; c.lineWidth = 1 + near * 2; c.strokeRect(x, y, w, h);
      } else {
        const r = Math.min(w, h) * 0.3;
        c.fillStyle = '#6c8cb0'; c.beginPath();
        c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.fill();
        c.fillStyle = '#d8ecfc'; c.beginPath(); c.ellipse(x + w * 0.5, y + h * 0.18, w * 0.32, h * 0.1, 0, 0, 6.283); c.fill();
        c.fillStyle = '#3e5c84'; c.fillRect(x + w * 0.2, y + h * 0.7, w * 0.6, h * 0.12);
      }
    }
  },
  // Skarns Hals und Kopf von hinten, Hörner, flatternde Flügelspitzen am Rand
  dracheKopf(c, p, cx, H, time, S) {
    const flap = Math.sin(time * (S.turbo > 0 ? 9 : 5)), S1 = '#8ab8dc', SH = '#cfe8fa', SD = '#4a7aa4', O = '#16263e';
    // Flügelspitzen links und rechts
    c.fillStyle = SD;
    [[-1, 0], [1, VIEW_W]].forEach(([s, x0]) => {
      c.beginPath(); c.moveTo(x0, H - 30); c.lineTo(x0 - s * 70, H - 70 - flap * 30); c.lineTo(x0 - s * 40, H - 20); c.lineTo(x0, H); c.fill();
      c.strokeStyle = O; c.lineWidth = 2; c.stroke();
    });
    // Hals
    c.fillStyle = S1; c.beginPath(); c.moveTo(cx - 46, H); c.lineTo(cx - 22, H - 58); c.lineTo(cx + 22, H - 58); c.lineTo(cx + 46, H); c.fill();
    c.strokeStyle = O; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 4; i++) p.r(cx - 4, H - 14 - i * 12, 8, 5, SH);
    // Hinterkopf mit Hörnern
    c.fillStyle = S1; c.beginPath(); c.ellipse(cx, H - 64, 30, 18, 0, 0, 6.283); c.fill(); c.stroke();
    c.fillStyle = SH; c.beginPath(); c.ellipse(cx, H - 70, 22, 8, 0, 0, 6.283); c.fill();
    [[-1], [1]].forEach(([s]) => {
      c.fillStyle = '#e8f6ff'; c.beginPath(); c.moveTo(cx + s * 12, H - 74); c.lineTo(cx + s * 30, H - 108); c.lineTo(cx + s * 22, H - 72); c.fill();
      c.strokeStyle = O; c.lineWidth = 1.5; c.stroke();
    });
    // Eiszacken auf dem Nacken
    c.fillStyle = SH; for (let i = 0; i < 3; i++) { const y = H - 48 + i * 16; c.beginPath(); c.moveTo(cx - 5, y); c.lineTo(cx, y - 9); c.lineTo(cx + 5, y); c.fill(); }
  },
});
