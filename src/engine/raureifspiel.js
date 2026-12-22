// ===== Q23: die drei Spiele im Vorhof des Heiligtums – Darstellung und Steuerung =====
// herz: vier Flammen ins Gleichgewicht bringen (Regeln src/core/herz.js)
// sturm: Raureifs Böen mit Custodia abwehren (src/core/sturm.js)
// liedtau: das gefrorene Phönixlied mit Jörns Spieluhr auftauen (src/core/liedtau.js)
const HERZ_HAUS = ['bernfuchs', 'eisvogel', 'tannenhirsch', 'sternbaer'], HERZ_NAME = ['Bernfuchs', 'Eisvogel', 'Tannenhirsch', 'Sternbär'];

Object.assign(G, {
  miniAbbruch() { const P = this.mini.raetsel; this.mini = null; this.mode = 'play'; IN.clear(); this.say(P.abbruch || 'quiz_abbruch'); },
  miniSieg() { const cb = this.mini.onWin; this.mini = null; this.mode = 'play'; IN.clear(); cb(); },

  // --- Herz des Winters ---
  herzStart(cfg, onWin) {
    this.mini = { cfg, onWin, type: 'herz', raetsel: DATA.puzzles[cfg.raetsel], round: 0, z: [0, 0, 0, 0], sel: 0, phase: 'wahl', t: 0, fehl: 0, letzte: null };
    this.mode = 'mini'; AU.sfx('zauber');
  },
  updateHerz(dt) {
    const M = this.mini, P = M.raetsel, A = P.aufgaben[M.round]; M.t += dt;
    if (IN.take('menu')) return this.miniAbbruch();
    if (M.phase === 'ok') {
      if (M.t < 1.9) return IN.clear();
      if (M.round + 1 >= P.aufgaben.length) return this.miniSieg();
      M.round++; M.z = [0, 0, 0, 0]; M.fehl = 0; M.letzte = null; M.phase = 'wahl'; M.t = 0; return;
    }
    let pruef = false;
    if (this.miniBot) { IN.clear(); if (M.t > 0.25) { M.t = 0; M.z = herzLoesung(A.ziel); pruef = true; } }
    else {
      if (IN.take('left')) { M.sel = (M.sel + 3) % 4; AU.sfx('blip'); }
      if (IN.take('right')) { M.sel = (M.sel + 1) % 4; AU.sfx('blip'); }
      if (IN.take('up') && M.z[M.sel] < 1) { M.z[M.sel]++; AU.sfx('hupf'); }
      if (IN.take('down') && M.z[M.sel] > -1) { M.z[M.sel]--; AU.sfx('hupf'); }
      if (IN.take('a')) pruef = true;
    }
    if (!pruef) return;
    if (herzSumme(M.z) === A.ziel) { M.phase = 'ok'; M.t = 0; AU.sfx('fund'); }
    else { M.fehl++; M.letzte = herzSumme(M.z); M.bruchT = this.time; AU.sfx('jaul'); }
  },

  // --- Eiswind ---
  sturmStart(cfg, onWin) {
    this.mini = { cfg, onWin, type: 'sturm', raetsel: DATA.puzzles[cfg.raetsel], abschnitt: 0, versuch: 0, fehl: 0, treffT: -9, blockT: -9 };
    this.sturmAbschnitt(); this.mode = 'mini'; AU.sfx('eiswind');
  },
  sturmAbschnitt() {
    const M = this.mini; M.S = sturmNeu(M.raetsel.abschnitte[M.abschnitt], 1 + Math.floor(Math.random() * 1e6), sturmHilfe(M.versuch)); M.phase = 'bereit'; M.t = 0;
  },
  updateSturm(dt) {
    const M = this.mini, P = M.raetsel, S = M.S; M.t += dt;
    if (IN.take('menu')) return this.miniAbbruch();
    if (M.phase === 'bereit') { if (M.t > 1.4 && (IN.take('a') || this.miniBot || M.t > 30)) { M.phase = 'spiel'; M.t = 0; } IN.clear(); return; }
    if (M.phase === 'sieg' || M.phase === 'aus') {
      IN.clear(); if (M.t < 1.7) return;
      if (M.phase === 'aus') { M.versuch++; M.fehl++; return this.sturmAbschnitt(); }
      if (M.abschnitt + 1 >= P.abschnitte.length) return this.miniSieg();
      M.abschnitt++; M.versuch = 0; return this.sturmAbschnitt();
    }
    const alt = sturmBoe(S);
    const r = sturmSchritt(S, dt, this.miniBot ? sturmBot(0.1)(S) : { dir: IN.dir(), halt: IN.isDown('a') });
    IN.clear();
    if (sturmBoe(S) && sturmBoe(S) !== alt) AU.sfx('wusch');
    if (r === 'treffer') { M.treffT = this.time; AU.sfx('autsch'); }
    if (r === 'block') { M.blockT = this.time; AU.sfx('spur'); }
    if (r === 'aus') { M.treffT = this.time; M.phase = 'aus'; M.t = 0; AU.sfx('kalt'); }
    if (r === 'sieg') { M.phase = 'sieg'; M.t = 0; AU.sfx('fund'); }
  },

  // --- Eingefrorenes Lied ---
  liedtauStart(cfg, onWin) {
    this.mini = { cfg, onWin, type: 'liedtau', raetsel: DATA.puzzles[cfg.raetsel], S: liedtauNeu(), sel: 0, phase: 'wahl', t: 0, tauT: -9 };
    this.mode = 'mini'; AU.melodie(DATA.lied.melodie[0], DATA.lied.takt);
  },
  updateLiedtau(dt) {
    const M = this.mini, P = M.raetsel, S = M.S; M.t += dt;
    if (IN.take('menu')) return this.miniAbbruch();
    if (M.phase === 'fertig') { IN.clear(); if (M.t > 3) this.miniSieg(); return; }
    if (M.phase === 'tau') { IN.clear(); if (M.t > 1.7) { M.phase = 'wahl'; M.t = 0; M.sel = 0; liedtauWahl(P, S, P.luecken[S.i].wort); } return; }
    const L = P.luecken[S.i], n = L.opts.length; let wahl = null;
    if (this.miniBot) { IN.clear(); if (M.t > 0.2) wahl = L.wort; }
    else {
      if (IN.take('up') || IN.take('left')) { M.sel = (M.sel + n - 1) % n; AU.sfx('blip'); }
      if (IN.take('down') || IN.take('right')) { M.sel = (M.sel + 1) % n; AU.sfx('blip'); }
      if (IN.take('a')) wahl = L.opts[M.sel];
    }
    if (!wahl) return;
    if (wahl !== L.wort) { liedtauWahl(P, S, wahl); M.bruchT = this.time; AU.sfx('jaul'); return; }
    M.tauT = this.time; M.t = 0; AU.melodie(DATA.lied.melodie[(L.zeile - 1) % 4], DATA.lied.takt);
    if (S.i + 1 >= P.luecken.length) { M.phase = 'fertig'; S.fertig = true; } else M.phase = 'tau';
  },
});

Object.assign(UI, {
  eisgrund(p, W, H) { p.vgrad(0, 0, W, H, '#0a1430', '#1a2c56', 6); for (let i = 0; i < 70; i++) p.px((i * 89) % W, (i * 53) % H, '#2c4a78'); },
  fussleiste(text, col) {
    const c = R.ctx, l = R.wrap(text, 470, 11, 600), y0 = 334 + Math.max(0, 3 - l.length) * 7;
    c.fillStyle = 'rgba(6,8,20,0.88)'; c.fillRect(10, 318, VIEW_W - 20, 60);
    l.slice(0, 4).forEach((z, i) => R.text(z, VIEW_W / 2, y0 + i * 14, { size: 11, align: 'center', color: col, weight: 600 }));
  },
  herz(G, M, time) {
    const c = R.ctx, p = Pen(c), W = VIEW_W, H = VIEW_H, P = M.raetsel, A = P.aufgaben[M.round], ok = M.phase === 'ok';
    this.eisgrund(p, W, H);
    R.text(P.titel, W / 2, 24, { size: 15, align: 'center', weight: 700, color: '#cfe8ff', serif: true });
    R.text('Herzschlag ' + (M.round + 1) + ' von ' + P.aufgaben.length, W / 2, 41, { size: 11, align: 'center', color: '#9ec4f0' });
    R.wrap(A.text, 440, 13, 600).forEach((l, i) => R.text(l, W / 2, 62 + i * 17, { size: 13, align: 'center', color: '#f4ead8', weight: 600 }));
    // das Herz: schlägt, taut bei richtiger Summe golden
    const puls = 1 + 0.05 * Math.sin(time * (ok ? 7 : 3)), hx = W / 2, hy = 150, wackel = M.bruchT && time - M.bruchT < 0.4 ? Math.round(Math.sin(time * 70) * 4) : 0;
    const g = c.createRadialGradient(hx, hy, 4, hx, hy, 80); g.addColorStop(0, ok ? 'rgba(255,214,120,0.75)' : 'rgba(120,190,255,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(hx - 80, hy - 80, 160, 160);
    c.save(); c.translate(hx + wackel, hy); c.scale(puls * 1.5, puls * 1.5); herzForm(Pen(c), 0, 0, ok ? 'warm' : 'kalt'); c.restore();
    // vier Flammen
    for (let i = 0; i < 4; i++) {
      const x = 74 + i * 122, y = 272, z = M.z[i], sel = i === M.sel && !ok, f = Math.floor(time * 6 + i) % 2;
      p.r(x - 50, y - 60, 100, 102, sel ? '#ffd36a' : '#3a5a8a'); p.r(x - 48, y - 58, 96, 98, '#14224a');
      p.ell(x, y - 6, 20, 6, '#5a4a3a'); p.ell(x, y - 8, 17, 4, '#2a1e16');
      const h = HAUS[HERZ_HAUS[i]], col = z > 0 ? ['#ff8a2a', '#ffd36a', '#fff2c0'] : z < 0 ? ['#2a7ad8', '#7ac8ff', '#eaffff'] : ['#5a4a4a', '#7a6660', '#9a8a80'], hh = z ? 13 : 5;
      p.ell(x, y - 10 - hh - f, 9, hh, col[0]); p.ell(x, y - 9 - hh * 0.7 - f, 5, hh * 0.7, col[1]); p.ell(x, y - 9 - hh * 0.4, 2, hh * 0.4, col[2]);
      p.r(x - 20, y - 1, 40, 3, h.b); p.r(x - 20, y + 2, 40, 2, h.a);
      R.text((z > 0 ? '+' : z < 0 ? '−' : '') + HERZ_KRAFT[i], x + 32, y - 40, { size: 15, align: 'center', weight: 700, color: z > 0 ? '#ffd36a' : z < 0 ? '#9ad8ff' : '#8a92a8' });
      R.text(HERZ_NAME[i], x, y + 18, { size: 10, align: 'center', color: '#cfe0ff' });
      R.text(z > 0 ? 'wärmt' : z < 0 ? 'kühlt' : 'ruht', x, y + 32, { size: 11, align: 'center', weight: 700, color: z > 0 ? '#ffb45a' : z < 0 ? '#7ac8ff' : '#8a92a8' });
    }
    if (ok) this.fussleiste(herzText(herzLoesung(A.ziel)) + ' = ' + A.ziel + '. ' + (M.round + 1 >= P.aufgaben.length ? 'Das Herz schlägt ruhig und warm!' : 'Das Herz taut ein Stück auf.'), '#b8f08a');
    else if (M.fehl) this.fussleiste('Zuletzt: Wärme ' + M.letzte + ' – das Herz zuckt zurück. Tipp: ' + A.tipp, '#ffc09a');
    else this.fussleiste(P.hinweis, '#cfe0ff');
  },
  sturm(G, M, time) {
    const c = R.ctx, p = Pen(c), W = VIEW_W, H = VIEW_H, S = M.S, P = M.raetsel, A = P.abschnitte[M.abschnitt], cx = W / 2, cy = 250;
    c.drawImage(KB.kulisseBild('vorhof'), 0, 0, W, H);
    c.fillStyle = 'rgba(6,12,32,0.35)'; c.fillRect(0, 0, W, H);
    const b = M.phase === 'spiel' ? sturmBoe(S) : null, schild = M.phase === 'spiel' && sturmSchild(S);
    // Raureif im Hintergrund, hebt beim Wind die Arme (wippt)
    c.drawImage(SPR.get('raureif', 'down', b ? 1 + Math.floor(time * 8) % 2 : 0), cx - 40, 98 - (b ? 4 : 0), 80, 100);
    // Böe: Streifen aus ihrer Richtung
    if (b) for (let i = 0; i < 46; i++) {
      const q = ((i * 97 + time * 620) % (W + 120)) - 60, r = (i * 61) % H, L = 26 + (i % 4) * 12; c.fillStyle = i % 3 ? 'rgba(207,232,255,0.75)' : 'rgba(255,255,255,0.9)';
      if (b.dir === 'left') c.fillRect(q, r, L, 2); else if (b.dir === 'right') c.fillRect(W - q, r, L, 2); else c.fillRect((i * 83) % W, ((i * 61 + time * 560) % (H + 80)) - 60, 2, L);
    }
    // Charly mit Schild
    const treff = time - M.treffT < 0.5; c.drawImage(SPR.get('charly', S.dir, 0), cx - 32 + (treff ? Math.round(Math.sin(time * 60) * 4) : 0), cy - 46, 64, 80);
    if (treff) { c.fillStyle = 'rgba(140,210,255,0.3)'; c.fillRect(0, 0, W, H); }
    const w0 = { left: Math.PI, up: -Math.PI / 2, right: 0 }[S.dir];
    c.save(); c.lineCap = 'round';
    c.strokeStyle = schild ? 'rgba(255,226,130,0.95)' : S.leer ? 'rgba(150,150,170,0.35)' : 'rgba(255,226,130,0.28)'; c.lineWidth = schild ? 7 : 3; if (schild) { c.shadowColor = '#ffe38a'; c.shadowBlur = 14; }
    c.beginPath(); c.arc(cx, cy - 6, 56, w0 - 0.85, w0 + 0.85); c.stroke();
    if (schild) { c.globalAlpha = 0.18; c.fillStyle = '#ffe38a'; c.beginPath(); c.moveTo(cx, cy - 6); c.arc(cx, cy - 6, 56, w0 - 0.85, w0 + 0.85); c.fill(); }
    c.restore();
    // Ankündigungen: Pfeil am Rand, wo die Böe herkommt (zugleich die Taste); wird größer, je näher sie ist
    if (M.phase === 'spiel') sturmWarnung(S).forEach((v, i) => {
      const k = 1 - (v.t0 - S.t) / v.warn, pos = { left: [46, cy], up: [cx, 72], right: [W - 46, cy] }[v.dir], gr = Math.round(22 + k * 20);
      p.circ(pos[0], pos[1], 28, 'rgba(10,20,50,0.8)'); c.strokeStyle = i ? '#7aa8d4' : '#eaf8ff'; c.lineWidth = 3; c.beginPath(); c.arc(pos[0], pos[1], 28, -Math.PI / 2, -Math.PI / 2 + k * 6.283); c.stroke(); c.lineWidth = 1;
      R.text({ left: '◀', up: '▲', right: '▶' }[v.dir], pos[0], pos[1] + gr * 0.36, { size: gr, align: 'center', weight: 700, color: i ? '#9cc8ec' : '#ffffff' });
    });
    // Anzeigen
    p.r(0, 0, W, 32, 'rgba(6,8,20,0.8)');
    R.text(A.name + ' (' + (M.abschnitt + 1) + '/' + P.abschnitte.length + ')', 12, 21, { size: 12, weight: 700, color: '#cfe8ff', serif: true });
    p.r(188, 11, 176, 10, '#1c2a4a'); p.r(188, 11, Math.round(176 * clamp(S.t / S.ende, 0, 1)), 10, '#7ac8ff');
    for (let i = 0; i < STURM.HERZEN; i++) R.text('♥', 392 + i * 20, 22, { size: 17, align: 'center', color: i < S.herzen ? '#ff7a5a' : '#3a4560' });
    R.text('Schild', 176, 306, { size: 11, align: 'right', weight: 700, color: '#ffe9a8' });
    p.r(184, 297, 150, 11, '#1c2a4a'); p.r(184, 297, Math.round(150 * S.kraft), 11, S.leer ? '#7a7a90' : S.kraft < 0.3 ? '#ff9a5a' : '#ffd36a');
    if (S.leer) R.text('erschöpft – loslassen!', 342, 307, { size: 11, weight: 700, color: '#ffb08a' });
    const txt = M.phase === 'bereit' ? (M.versuch ? P.tipp + '  ' : A.text + ' ') + 'A: los!' : M.phase === 'aus' ? 'Die Kälte reißt Charly um. Jörn zieht sie wieder hoch – dieser Abschnitt noch einmal.' : M.phase === 'sieg' ? A.ok : P.hinweis;
    this.fussleiste(txt, M.phase === 'aus' ? '#ffb08a' : M.phase === 'sieg' ? '#b8f08a' : '#cfe0ff');
  },
  liedtau(G, M, time) {
    const c = R.ctx, p = Pen(c), W = VIEW_W, H = VIEW_H, P = M.raetsel, S = M.S, L = P.luecken[Math.min(S.i, P.luecken.length - 1)], taut = M.phase !== 'wahl';
    this.eisgrund(p, W, H);
    R.text(P.titel, W / 2, 26, { size: 15, align: 'center', weight: 700, color: '#cfe8ff', serif: true });
    R.text('Wort ' + Math.min(S.i + 1, P.luecken.length) + ' von ' + P.luecken.length, W / 2, 43, { size: 11, align: 'center', color: '#9ec4f0' });
    // Spieluhr, klein, mit steigenden Noten
    c.save(); c.translate(22, 6); c.scale(1.3, 1.3); PAINT_OBJ.spieluhr(Pen(c), Math.floor(time * 3) % 2); c.restore();
    if (taut) for (let i = 0; i < 5; i++) R.text(i % 2 ? '♪' : '♫', 70 + i * 13, 46 - ((time * 26 + i * 11) % 34), { size: 13, color: '#ffd36a' });
    p.r(56, 66, 400, 118, '#ffd36a'); p.r(58, 68, 396, 114, '#1a1a34');
    const F = '600 15px ' + R.SERIF, FN = '700 15px ' + R.SERIF;
    liedtauStrophe(P, S).forEach((q, i) => {
      const y = 92 + i * 25; let x = 76;
      if (q.zustand === 'fehlt') { p.r(x, y - 12, 300, 15, '#3a5a8a'); p.r(x, y - 12, 300, 2, '#9ad0ff'); R.text('❄', x + 150, y, { size: 12, align: 'center', color: '#cfe8ff' }); return; }
      const t = liedZeile(q.zeile); if (q.zustand === 'da') return R.text(t, x, y, { size: 15, serif: true, color: '#f4ead8' });
      const k = t.indexOf(q.wort), a = t.slice(0, k), z = t.slice(k + q.wort.length);
      R.text(a, x, y, { size: 15, serif: true, color: '#f4ead8' }); c.font = F; x += c.measureText(a).width;
      c.font = FN; const bw = q.zustand === 'jetzt' && taut ? c.measureText(q.wort).width : 86;
      if (q.zustand === 'jetzt' && taut) R.text(q.wort, x, y, { size: 15, serif: true, weight: 700, color: '#ffd36a' });
      else { const hell = q.zustand === 'jetzt'; p.r(x, y - 13, bw, 17, hell ? '#9ad0ff' : '#4a6a9a'); p.r(x + 2, y - 11, bw - 4, 13, hell ? '#2a5a94' : '#2a4068'); p.r(x + 6, y - 9, 10, 1, '#cfe8ff'); if (hell) R.text('?', x + bw / 2, y, { size: 13, align: 'center', color: '#ffffff', weight: 700 }); }
      R.text(z, x + bw, y, { size: 15, serif: true, color: '#f4ead8' });
    });
    if (M.phase === 'wahl') L.opts.forEach((o, i) => {
      const y = 196 + i * 28, sel = i === M.sel;
      p.r(136, y, 240, 24, sel ? '#ffd36a' : '#3a5a8a'); p.r(138, y + 2, 236, 20, sel ? '#3a3056' : '#14224a');
      R.text(o, W / 2, y + 17, { size: 14, align: 'center', serif: true, weight: 700, color: sel ? '#fff2c0' : '#cfe0ff' });
    });
    if (M.phase === 'fertig') this.fussleiste(P.fertigText, '#b8f08a');
    else if (S.fehlHier) this.fussleiste('Das Wort zerspringt zu Eis. Tipp: ' + L.tipp, '#ffc09a');
    else this.fussleiste(P.hinweis, '#cfe0ff');
  },
});
