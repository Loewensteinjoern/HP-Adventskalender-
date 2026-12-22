// ===== Titelbild, Menü, Questlog, Phönixlied, Code-Fenster =====
const PHOENIX = [
  '...........o...........',
  '..........ooo..........',
  '.y.......ooYoo.......y.',
  '.yy......oYYYo......yy.',
  '..yyy....oYWYo....yyy..',
  '..yyyyy...YYY...yyyyy..',
  '...yyyyyyyYYYyyyyyyy...',
  '....yyyyyyYYYyyyyyy....',
  '......yyyyYYYyyyy......',
  '.........oYYYo.........',
  '..........oYo..........',
  '.........o.o.o.........',
  '........o..o..o........',
  '.......o...o...o.......',
];
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

const UI = {
  snow: [], sel: 0, scroll: 0, toastMsg: null, toastT: 0,
  init() {
    for (let i = 0; i < 90; i++) this.snow.push({ x: Math.random() * VIEW_W, y: Math.random() * VIEW_H, s: 0.4 + Math.random() * 1.2, w: Math.random() * 6 });
    const R0 = srand(5); this.stars = []; for (let i = 0; i < 60; i++) this.stars.push([R0() * VIEW_W, R0() * 150, R0()]);
    const R1 = srand(11); this.windows = []; for (let i = 0; i < 40; i++) this.windows.push([R1(), R1(), R1()]);
  },
  toast(msg) { this.toastMsg = msg; this.toastT = 4.5; },

  // --- Titelbild ---
  title(G, time, opts) {
    const c = R.ctx, p = Pen(c);
    p.vgrad(0, 0, VIEW_W, VIEW_H, '#0a0c24', '#2a2450', 8);
    this.stars.forEach(([x, y, k]) => { c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(time * (0.5 + k) + k * 9)); c.fillStyle = '#eef4ff'; c.fillRect(x | 0, y | 0, 1, 1); });
    c.globalAlpha = 1;
    const mg = c.createRadialGradient(430, 58, 0, 430, 58, 50); mg.addColorStop(0, 'rgba(244,240,208,0.18)'); mg.addColorStop(1, 'rgba(244,240,208,0)'); c.fillStyle = mg; c.fillRect(380, 8, 100, 100); p.circ(430, 58, 16, '#f4f0d0'); p.circ(436, 54, 14, '#e8e4c4');
    this.castle(time);
    p.r(0, 296, VIEW_W, 88, '#d8e4f4'); p.r(0, 296, VIEW_W, 3, '#eef4ff');
    for (let x = 0; x < VIEW_W; x += 23) p.ell(x, 298, 14, 4, '#eef4ff');
    // Phönix
    const s = 3, bx = VIEW_W / 2 - PHOENIX[0].length * s / 2, by = 46 + Math.sin(time * 1.5) * 3;
    const gl = c.createRadialGradient(VIEW_W / 2, by + 20, 0, VIEW_W / 2, by + 20, 60);
    gl.addColorStop(0, 'rgba(255,190,90,0.35)'); gl.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = gl; c.fillRect(VIEW_W / 2 - 60, by - 40, 120, 120);
    const PC = { o: '#ff8a2a', y: '#ffd36a', Y: '#fff2b0', W: '#ffffff' }, flap = Math.sin(time * 3) > 0.6 ? 1 : 0;
    PHOENIX.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const ch = row[x]; if (ch === '.') continue; const wing = ch === 'y' && (x < 8 || x > 14); c.fillStyle = PC[ch]; c.fillRect(bx + x * s, by + (y - (wing ? flap : 0)) * s, s, s); } });
    R.text('Die Reise zum', VIEW_W / 2, 112, { size: 18, serif: true, align: 'center', color: '#e8dcc4', weight: 400 });
    R.text('Winterphönix', VIEW_W / 2, 150, { size: 40, serif: true, align: 'center', color: '#ffd36a', weight: 700, shadowCol: '#7a3a10' });
    this.snowfall(time);
    // Auswahl nebeneinander im Schnee, damit das Schloss frei bleibt
    c.font = '700 14px ' + R.FONT;
    const ws = opts.map(o => c.measureText(o.label).width + 26), gap = 10, tot = ws.reduce((x, y) => x + y, 0) + gap * (opts.length - 1);
    let ox = (VIEW_W - tot) / 2;
    opts.forEach((o, i) => {
      const on = i === this.sel, w = ws[i];
      c.fillStyle = on ? '#2a1e40' : 'rgba(42,30,64,0.12)'; c.fillRect(ox, 309, w, 24);
      if (on) { c.fillStyle = '#e09a2c'; c.fillRect(ox, 309, w, 2); c.fillRect(ox, 331, w, 2); }
      R.text(o.label, ox + w / 2, 326, { size: 14, align: 'center', weight: on ? 700 : 600, color: on ? '#ffd36a' : '#3a2a50', shadow: on });
      ox += w + gap;
    });
    const info = G.kalender > 0 ? 'Heute ist der ' + G.kalender + '. Dezember – Türchen ' + G.kalender + ' ist offen.' : 'Noch ' + G.daysLeft() + (G.daysLeft() === 1 ? ' Tag' : ' Tage') + ' bis zum ersten Türchen.';
    R.text(info, VIEW_W / 2, 352, { size: 12, align: 'center', color: '#3a2a50', weight: 600, shadow: false });
    R.text(WATERMARK, VIEW_W / 2, 369, { size: 8, align: 'center', color: '#5a5070', weight: 500, shadow: false });
    R.text('Version ' + DATA.welt.version, VIEW_W / 2, 380, { size: 7, align: 'center', color: '#7a7090', weight: 500, shadow: false });
    this.testBadge(G);
  },
  // --- Schloss Løvestein: runde Türme, Schneedächer, Wimpel, Lichterketten ---
  castleImg: null, castleWin: null, castleTips: null,
  buildCastle() {
    const c = mkCanvas(VIEW_W, 300), p = Pen(c.getContext('2d')), R = srand(42), win = [], tips = [], chainPts = [];
    const BODY = ['#110d22', '#16122a', '#1c1734', '#221c40', '#272048', '#221c40', '#19142e'];
    const roofC = ['#2a1a40', '#3a2458', '#4a2e6a'];
    const wall = (x, w, top) => {
      p.r(x, top, w, 300 - top, '#18132c');
      for (let xx = x; xx < x + w; xx += 9) { p.r(xx, top - 6, 6, 6, '#18132c'); p.r(xx, top - 7, 6, 2, '#e8f0fc'); }
      p.r(x, top, w, 2, '#d8e4f4');
      for (let yy = top + 8; yy < 290; yy += 9) for (let xx = x + 2 + ((yy / 9) % 2) * 6; xx < x + w - 4; xx += 12) p.r(xx, yy, 6, 1, '#120e22');
    };
    // Rundturm: Zylinder mit Schattierung, Kegeldach mit Schnee, Fenster, Wimpel
    const tower = (cx, w, h, roofH, opt) => {
      opt = opt || {}; const base = opt.base || 300, top = base - h, x0 = Math.round(cx - w / 2);
      for (let i = 0; i < w; i++) { const t = i / (w - 1), k = Math.min(BODY.length - 1, Math.floor(Math.sin(t * Math.PI) * (BODY.length - 1) * 0.9 + t * 2)); p.r(x0 + i, top, 1, h, BODY[k]); }
      for (let yy = top + 7; yy < base - 2; yy += 8) for (let i = ((yy / 8) % 2) * 5; i < w; i += 10) p.r(x0 + i, yy, 1, 4, 'rgba(0,0,0,0.25)');
      // Erker-Kranz unter dem Dach
      for (let i = -2; i < w + 2; i += 4) { p.r(x0 + i, top - 2, 3, 5, '#1c1634'); p.px(x0 + i + 1, top + 3, '#120e22'); }
      // Kegeldach
      const brim = w + 8;
      for (let r = 0; r < roofH; r++) {
        const ww = Math.max(1, Math.round(brim * (r + 1) / roofH)), xx = Math.round(cx - ww / 2), y = top - roofH + r;
        p.r(xx, y, ww, 1, roofC[1]); p.r(xx, y, Math.max(1, Math.round(ww * 0.3)), 1, roofC[0]); p.r(xx + Math.round(ww * 0.62), y, Math.max(1, Math.round(ww * 0.2)), 1, roofC[2]);
        if (r < roofH * 0.35 || (r % 5 === 0 && R() < 0.6)) { p.r(xx + 1, y, Math.max(1, ww - 2), 1, r < roofH * 0.35 ? '#e8f0fc' : '#c8d4ec'); }
      }
      for (let i = 0; i < brim; i += 3) p.r(Math.round(cx - brim / 2) + i, top - 1, 2, 2 + ((i * 7) % 3), '#e8f0fc');
      tips.push([cx, top - roofH, opt.flag || '#e09a2c', R() * 6]);
      if (opt.chain) chainPts.push([cx, top, w]);
      // Fenster: Bogenfenster in Etagen, oben ein Rundfenster
      p.circ(cx, top + 9, 3, '#0e0a1c'); win.push([cx - 1, top + 8, 3, 3, R()]);
      for (let yy = top + 20; yy < base - 14; yy += 22) {
        const n = w > 34 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const wx = n === 1 ? cx - 2 : cx - w / 4 + k * w / 2 - 2;
          p.r(wx - 1, yy - 1, 6, 9, '#0e0a1c'); p.r(wx, yy - 2, 4, 1, '#0e0a1c');
          if (R() < 0.7) win.push([wx, yy, 4, 7, R()]);
        }
      }
      if (opt.balkon) { const by = top + opt.balkon; p.r(x0 - 4, by, w + 8, 3, '#2e2652'); for (let i = -3; i < w + 4; i += 3) p.r(x0 + i, by - 4, 1, 4, '#2e2652'); p.r(x0 - 4, by - 5, w + 8, 1, '#3a3060'); p.r(x0 - 4, by - 6, w + 8, 1, '#e8f0fc'); }
    };
    // Hintere Mauern
    wall(60, 400, 250);
    wall(200, 112, 234);
    // Torbogen mit warmem Licht
    p.ell(256, 272, 14, 14, '#0e0a1c'); p.r(242, 272, 28, 28, '#0e0a1c');
    win.push([245, 272, 22, 26, 0.5, 'tor']);
    // Türme von hinten nach vorn
    tower(208, 26, 90, 26, { base: 292, flag: '#4f6b2a', chain: 1 });
    tower(304, 26, 96, 28, { base: 292, flag: '#22747a', chain: 1 });
    tower(256, 40, 92, 30, { base: 292, balkon: 30, flag: '#e09a2c', chain: 1 });
    tower(150, 32, 84, 28, { flag: '#b8322a', chain: 1 });
    tower(362, 34, 90, 30, { flag: '#7a4a8a', chain: 1 });
    tower(86, 40, 110, 38, { balkon: 30, flag: '#e09a2c', chain: 1 });
    tower(426, 36, 98, 34, { flag: '#4f6b2a', chain: 1 });
    // kleine Ecktürmchen
    tower(110, 14, 22, 14, { base: 246, flag: '#e8c050' });
    tower(402, 14, 20, 12, { base: 262, flag: '#e8c050' });
    tower(40, 20, 56, 20, { flag: '#22747a' });
    tower(476, 20, 64, 22, { flag: '#b8322a' });
    // Schornstein auf der Mauer
    p.r(326, 222, 8, 12, '#18132c'); p.r(325, 220, 10, 3, '#e8f0fc');
    this.chimney = [330, 216];
    this.chains = chainPts.sort((u, v) => u[0] - v[0]);
    this.castleImg = c; this.castleWin = win; this.castleTips = tips;
  },
  castle(time) {
    if (!this.castleImg) this.buildCastle();
    const c = R.ctx;
    c.drawImage(this.castleImg, 0, 0);
    // Fenster flackern warm
    this.castleWin.forEach(([x, y, w, h, k, kind]) => {
      if (kind === 'tor') { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,190,90,0.15)'); g.addColorStop(1, 'rgba(255,170,70,0.75)'); c.fillStyle = g; c.fillRect(x, y, w, h); return; }
      c.globalAlpha = 0.75 + 0.25 * Math.sin(time * (1.5 + k) + k * 30);
      c.fillStyle = k < 0.5 ? '#ffcf6a' : '#f0a040'; c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(255,240,190,0.9)'; c.fillRect(x, y, 1, Math.min(2, h));
    });
    c.globalAlpha = 1;
    // Wimpel im Wind
    this.castleTips.forEach(([x, y, col, ph]) => {
      c.fillStyle = '#c8c0d8'; c.fillRect(x, y - 9, 1, 10);
      const wv = Math.sin(time * 4 + ph);
      c.fillStyle = col;
      for (let i = 0; i < 7; i++) { const hh = Math.max(1, 4 - Math.floor(i / 2)); c.fillRect(x + 1 + i, y - 9 + Math.round(Math.sin(time * 5 + ph + i * 0.7) * (i / 4)) + (wv > 0 && i > 3 ? 1 : 0), 1, hh); }
    });
    // Lichterketten zwischen den Türmen
    const chains = [];
    for (let i = 0; i + 1 < this.chains.length; i++) { const [a1, t1, w1] = this.chains[i], [a2, t2, w2] = this.chains[i + 1]; chains.push([a1 + w1 / 2, t1 + 10, a2 - w2 / 2, t2 + 10]); }
    const cols = ['#ff5a4a', '#ffd36a', '#6ab0ff', '#7ae08a', '#ff9ad0'];
    chains.forEach(([x1, y1, x2, y2], ci) => {
      for (let i = 0; i <= 10; i++) {
        const t = i / 10, x = Math.round(x1 + (x2 - x1) * t), y = Math.round(y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 10);
        if (x2 - x1 < 4) continue;
        c.fillStyle = 'rgba(40,30,60,0.9)'; c.fillRect(x, y, 1, 1);
        if (i % 2 === 0) { c.globalAlpha = 0.6 + 0.4 * Math.sin(time * 3 + i + ci * 2); c.fillStyle = cols[(i / 2 + ci) % cols.length]; c.fillRect(x - 1, y + 1, 2, 2); c.globalAlpha = 1; }
      }
    });
    // Rauch aus dem Schornstein
    const [sx, sy] = this.chimney;
    for (let i = 0; i < 6; i++) {
      const k = ((time * 0.35) + i / 6) % 1;
      c.globalAlpha = 0.35 * (1 - k); c.fillStyle = '#b8b0c8';
      const r = 2 + k * 6; c.beginPath(); c.arc(sx + Math.sin(k * 5 + i) * 4 + k * 10, sy - k * 50, r, 0, 6.283); c.fill();
    }
    c.globalAlpha = 1;
  },
  snowfall(time) {
    const c = R.ctx; c.fillStyle = '#eef4ff';
    this.snow.forEach(f => { f.y += f.s * 0.6; f.x += Math.sin(time + f.w) * 0.25; if (f.y > VIEW_H) { f.y = -2; f.x = Math.random() * VIEW_W; } c.globalAlpha = 0.5 + f.s * 0.3; c.fillRect(f.x | 0, f.y | 0, f.s > 1.2 ? 2 : 1, f.s > 1.2 ? 2 : 1); });
    c.globalAlpha = 1;
  },
  testBadge(G) {
    if (G.testDay === null) return;
    const c = R.ctx; c.fillStyle = 'rgba(184,50,42,0.9)'; c.fillRect(4, 4, 92, 16);
    R.text('TEST · Tag ' + G.testDay, 10, 16, { size: 10, weight: 700, color: '#ffffff', shadow: false });
  },

  // Name des Ortes oben links; nach einem Raumwechsel leuchtet er kurz auf
  ortName(G, time) {
    if (SZ.balken > 0.05 || G.hidePlayer) return;
    const m = DATA.maps[G.mapId]; if (!m || !m.name) return;
    const c = R.ctx, y = G.testDay === null ? 4 : 23;
    c.font = '700 12px ' + R.SERIF; const w = Math.ceil(c.measureText(m.name).width) + 22;
    const neu = clamp(1 - (time - (G.ortT || 0)) / 1.6, 0, 1);
    c.fillStyle = 'rgba(20,12,24,0.82)'; c.fillRect(4, y, w, 19);
    c.fillStyle = '#e09a2c'; c.fillRect(4, y, w, 1); c.fillRect(4, y + 18, w, 1); c.fillRect(4, y, 1, 19); c.fillRect(3 + w, y, 1, 19);
    if (neu > 0) { c.fillStyle = 'rgba(255,211,106,' + (0.35 * neu).toFixed(3) + ')'; c.fillRect(5, y + 1, w - 2, 17); }
    c.fillStyle = '#ffd36a'; c.fillRect(9, y + 8, 3, 3);
    R.text(m.name, 16, y + 14, { size: 12, weight: 700, serif: true, color: '#f4e4c0' });
  },

  // --- Auswahlliste (Menü, Nachfragen) ---
  list(title, opts, time) {
    // lange Listen: Fenster mit höchstens 10 Einträgen um die Auswahl
    const all = opts, von = all.length > 10 ? clamp(this.sel - 4, 0, all.length - 10) : 0;
    opts = all.slice(von, von + 10);
    const c = R.ctx; c.font = '700 14px ' + R.FONT; // lange Antworten: Fenster wird breiter (Q23)
    const w = clamp(Math.ceil(Math.max(...opts.map(o => c.measureText('▸ ' + o.label).width))) + 44, 300, VIEW_W - 16), h = 40 + opts.length * 26, x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
    c.fillStyle = 'rgba(8,4,12,0.5)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    R.panel(x, y, w, h);
    R.text(title, VIEW_W / 2, y + 24, { size: 15, weight: 700, align: 'center', color: '#ffd36a', serif: true });
    opts.forEach((o, i) => {
      const yy = y + 50 + i * 26, on = i + von === this.sel;
      if (on) { c.fillStyle = 'rgba(224,154,44,0.18)'; c.fillRect(x + 10, yy - 17, w - 20, 24); }
      R.text((on ? '▸ ' : '  ') + o.label, x + 24, yy, { size: 14, color: on ? '#ffd36a' : '#f4ead8', weight: on ? 700 : 500 });
    });
  },
  // Auf/Ab wählen, A bestätigen, B/Menü zurück. Gibt Index, -1 (zurück) oder null zurück
  navigate(n) {
    if (IN.take('up') || IN.take('left')) { this.sel = (this.sel + n - 1) % n; AU.sfx('menue'); }
    if (IN.take('down') || IN.take('right')) { this.sel = (this.sel + 1) % n; AU.sfx('menue'); }
    if (IN.take('a')) { AU.sfx('menue'); return this.sel; }
    if (IN.take('b') || IN.take('menu')) { AU.sfx('zurueck'); return -1; }
    return null;
  },

  // --- Questlog ---
  questlog(G) {
    const c = R.ctx; R.panel(16, 14, VIEW_W - 32, VIEW_H - 28);
    R.text('Questlog', 34, 42, { size: 20, weight: 700, serif: true, color: '#ffd36a' });
    const sv0 = G.save, head = sv0.tag > 0 ? 'Türchen ' + sv0.tag : (G.kalender > 0 ? 'Prolog' : 'Noch ' + G.daysLeft() + ' Tage bis zum 1. Dezember');
    R.text(head, VIEW_W - 34, 40, { size: 12, align: 'right', color: '#c8b898' });
    const lines = [];
    const all = questIds().filter(id => DATA.quests[id].day <= G.day);
    const neben = all.filter(id => DATA.quests[id].neben && G.save.done.indexOf(id) < 0);   // alle offenen Nebenaufgaben, auch noch nicht begonnene
    // Reihenfolge: heutige Türchen-Quest, begonnene Nebenaufgaben, ältere offene Türchen, neue Nebenaufgaben, erledigte Türchen
    const begonnen = id => DATA.quests[id].steps.some(st => stepCount(st, G.save.flags) > 0);
    const haupt = all.filter(id => !DATA.quests[id].neben).reverse(), fertig = id => G.save.done.indexOf(id) >= 0;
    const heute = haupt.filter(id => !fertig(id) && DATA.quests[id].day === sv0.tag), aeltere = haupt.filter(id => !fertig(id) && DATA.quests[id].day !== sv0.tag);
    const ids = heute.concat(neben.filter(begonnen), aeltere, neben.filter(id => !begonnen(id)), haupt.filter(fertig));
    const wrapLine = (txt, col) => R.wrap(txt, 400, 13, 600).forEach((l, i) => lines.push([(i ? '     ' : '  ▸ ') + l, col || '#f4ead8', 600]));
    // Tagesablauf: nach der Tagesaufgabe zurück zum Kamin
    if (!sv0.tagEnde && G.tagesAufgabeFertig()) {
      lines.push(['Zurück zum Kamin', '#ffd36a', 700]);
      wrapLine('Geh in den Gemeinschaftsraum und drück A am Kamin, um den Tag zu beenden.' + (G.kalender > sv0.tag ? ' Türchen ' + (sv0.tag + 1) + ' wartet schon!' : ''));
      lines.push(['', '', 400]);
    } else if (sv0.tagEnde && sv0.tag < 24) {
      lines.push(['Der Tag ist beendet', '#ffd36a', 700]);
      wrapLine(G.naechstesTuerchen(), '#c8b898');
      lines.push(['', '', 400]);
    }
    // Prolog
    if (!sv0.flags.prolog_tor) {
      const P = DATA.welt.prolog;
      lines.push(['Prolog · ' + P.title, '#ffd36a', 700]);
      const st = P.steps.find(x => !sv0.flags[x.flag]);
      P.steps.forEach(x => { if (sv0.flags[x.flag]) lines.push(['  ✓ ' + x.text, '#8a8070', 500]); });
      if (st) wrapLine(st.text);
      lines.push(['', '', 400]);
    }
    ids.forEach(id => {
      const q = DATA.quests[id], done = G.save.done.indexOf(id) >= 0;
      lines.push([(q.neben ? 'Nebenaufgabe · ' : 'Türchen ' + q.day + ' · ') + q.title + (done ? '  ✓' : ''), done ? '#9ab070' : (q.neben ? '#c8d8a0' : '#ffd36a'), 700]);
      if (done) return;
      let shownCurrent = false;
      q.steps.forEach(st => {
        const txt = st.text.replace('{n}', String(stepCount(st, G.save.flags)));
        if (stepDone(st, G.save.flags)) lines.push(['  ✓ ' + txt, '#8a8070', 500]);
        else if (!shownCurrent) { shownCurrent = true; R.wrap(txt, 400, 13, 600).forEach((l, i) => lines.push([(i ? '     ' : '  ▸ ') + l, '#f4ead8', 600])); }
      });
      if (q.teilweise && !shownCurrent) lines.push(['  Fortsetzung folgt …', '#c8b898', 500]);
      lines.push(['', '', 400]);
    });
    const total = allSecretIds().length, found = G.save.secrets.length;
    const maxRows = 11; this.scroll = clamp(this.scroll, 0, Math.max(0, lines.length - maxRows));
    lines.slice(this.scroll, this.scroll + maxRows).forEach(([t, col, wgt], i) => R.text(t, 34, 74 + i * 20, { size: 13, color: col, weight: wgt }));
    if (this.scroll + maxRows < lines.length) R.text('▼ mehr', VIEW_W - 34, VIEW_H - 78, { size: 11, align: 'right', color: '#ffd36a' });
    if (this.scroll > 0) R.text('▲', VIEW_W - 34, 62, { size: 11, align: 'right', color: '#ffd36a' });
    c.fillStyle = 'rgba(224,154,44,0.4)'; c.fillRect(34, VIEW_H - 70, VIEW_W - 68, 1);
    const sv = G.save;
    R.text('★ Stufe ' + sv.stufe + '   Erfahrung ' + sv.ep + ' / ' + epFuerStufe(sv.stufe) + '   Kraft ' + sv.kraft + '   Wärme ' + waermeMax(sv) + '   ☕ ' + sv.kakao, 34, VIEW_H - 54, { size: 12, color: '#ffd36a' });
    const sp = Object.keys(DATA.zauber).filter(z => G.save.flags['zauber_' + z]).map(z => DATA.zauber[z].name);
    R.text('🐾 Geheimnisse: ' + found + ' von ' + total + '    Fragmente: ' + G.save.fragments.length + ' von 24    🎄 Baumschmuck: ' + G.schmuckZahl(), 34, VIEW_H - 38, { size: 12, color: '#c8b898' });
    R.text('✦ Zauber: ' + (sp.length ? sp.join(', ') : 'noch keine'), 34, VIEW_H - 22, { size: 12, color: '#c8b898' });
  },
  // Hilfe: alle Erklärungen aus dem Prolog zum Nachlesen
  hilfe(G) {
    R.panel(16, 14, VIEW_W - 32, VIEW_H - 28);
    R.text('Hilfe', 34, 42, { size: 20, weight: 700, serif: true, color: '#ffd36a' });
    R.text('▲▼ blättern · A zurück', VIEW_W - 34, 40, { size: 11, align: 'right', color: '#c8b898' });
    const lines = [];
    DATA.hilfe.forEach(h => {
      lines.push([h.titel, '#ffd36a', 700]);
      R.wrap(h.text, 420, 13, 500).forEach(l => lines.push(['  ' + l, '#f4ead8', 500]));
      lines.push(['', '', 400]);
    });
    const maxRows = 14; this.scroll = clamp(this.scroll, 0, Math.max(0, lines.length - maxRows));
    lines.slice(this.scroll, this.scroll + maxRows).forEach(([t, col, w], i) => R.text(t, 34, 70 + i * 20, { size: 13, color: col, weight: w }));
    if (this.scroll + maxRows < lines.length) R.text('▼', VIEW_W - 40, VIEW_H - 26, { size: 11, color: '#ffd36a' });
  },
  // Phönixlied: sechs Strophen, fehlende Zeilen als Eiskristalle, neue Zeile taut golden auf
  lied(G, time) {
    // Q23, Phase 3: Raureif hat das ganze Lied eingefroren, bis die Spieluhr es wieder auftaut
    const gefroren = !!G.save.flags.q23_lied_eis && !G.save.flags.q23_lied;
    const c = R.ctx, L = G.liedNeu, has = d => { if (gefroren) return false; const id = questIds().find(q => DATA.quests[q].day === d && !DATA.quests[q].neben); return !!id && G.save.fragments.indexOf(id) >= 0; };
    R.panel(16, 14, VIEW_W - 32, VIEW_H - 28);
    R.text(L ? 'Heute neu im Phönixlied' : DATA.lied.titel, 34, 42, { size: 20, weight: 700, serif: true, color: '#ffd36a' });
    const n = [...Array(24)].filter((_, i) => has(i + 1)).length;
    R.text(gefroren ? 'Eingefroren!' : n + ' von 24 Zeilen', VIEW_W - 34, 40, { size: 12, align: 'right', color: '#c8b898' });
    const lt = L ? time - L.t0 : 99, tau = clamp((lt - 0.4) / 2.6, 0, 1);
    // nach dem Auftauen: Reimpaar und ganze Strophe leuchten kurz
    if (L && lt > 3.1 && !L.reim) { L.reim = true; const p = L.tag % 2 ? L.tag + 1 : L.tag - 1; if (has(p)) { AU.sfx('reim'); L.reimT = time; } }
    if (L && lt > 3.9 && !L.strophe) { L.strophe = true; const s0 = Math.floor((L.tag - 1) / 4) * 4; if ([1, 2, 3, 4].every(k => has(s0 + k))) { AU.sfx('akkord'); L.stropheT = time; } }
    const rows = [];
    for (let st = 0; st < 6; st++) { for (let i = 0; i < 4; i++) rows.push(st * 4 + i + 1); if (st < 5) rows.push(0); }
    const maxRows = 15; this.scroll = clamp(this.scroll, 0, rows.length - maxRows);
    rows.slice(this.scroll, this.scroll + maxRows).forEach((d, i) => {
      if (!d) return;
      const y = 72 + i * 18, x = 58;
      R.text(String(d), 46, y, { size: 10, color: '#7a7088', align: 'right', weight: 600 });
      const neu = L && L.tag === d;
      if (!has(d)) {
        // Eiskristall mit Tagesnummer, Inhalt bleibt geheim
        const p = Pen(c), cx = x + 6, cy = y - 4;
        p.r(cx - 5, cy, 11, 1, '#9ad0ff'); p.r(cx, cy - 5, 1, 11, '#9ad0ff'); p.px(cx - 3, cy - 3, '#cfe8ff'); p.px(cx + 3, cy - 3, '#cfe8ff'); p.px(cx - 3, cy + 3, '#cfe8ff'); p.px(cx + 3, cy + 3, '#cfe8ff');
        R.text('· · ·  Türchen ' + d, x + 18, y, { size: 11, color: '#5a6a88', weight: 500 });
        return;
      }
      let glow = 0;
      if (L && L.reimT && (d === L.tag || d === (L.tag % 2 ? L.tag + 1 : L.tag - 1))) glow = Math.max(glow, 1 - (time - L.reimT) / 1.6);
      if (L && L.stropheT && Math.floor((d - 1) / 4) === Math.floor((L.tag - 1) / 4)) glow = Math.max(glow, 0.7 * (1 - (time - L.stropheT) / 2.4));
      if (glow > 0) { c.fillStyle = 'rgba(255,211,106,' + (0.22 * glow).toFixed(3) + ')'; c.fillRect(x - 4, y - 13, 400, 17); }
      if (neu && tau < 1) {
        // Buchstaben tauen von links nach rechts aus dem Eis
        R.text(liedZeile(d), x, y, { size: 13, color: '#9ab8d8', weight: 600, serif: true });
        c.font = '600 13px ' + R.SERIF; const w = c.measureText(liedZeile(d)).width;
        c.save(); c.beginPath(); c.rect(x - 2, y - 16, w * tau + 2, 22); c.clip();
        R.text(liedZeile(d), x, y, { size: 13, color: '#ffd36a', weight: 700, serif: true }); c.restore();
        const fx = Math.round(x + w * tau), p = Pen(c);
        p.r(fx, y - 12, 2, 14, 'rgba(255,242,176,0.9)');
        for (let k = 0; k < 4; k++) p.px(fx + ((time * 37 + k * 13) % 9) - 4, y - 14 + ((time * 53 + k * 7) % 18), k % 2 ? '#fff2b0' : '#cfe8ff');
      } else R.text(liedZeile(d), x, y, { size: 13, color: neu ? '#ffd36a' : '#f4ead8', weight: neu ? 700 : 600, serif: true });
    });
    if (this.scroll + maxRows < rows.length) R.text('▼', VIEW_W - 40, VIEW_H - 24, { size: 11, color: '#ffd36a' });
    if (this.scroll > 0) R.text('▲', VIEW_W - 40, 60, { size: 11, color: '#ffd36a' });
    if (L && lt > 3.4) R.text('A: weiter', VIEW_W - 34, VIEW_H - 24, { size: 11, align: 'right', color: '#c8b898' });
  },
  // Takt-Rätsel: vier Glocken um ein Zifferblatt
  mini(G, time) {
    const M = G.mini; if (!M) return;
    if (M.type === 'uhr') return this.uhr(G, M, time);
    if (M.type === 'tetris') return this.tetris(G, M);
    if (M.type === 'lauf') return this.lauf(G, M, time);
    if (M.type === 'flug') return this.flug(G, M, time);
    if (M.type === 'eisstock') return this.eisstock(G, M, time);
    if (M.type === 'kurven') return this.kurven(G, M, time);
    if (M.type === 'platten') return this.platten(G, M, time);
    if (M.type === 'erinnerung') return this.erinnerung(G, M, time);
    if (M.type === 'herz') return this.herz(G, M, time);
    if (M.type === 'sturm') return this.sturm(G, M, time);
    if (M.type === 'liedtau') return this.liedtau(G, M, time);
    if (M.type === 'glutball') return this.glutball(G, M, time);
    if (M.type === 'finallied') return this.finallied(G, M, time);
    if (M.type === 'pakete') return this.pakete(G, M, time);
    if (M.type === 'phoenixruf') return this.phoenixruf(G, M, time);
    if (M.type === 'drachenflug') return this.drachenflug(G, M, time);
    if (M.type === 'schollen') return this.schollen(G, M, time);
    if (M.type === 'schneeball') return this.schneeball(G, M, time);
    if (M.type === 'fernrohr') return this.fernrohr(G, M, time);
    if (M.type === 'zahlenschloss') return this.zahlenschloss(G, M, time);
    if (M.type === 'labyrinth') return this.labyrinth(G, M, time);
    if (M.type === 'lichtfalle') return this.lichtfalle(G, M, time);
    if (M.type === 'schlange') return this.schlange(G, M, time);
    const c = R.ctx, cx = VIEW_W / 2, cy = 190;
    c.fillStyle = 'rgba(8,4,12,0.72)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    R.panel(96, 24, 320, 336);
    R.text('Der Uhrmeister schlägt den Takt', cx, 54, { size: 16, weight: 700, align: 'center', color: '#ffd36a', serif: true });
    R.text('Runde ' + (M.round + 1) + ' von ' + M.cfg.rounds.length, cx, 74, { size: 12, align: 'center', color: '#c8b898' });
    const p = Pen(c);
    p.circ(cx, cy, 46, '#c8a040'); p.circ(cx, cy, 42, '#f4ead8');
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; p.r(cx + Math.cos(a) * 36 - 1, cy + Math.sin(a) * 36 - 1, 3, 3, '#3a2a1e'); }
    const ang = time * 2.2; c.strokeStyle = '#3a2a1e'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ang) * 30, cy + Math.sin(ang) * 30); c.stroke(); c.lineWidth = 1;
    const pos = { up: [cx, cy - 80], right: [cx + 92, cy], down: [cx, cy + 80], left: [cx - 92, cy] };
    const col = { up: '#e09a2c', right: '#22747a', down: '#4f6b2a', left: '#7a4a8a' };
    Object.keys(pos).forEach(d => {
      const [x, y] = pos[d], on = M.lit === d;
      if (on) { const g = c.createRadialGradient(x, y, 0, x, y, 34); g.addColorStop(0, 'rgba(255,230,140,0.8)'); g.addColorStop(1, 'rgba(255,230,140,0)'); c.fillStyle = g; c.fillRect(x - 34, y - 34, 68, 68); }
      p.circ(x, y, 20, on ? '#fff2b0' : col[d]); p.circ(x, y, 16, on ? '#ffd36a' : shade(col[d], -0.25));
      const arrow = { up: '▲', right: '▶', down: '▼', left: '◀' }[d];
      R.text(arrow, x, y + 6, { size: 16, align: 'center', color: on ? '#3a2a1e' : '#f4ead8', weight: 700, shadow: false });
    });
    const msg = M.phase === 'show' ? 'Hör gut zu und merk dir die Schläge …' : M.phase === 'input' ? 'Jetzt du! Steuerkreuz: ' + M.pos + ' von ' + M.seq.length
      : M.phase === 'ok' ? 'Richtig! Der Uhrmeister nickt.' : 'Daneben – er schlägt den Takt noch einmal.';
    R.text(msg, cx, 318, { size: 13, align: 'center', color: M.phase === 'fail' ? '#ff9a7a' : '#f4ead8', weight: 600 });
    R.text('B: aufgeben (später nochmal versuchen)', cx, 342, { size: 10, align: 'center', color: '#8a8070' });
  },
  // Uhr-Rätsel des Uhrmeisters
  uhr(G, M, time) {
    const c = R.ctx, p = Pen(c), cx = VIEW_W / 2, cy = 236;
    c.fillStyle = 'rgba(8,4,12,0.72)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    R.panel(40, 16, 432, 352);
    R.text(DATA.puzzles[M.cfg.raetsel].titel || 'Ein Rätsel', cx, 42, { size: 16, weight: 700, align: 'center', color: '#ffd36a', serif: true });
    R.text('Frage ' + (Math.min(M.round, M.fragen.length - 1) + 1) + ' von ' + M.fragen.length, cx, 60, { size: 11, align: 'center', color: '#c8b898' });
    const q = M.fragen[Math.min(M.round, M.fragen.length - 1)];
    R.wrap(q.text, 400, 13, 600).forEach((l, i) => R.text(l, cx, 82 + i * 17, { size: 13, align: 'center', color: '#f4ead8', weight: 600 }));
    p.circ(cx, cy, 58, '#5a4434'); p.circ(cx, cy, 55, '#c8a040'); p.circ(cx, cy, 51, '#f0e6c8');
    for (let h = 1; h <= 12; h++) {
      const a = h / 12 * 6.283 - 1.5708, on = h === M.hour;
      R.text(String(h), cx + Math.cos(a) * 41, cy + Math.sin(a) * 41 + 5, { size: on ? 15 : 12, align: 'center', weight: 700, color: on ? '#b8322a' : '#3a2a1e', shadow: false });
    }
    const a = M.hour / 12 * 6.283 - 1.5708;
    c.strokeStyle = '#b8322a'; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28); c.stroke(); c.lineWidth = 1;
    c.fillStyle = '#b8322a'; c.beginPath(); c.moveTo(cx + Math.cos(a) * 35, cy + Math.sin(a) * 35); c.lineTo(cx + Math.cos(a + 0.4) * 24, cy + Math.sin(a + 0.4) * 24); c.lineTo(cx + Math.cos(a - 0.4) * 24, cy + Math.sin(a - 0.4) * 24); c.fill();
    p.circ(cx, cy, 4, '#c8a040');
    const msg = M.phase === 'ok' ? 'TICK. RICHTIG.' : M.phase === 'falsch' ? 'TICK. FALSCH. DENK. NACH.' : '◀ ▶ Zeiger drehen · A: Uhr stellen';
    // Nach einem Fehler: Tipp des Uhrmeisters (bleibt für diese Frage stehen)
    if (q.tipp && M.fehler && M.fehler[Math.min(M.round, M.fragen.length - 1)]) R.wrap('Tipp: ' + q.tipp, 400, 11, 600).forEach((l, i) => R.text(l, cx, 148 + i * 14, { size: 11, align: 'center', color: '#9ad0ff', weight: 600 }));
    R.text(msg, cx, 318, { size: 13, align: 'center', weight: 700, color: M.phase === 'falsch' ? '#ff9a7a' : M.phase === 'ok' ? '#9ae07a' : '#f4ead8' });
    R.text('B: aufgeben (später nochmal versuchen)', cx, 342, { size: 10, align: 'center', color: '#8a8070' });
  },
  // Kugelbahn (Astrolabium): Messingbahn über dem Sternenabgrund, Löcher zum Umfahren
  labyrinth(G, M, time) {
    const c = R.ctx, p = Pen(c), cx = VIEW_W / 2, P = M.raetsel, lvl = M.lvl;
    c.fillStyle = 'rgba(8,4,12,0.72)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    R.panel(40, 16, 432, 352);
    R.text(P.titel || 'Das Astrolabium', cx, 42, { size: 16, weight: 700, align: 'center', color: '#ffd36a', serif: true });
    R.text('Ebene ' + (M.level + 1) + ' von ' + P.ebenen.length, cx, 60, { size: 11, align: 'center', color: '#c8b898' });
    const areaX = 56, areaY = 72, areaW = 400, areaH = 232;
    const cell = Math.floor(Math.min(areaW / lvl.w, areaH / lvl.h)), gw = cell * lvl.w, gh = cell * lvl.h;
    const ox = Math.round(areaX + (areaW - gw) / 2), oy = Math.round(areaY + (areaH - gh) / 2);
    // Abgrund: tiefer Nachthimmel mit langsam funkelnden Sternen
    p.r(ox, oy, gw, gh, '#06040e');
    for (let i = 0; i < 46; i++) { const sx = ox + (i * 97 + 13) % gw, sy = oy + (i * 57 + 29) % gh; if ((Math.floor(time * 1.5 + i * 0.37) % 7)) p.px(sx, sy, i % 4 ? '#5a5a88' : '#c8d0ff'); }
    const bahn = (x, y) => { const ch = labCellAt(lvl, x, y); return ch !== '#'; };
    for (let y = 0; y < lvl.h; y++) for (let x = 0; x < lvl.w; x++) {
      if (!bahn(x, y)) continue;
      const fx = ox + x * cell, fy = oy + y * cell;
      // Schatten unter der Bahn, dann Messingplatte mit Kanten zum Abgrund
      p.r(fx + 2, fy + 3, cell, cell, 'rgba(0,0,0,0.45)');
    }
    for (let y = 0; y < lvl.h; y++) for (let x = 0; x < lvl.w; x++) {
      if (!bahn(x, y)) continue;
      const ch = lvl.rows[y][x], fx = ox + x * cell, fy = oy + y * cell;
      p.r(fx, fy, cell, cell, (x + y) % 2 ? '#a07a34' : '#b08a3e');
      p.r(fx + 2, fy + 2, cell - 4, cell - 4, (x + y) % 2 ? '#8a6a2c' : '#967432');
      if (!bahn(x, y - 1)) p.r(fx, fy, cell, 2, '#e8c878');
      if (!bahn(x, y + 1)) p.r(fx, fy + cell - 2, cell, 2, '#5a4018');
      if (!bahn(x - 1, y)) p.r(fx, fy, 2, cell, '#d8b868');
      if (!bahn(x + 1, y)) p.r(fx + cell - 2, fy, 2, cell, '#5a4018');
      const mx = fx + cell / 2, my = fy + cell / 2;
      if (ch === 'O') {
        p.circ(mx, my, cell * 0.4, '#3a2a10'); p.circ(mx, my + 1, cell * 0.34, '#05030a');
        p.r(mx - cell * 0.2, my - cell * 0.3, cell * 0.4, 1, 'rgba(255,230,160,0.35)');
      } else if (ch === 'S') {
        c.strokeStyle = '#e8d8a0'; c.lineWidth = 1; c.strokeRect(fx + 4.5, fy + 4.5, cell - 9, cell - 9);
      } else if (ch === 'Z') {
        // Ziel als funkelnder Eisstern (vier Zacken), deutlich von der goldenen Kugel zu unterscheiden
        const r1 = cell * 0.36 * (0.85 + 0.15 * Math.sin(time * 3)), r2 = r1 * 0.32;
        c.fillStyle = '#9ad0ff'; c.beginPath();
        for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 - 1.5708, rr = k % 2 ? r2 : r1; const px = mx + Math.cos(a) * rr, py = my + Math.sin(a) * rr; k ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.closePath(); c.fill(); p.circ(mx, my, r2 * 0.9, '#eaf6ff');
      }
    }
    // Kugel: rollt, fällt (schrumpft ins Dunkel) oder steht am Start
    const fall = M.phase === 'fail' ? Math.min(1, M.t / 0.9) : 0;
    const bx = ox + (M.pos.x + 0.5) * cell, by = oy + (M.pos.y + 0.5) * cell + fall * cell * 0.4, br = cell * 0.32 * (1 - fall * 0.85);
    if (!fall) p.circ(bx + 1, by + 2, br, 'rgba(0,0,0,0.35)');
    c.globalAlpha = 1 - fall * 0.8;
    p.circ(bx, by, br, '#d8b048'); p.circ(bx - br * 0.3, by - br * 0.3, br * 0.42, '#fff2b0');
    c.globalAlpha = 1;
    // Vorgemerkte Richtung als kleiner Pfeil an der Kugel
    const vor = M.queue && M.queue[0];
    if (vor && M.phase === 'spiel') {
      const d = LAB.DIRS[vor], ax = bx + d.dx * cell * 0.62, ay = by + d.dy * cell * 0.62, s2 = Math.max(3, cell * 0.16);
      c.fillStyle = '#9ad0ff'; c.beginPath();
      c.moveTo(ax + d.dx * s2, ay + d.dy * s2); c.lineTo(ax - d.dx * s2 + d.dy * s2, ay - d.dy * s2 + d.dx * s2); c.lineTo(ax - d.dx * s2 - d.dy * s2, ay - d.dy * s2 - d.dx * s2);
      c.closePath(); c.fill();
    }
    const msg = M.phase === 'ok' ? (M.level + 1 >= P.ebenen.length ? 'Die Sternenkugel findet ihren Platz. Geschafft!' : 'Ebene geschafft! Weiter zur nächsten.')
      : M.phase === 'fail' ? (M.result === 'loch' ? 'Plopp – ins Loch gefallen. Die Ebene beginnt von vorn.' : 'Huiii – über den Rand gerollt. Die Ebene beginnt von vorn.')
      : !M.dir ? 'Steuerkreuz: losrollen. Danach rollt die Kugel immer weiter!'
      : 'Rechtzeitig abbiegen, Löcher umfahren, nicht vom Rand fallen.';
    R.text(msg, cx, 322, { size: 13, align: 'center', weight: 700, color: M.phase === 'fail' ? '#ff9a7a' : M.phase === 'ok' ? '#9ae07a' : '#f4ead8' });
    R.text('B: aufgeben (später nochmal versuchen)', cx, 344, { size: 10, align: 'center', color: '#8a8070' });
  },
  // Zahlenschloss-Rätsel: zwei Zahlenräder drehen, Code aus der Rechenaufgabe einstellen
  // Lichtfalle (Boss Klirr): Kerzen im Kreis (Ring) oder als Kronleuchter (Gitter). Helle Kerzen leuchten warm,
  // dunkle haben nur einen kalten Docht. Klirr hockt grinsend auf einer dunklen Kerze.
  lichtfalle(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, ph = M.ph, n = lfAnzahl(ph), cx = VIEW_W / 2, cy = 196;
    const hell = M.an.filter(Boolean).length / n;
    p.vgrad(0, 0, VIEW_W, VIEW_H, '#05070f', '#141a30', 6);
    const gl = c.createRadialGradient(cx, cy, 10, cx, cy, 260); gl.addColorStop(0, 'rgba(255,200,110,' + (0.06 + 0.3 * hell).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(255,200,110,0)');
    c.fillStyle = gl; c.fillRect(0, 0, VIEW_W, VIEW_H);
    R.text(P.titel || 'Die Lichtfalle', cx, 30, { size: 17, weight: 700, align: 'center', color: '#ffd36a', serif: true });
    R.text('Phase ' + (M.phase + 1) + ' von ' + P.phasen.length + ' · ' + (ph.name || ''), cx, 48, { size: 11, align: 'center', color: '#c8b898' });
    // Klirrs Kraft: Eissplitter, je Treffer zerspringt einer
    for (let i = 0; i < P.phasen.length; i++) {
      const weg = i < M.phase + (M.step === 'treffer' && M.t > 0.6 ? 1 : 0), x = VIEW_W - 34 - i * 16, y = 22;
      p.r(x, y, 8, 14, weg ? '#2a3448' : '#9ad0ff'); p.r(x + 2, y - 4, 4, 4, weg ? '#2a3448' : '#cfeaff'); if (!weg) p.px(x + 2, y + 3, '#ffffff');
    }
    R.text('Klirr', VIEW_W - 34 - (P.phasen.length - 1) * 16 - 26, 34, { size: 10, weight: 700, color: '#9ad0ff', align: 'right' });
    // Kerzenpositionen
    const pos = i => {
      if (ph.form === 'gitter') { const x = i % ph.w, y = Math.floor(i / ph.w); return { x: cx + (x - (ph.w - 1) / 2) * 66, y: cy - 30 + (y - (ph.h - 1) / 2) * 58 }; }
      const w = -Math.PI / 2 + i * 2 * Math.PI / n; return { x: cx + Math.cos(w) * 128, y: cy + 6 + Math.sin(w) * 80 };
    };
    if (ph.form === 'gitter') {
      // Kronleuchter: Ketten und Messingring
      c.strokeStyle = '#8a6a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, 58); c.lineTo(cx, cy - 92); c.stroke();
      c.strokeRect(cx - 104, cy - 92, 208, 154); c.lineWidth = 1;
    } else {
      c.strokeStyle = 'rgba(160,130,80,0.5)'; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy - 6, 128, 92, 0, 0, 6.283); c.stroke(); c.lineWidth = 1;
    }
    const B = M.blitz && time - M.blitz.t0 < 0.5 ? M.blitz : null;
    for (let i = 0; i < n; i++) {
      const q = pos(i), on = M.an[i], sel = M.step === 'spiel' && i === M.sel, x = Math.round(q.x), y = Math.round(q.y);
      if (on) { const g = c.createRadialGradient(x, y - 18, 0, x, y - 18, 38); g.addColorStop(0, 'rgba(255,220,130,0.55)'); g.addColorStop(1, 'rgba(255,220,130,0)'); c.fillStyle = g; c.fillRect(x - 40, y - 58, 80, 80); }
      p.ell(x, y + 14, 12, 3, 'rgba(0,0,0,0.4)');
      p.r(x - 11, y + 8, 22, 5, '#8a6a3a'); p.r(x - 11, y + 8, 22, 1, '#c8a060');
      p.r(x - 5, y - 14, 10, 22, on ? '#f4ead8' : '#b8c0d0'); p.r(x - 5, y - 14, 3, 22, on ? '#ffffff' : '#d0d8e8'); p.r(x - 1, y - 18, 2, 4, '#2a1a10');
      if (on) { const fl = Math.sin(time * 14 + i) * 1.5; p.ell(x, y - 24 + fl * 0.3, 4, 7, '#ff8a2a'); p.ell(x, y - 23, 2, 4, '#ffe38a'); }
      else { p.px(x, y - 20, '#9ad0ff'); p.px(x + 1, y - 22, 'rgba(200,230,255,0.6)'); }
      if (B && B.i.indexOf(i) >= 0) { const k = 1 - (time - B.t0) / 0.5; c.globalAlpha = k; const g = c.createRadialGradient(x, y - 18, 0, x, y - 18, 30); g.addColorStop(0, B.aus ? 'rgba(170,215,255,0.9)' : 'rgba(255,250,210,0.95)'); g.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = g; c.fillRect(x - 32, y - 50, 64, 64); c.globalAlpha = 1; }
      if (sel) { c.strokeStyle = '#ffd36a'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y - 6, 20, 28, 0, 0, 6.283); c.stroke(); c.lineWidth = 1; }
    }
    // Klirr
    if (M.klirr >= 0 && !(M.step === 'treffer' && M.t > 1.4)) {
      const q = pos(M.klirr), k = M.step === 'treffer' ? clamp(1 - M.t / 1.4, 0.2, 1) : 1;
      const img = SPR.get('klirr', 'down', Math.floor(time * 5) % 2), w = 32 * 1.5 * k, h = 40 * 1.5 * k;
      c.globalAlpha = M.step === 'treffer' ? k : 0.95; c.drawImage(img, Math.round(q.x - w / 2), Math.round(q.y - 52 - h / 2 + Math.sin(time * 4) * 3), Math.round(w), Math.round(h)); c.globalAlpha = 1;
    }
    if (M.step === 'treffer') {
      const k = clamp(M.t / 0.4, 0, 1) * clamp((2.2 - M.t) / 0.8, 0, 1), g = c.createRadialGradient(cx, cy, 0, cx, cy, 300);
      g.addColorStop(0, 'rgba(255,255,235,' + (0.95 * k).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = g; c.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    R.panel(16, 300, VIEW_W - 32, 78, 0.92);
    const msg = M.step === 'pusten' ? 'Klirr flitzt herum und pustet die Kerzen aus …' : M.step === 'treffer' ? (M.phase + 1 >= P.phasen.length ? 'Die Lichtfalle schnappt zu – Klirr ist gefangen!' : 'Alles hell! Die Lichtfalle trifft Klirr!') : 'Luxa kippt die Kerze und ihre Nachbarn um (an ↔ aus). Mach alle Kerzen hell!';
    R.text(msg, cx, 320, { size: 12, align: 'center', weight: 700, color: M.step === 'treffer' ? '#ffd36a' : '#f4ead8' });
    if (M.tipp && M.step === 'spiel' && ph.tipp) R.wrap('Lotte: ' + ph.tipp, VIEW_W - 60, 10, 600).slice(0, 2).forEach((l, i) => R.text(l, cx, 337 + i * 12, { size: 10, align: 'center', color: '#9ad0ff', weight: 600 }));
    else R.text((ph.form === 'gitter' ? '◀ ▶ ▲ ▼ Kerze wählen' : '◀ ▶ Kerze wählen') + ' · A: Luxa · Zauber bisher: ' + M.zuege, cx, 340, { size: 11, align: 'center', color: '#c8b898' });
    R.text('B: aufhören (Klirr pustet dann alles wieder aus)', cx, 366, { size: 10, align: 'center', color: '#8a8070' });
  },
  // Schlüsselschlange: Feld aus Eis, der goldene Zauberschlüssel (Reide vorn, Bart hinten) sammelt Schlösser
  schlange(G, M, time) {
    const c = R.ctx, p = Pen(c), S = M.S, P = M.raetsel, cx = VIEW_W / 2, Z = 22, W = S.w * Z, H = S.h * Z, ox = Math.round(cx - W / 2), oy = 72;
    c.fillStyle = 'rgba(6,10,20,0.78)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    R.panel(40, 14, 432, 356);
    R.text(P.titel || 'Die Schlüsselschlange', cx, 38, { size: 16, weight: 700, align: 'center', color: '#ffd36a', serif: true });
    R.text('Schlösser: ' + S.n + ' von ' + S.ziel, cx, 57, { size: 12, align: 'center', weight: 700, color: S.n ? '#9ae07a' : '#c8b898' });
    // Eisfläche mit feinem Raster und Reif am Rand
    p.r(ox - 3, oy - 3, W + 6, H + 6, '#9ad0ff'); p.r(ox - 1, oy - 1, W + 2, H + 2, '#2a4a6a');
    p.r(ox, oy, W, H, '#0e2238');
    for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if ((x + y) % 2) p.r(ox + x * Z, oy + y * Z, Z, Z, '#11283f');
    for (let i = 0; i < 14; i++) { const fx = ox + (i * 97 + 13) % W, fy = oy + (i * 53 + 7) % H; if (Math.floor(time * 1.5 + i) % 5) p.px(fx, fy, '#5a7fa8'); }
    const mx = q => ox + q.x * Z + Z / 2, my = q => oy + q.y * Z + Z / 2;
    // Schloss (Ziel): schwebt leicht, goldener Schimmer
    if (S.schloss) {
      const x = mx(S.schloss), y = my(S.schloss) + Math.sin(time * 4) * 1.5;
      const gl = c.createRadialGradient(x, y, 1, x, y, 16); gl.addColorStop(0, 'rgba(255,220,120,0.45)'); gl.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = gl; c.fillRect(x - 16, y - 16, 32, 32);
      c.strokeStyle = '#d8e2f0'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 3, 4, Math.PI, 0); c.stroke(); c.lineWidth = 1;
      p.r(x - 6, y - 3, 12, 9, '#c89030'); p.r(x - 6, y - 3, 12, 2, '#ffd36a'); p.r(x - 6, y + 5, 12, 1, '#7a5418');
      p.r(x - 1, y, 2, 2, '#2a1a08'); p.r(x - 0.5, y + 2, 1, 2, '#2a1a08');
    }
    // Der Schlüssel: Schaft zwischen den Feldern, vorn die runde Reide, hinten der Bart mit Zähnen
    const k = S.koerper, gold = '#e0b040', hell = '#ffe08a', dunkel = '#8a6018';
    for (let i = 0; i + 1 < k.length; i++) {
      const a = k[i], b = k[i + 1]; if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1) continue;
      const x0 = Math.min(mx(a), mx(b)), y0 = Math.min(my(a), my(b));
      if (a.y === b.y) { p.r(x0, y0 - 3, Z + 1, 7, dunkel); p.r(x0, y0 - 3, Z + 1, 5, gold); p.r(x0, y0 - 3, Z + 1, 1, hell); }
      else { p.r(x0 - 3, y0, 7, Z + 1, dunkel); p.r(x0 - 3, y0, 5, Z + 1, gold); p.r(x0 - 3, y0, 1, Z + 1, hell); }
    }
    for (let i = 1; i < k.length - 1; i++) { p.circ(mx(k[i]), my(k[i]), 4, gold); p.px(mx(k[i]) - 2, my(k[i]) - 2, hell); }
    if (k.length > 1) {
      // Bart: Block quer zum Schaft mit zwei Zähnen
      const t = k[k.length - 1], v = k[k.length - 2], x = mx(t), y = my(t), quer = t.x === v.x;
      if (quer) { p.r(x - 3, y - 4, 13, 9, dunkel); p.r(x - 3, y - 4, 12, 8, gold); p.r(x + 2, y + 4, 3, 4, gold); p.r(x + 7, y + 4, 3, 3, gold); p.r(x - 3, y - 4, 12, 1, hell); }
      else { p.r(x - 4, y - 3, 9, 13, dunkel); p.r(x - 4, y - 3, 8, 12, gold); p.r(x + 4, y + 2, 4, 3, gold); p.r(x + 4, y + 7, 3, 3, gold); p.r(x - 4, y - 3, 1, 12, hell); }
    }
    {
      // Reide (Griff): goldener Ring mit Loch und kleinem Funkeln
      const h = k[0], x = mx(h), y = my(h), biss = M.phase === 'biss' && Math.floor(M.t * 8) % 2 === 0;
      p.circ(x, y, 10, biss ? '#ff6a5a' : dunkel); p.circ(x, y, 9, biss ? '#ff8a7a' : gold); p.circ(x, y, 4, '#0e2238');
      p.px(x - 5, y - 5, hell); p.px(x - 4, y - 6, hell); p.px(x - 6, y - 4, hell);
      if (Math.floor(time * 3) % 4 === 0) p.px(x + 6, y - 6, '#ffffff');
    }
    if (M.blitz && G.time - M.blitz.t0 < 0.6) {
      const f = (G.time - M.blitz.t0) / 0.6; c.strokeStyle = 'rgba(255,230,140,' + (1 - f).toFixed(2) + ')'; c.lineWidth = 2;
      c.beginPath(); c.arc(mx(M.blitz), my(M.blitz), 6 + f * 22, 0, Math.PI * 2); c.stroke(); c.lineWidth = 1;
    }
    const msg = M.phase === 'warten' ? 'Drück eine Richtung – dann gleitet der Schlüssel los.' : M.phase === 'biss' ? 'Der Schlüssel hat sich in sich selbst verhakt! Noch einmal von vorn.' : M.phase === 'fertig' ? 'Alle ' + S.ziel + ' Schlösser offen – das Eis bricht!' : 'Sammle die Schlösser ein. Nicht in den eigenen Schaft beißen!';
    R.text(msg, cx, oy + H + 20, { size: 12, align: 'center', weight: 700, color: M.phase === 'biss' ? '#ff9a7a' : M.phase === 'fertig' ? '#9ae07a' : '#f4ead8' });
    R.text('◀ ▶ ▲ ▼ lenken · Am Rand geht es auf der anderen Seite weiter · B: aufhören', cx, oy + H + 38, { size: 10, align: 'center', color: '#8a8070' });
  },
  zahlenschloss(G, M, time) {
    const c = R.ctx, p = Pen(c), cx = VIEW_W / 2, cy = 210, P = M.raetsel, idx = Math.min(M.round, P.schloesser.length - 1), S = P.schloesser[idx];
    c.fillStyle = 'rgba(8,4,12,0.72)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    R.panel(40, 16, 432, 352);
    R.text(P.titel || 'Ein Zahlenschloss', cx, 42, { size: 16, weight: 700, align: 'center', color: '#ffd36a', serif: true });
    R.text((P.einheit || 'Buch') + ' ' + (idx + 1) + ' von ' + P.schloesser.length, cx, 60, { size: 11, align: 'center', color: '#c8b898' });
    R.wrap(S.text, 390, 13, 600).forEach((l, i) => R.text(l, cx, 82 + i * 17, { size: 13, align: 'center', color: '#f4ead8', weight: 600 }));
    M.digits.map((d, i) => cx + (i - (M.digits.length - 1) / 2) * 64).forEach((x, i) => {
      const active = M.active === i && M.phase === 'frage';
      p.r(x - 22, cy - 34, 44, 68, '#2a1f16'); p.r(x - 18, cy - 28, 36, 56, active ? '#3a2c1c' : '#241a10');
      for (let o = -1; o <= 1; o++) {
        const d = (M.digits[i] + o + 10) % 10, yy = cy + o * 24;
        R.text(String(d), x, yy + 6, { size: o === 0 ? 24 : 15, align: 'center', weight: 700, color: o === 0 ? (active ? '#ffd36a' : '#f4ead8') : '#7a6a54', shadow: false });
      }
      if (active) { c.strokeStyle = '#ffd36a'; c.lineWidth = 2; c.strokeRect(x - 22, cy - 34, 44, 68); c.lineWidth = 1; }
    });
    if (S.tipp && M.fehler && M.fehler[idx]) R.wrap('Tipp: ' + S.tipp, 400, 11, 600).forEach((l, i) => R.text(l, cx, 270 + i * 14, { size: 11, align: 'center', color: '#9ad0ff', weight: 600 }));
    const msg = M.phase === 'ok' ? 'KLICK. Das Schloss springt auf!' : M.phase === 'falsch' ? 'Das Schloss klemmt – das ist nicht der Code.' : '◀ ▶ Rad wählen · ▲ ▼ drehen · A: Schloss prüfen';
    R.text(msg, cx, 318, { size: 13, align: 'center', weight: 700, color: M.phase === 'falsch' ? '#ff9a7a' : M.phase === 'ok' ? '#9ae07a' : '#f4ead8' });
    R.text('B: aufgeben (später nochmal versuchen)', cx, 342, { size: 10, align: 'center', color: '#8a8070' });
  },
  // Blüten-Lauf: Seitenansicht wie beim Dino-Lauf – Charly läuft mit der Blüte durch den verschneiten Garten
  lauf(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, S = M.S, W = VIEW_W, H = VIEW_H, GY = 300, LX = 104;
    const farbe = (P.farben || [])[M.round] || '#e0384a', blume = (P.blumen || [])[M.round] || '';
    const mod = (a, n) => ((a % n) + n) % n;
    // Abendhimmel mit Sternen
    p.vgrad(0, 0, W, GY, '#121a32', '#43587f', 7);
    for (let i = 0; i < 30; i++) if (Math.floor(time * 1.3 + i * 0.7) % 9) p.px((i * 137 + 31) % W, 44 + (i * 71) % (GY - 150), i % 3 ? '#cfd8f0' : '#ffffff');
    // Ferne Hügel, dahinter das Gewächshaus mit warmen Fenstern
    for (let i = -1; i < 4; i++) { const hx = i * 220 - mod(S.x * 0.12, 220); p.ell(hx + 110, GY - 4, 150, 44, '#2c3b60'); p.ell(hx + 110, GY - 30, 92, 16, '#3c507e'); }
    for (let i = -1; i < 3; i++) {
      const gx = i * 460 - mod(S.x * 0.22, 460) + 260, gy = GY - 92;
      p.r(gx, gy + 20, 96, 46, '#1e2a48'); for (let k = 0; k < 4; k++) { p.r(gx + 6 + k * 23, gy + 28, 17, 30, '#e8a44a'); p.r(gx + 6 + k * 23, gy + 28, 17, 2, '#ffd890'); p.r(gx + 14 + k * 23, gy + 28, 1, 30, '#1e2a48'); }
      for (let y = 0; y < 22; y++) p.r(gx + 48 - (y * 2.2), gy + y, Math.round(y * 4.4), 1, y < 2 ? '#dfe8f6' : '#26345a');
      p.r(gx - 2, gy + 20, 100, 2, '#dfe8f6');
    }
    // Tannen (mittlere Ebene)
    for (let i = -1; i < 6; i++) {
      const tx = i * 130 - mod(S.x * 0.45, 130) + 40;
      p.r(tx - 2, GY - 12, 4, 12, '#3a2a1a');
      for (let k = 0; k < 4; k++) { const w = 30 - k * 7, y = GY - 20 - k * 10; p.r(tx - w / 2, y, w, 10, k % 2 ? '#1c3528' : '#22402f'); p.r(tx - w / 2 + 2, y, w - 4, 2, '#dfe8f6'); }
    }
    // Schneeboden mit Spuren, die vorbeiziehen
    p.r(0, GY, W, H - GY, '#e6eefb'); p.r(0, GY, W, 2, '#ffffff'); p.r(0, GY + 2, W, 1, '#c6d4ec');
    for (let i = -1; i < W / 23 + 2; i++) {
      const n = Math.floor(S.x / 23) + i, sx = LX + (n * 23 - S.x) - LX % 23, k = mod(n * 7919, 7);
      if (k < 4) p.r(sx + k * 3, GY + 8 + k * 7, 4 + k, 1, '#b4c4e2');
    }
    // Ziel: die offene, warme Tür der Wärmekammer
    const zx = Math.round(LX + (M.strecke.ziel + 26 - S.x));
    if (zx < W + 60) {
      [[58, 50, 0.12], [44, 38, 0.16], [30, 26, 0.22]].forEach(([rx, ry, a]) => { c.globalAlpha = a; p.ell(zx + 20, GY - 30, rx, ry, '#ffb04a'); });
      c.globalAlpha = 1;
      p.r(zx - 4, GY - 70, 48, 6, '#3a2214'); p.r(zx, GY - 64, 40, 64, '#5e3820');
      p.r(zx + 4, GY - 60, 32, 60, '#ffc45a'); p.r(zx + 9, GY - 55, 22, 55, '#ffe6a0');
      p.r(zx - 6, GY - 72, 52, 2, '#dfe8f6');
    }
    // Hindernisse
    M.strecke.hind.forEach(o => {
      const sx = Math.round(LX + (o.x - S.x));
      if (sx < -60 || sx > W + 60) return;
      if (o.art === 'W') {
        // Windhauch: wirbelnde Schneewolke in Kopfhöhe – darunter ist Platz zum Ducken
        const y1 = GY - o.y, y0 = y1 - o.h, cx = sx + o.w / 2;
        c.globalAlpha = 0.9;
        for (let i = 0; i < 10; i++) {
          const a = time * 5 + i * 0.8, rx = 9 + (i % 3) * 4, ex = cx + Math.cos(a) * (o.w / 2 - rx) * 0.7, ey = y0 + 10 + (i / 9) * (o.h - 22) + Math.sin(a) * 4;
          p.ell(ex, ey, rx, 6, i % 2 ? '#cfe2ff' : '#f2f8ff');
        }
        c.globalAlpha = 1;
        for (let i = 0; i < 6; i++) { const ly = Math.round(y0 + 6 + i * (o.h - 14) / 5), off = mod(time * 170 + i * 23, 34); p.r(sx - 10 + off, ly, 16, 1, '#ffffff'); p.r(sx - 24 + off, ly + 2, 8, 1, '#9cc4f0'); }
        for (let x = 0; x < o.w; x += 2) p.r(sx + x, y1 - 2 + Math.round(Math.sin(time * 8 + x * 0.4)), 2, 2, '#7fa8e0');
      } else {
        // Eishügel (beim Doppelhügel zwei)
        const teile = o.art === 'HH' ? [[sx, o.w / 2 + 2], [sx + o.w / 2 - 2, o.w / 2 + 2]] : [[sx, o.w]];
        teile.forEach(([x0, w]) => {
          const cx = x0 + w / 2;
          for (let y = 0; y <= o.h; y++) { const hw = Math.round((w / 2 + 1) * Math.sqrt(Math.max(0, 1 - Math.pow(y / (o.h + 1), 2)))); if (hw > 0) p.r(cx - hw, GY - 1 - y, hw * 2, 1, '#4a6a9c'); }
          for (let y = 0; y < o.h; y++) {
            const hw = Math.round((w / 2) * Math.sqrt(1 - Math.pow(y / o.h, 2))); if (hw <= 0) continue;
            p.r(cx - hw, GY - 1 - y, hw * 2, 1, '#bfe0ff'); p.r(cx + hw - 3, GY - 1 - y, 3, 1, '#8cb6e6'); p.r(cx - hw, GY - 1 - y, 2, 1, '#eef8ff');
          }
          p.r(cx - w / 5, GY - o.h + 3, 3, 2, '#ffffff'); p.px(cx + 2, GY - o.h + 6, '#ffffff');
        });
      }
    });
    // Charly mit der Blüte
    const fail = M.phase === 'fail', pose = !S.boden ? 'sprung' : S.duck ? 'duck' : 'lauf';
    const fr = M.phase === 'lauf' ? (pose === 'duck' ? Math.floor(S.x / 9) % 2 : Math.floor(S.x / 13) % 4) : 1;
    const img = SPR.laeufer(pose, fr, farbe), ox = pose === 'duck' ? 12 : 14, hy = Math.round(S.hoehe);
    const sk = Math.max(0.35, 1 - S.hoehe / 110), okDx = M.phase === 'ok' ? Math.min(46, M.t * S.tempo) : 0, okA = M.phase === 'ok' ? Math.max(0, 1 - M.t * 1.6) : 1;
    c.fillStyle = 'rgba(40,60,110,' + (0.28 * okA).toFixed(3) + ')'; c.beginPath(); c.ellipse(LX + 9 + okDx, GY + 1, 13 * sk, 3 * sk, 0, 0, 6.283); c.fill();
    if (fail) {
      const k = Math.min(1, M.t * 5);
      c.save(); c.translate(LX + 8, GY - hy); c.rotate(-0.45 * k); c.drawImage(img, -ox - 8, -48); c.restore();
      for (let i = 0; i < 3; i++) { const a = time * 6 + i * 2.1; p.r(LX + 6 + Math.cos(a) * 12, GY - hy - 46 + Math.sin(a) * 4, 3, 3, '#ffe27a'); }
    } else if (M.phase === 'ok') {
      // Charly läuft durch die warme Tür hinein
      c.globalAlpha = okA; c.drawImage(SPR.laeufer('lauf', Math.floor(M.t * 9) % 4, farbe), LX - ox + okDx, GY - 48); c.globalAlpha = 1;
    } else c.drawImage(img, LX - ox, GY - 48 - hy);
    // Schneefall
    for (let i = 0; i < 46; i++) {
      const fx = mod(i * 89 - time * (24 + (i % 5) * 9) - S.x * 0.3, W + 20) - 10, fy = mod(i * 53 + time * (36 + (i % 7) * 7), GY + 70) - 20;
      p.r(fx, fy, i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#f4f8ff');
    }
    // Anzeige oben: welche Blüte, wie weit noch bis zur Tür
    c.fillStyle = 'rgba(10,14,30,0.74)'; c.fillRect(0, 0, W, 38);
    R.text('Blüte ' + (M.round + 1) + ' von ' + P.runden.length + ' · ' + blume + ' Winterrose', 12, 25, { size: 15, weight: 700, color: '#ffd36a', serif: true });
    const bx = W - 178, bw = 150, k = clamp(S.x / M.strecke.ziel, 0, 1);
    p.r(bx, 17, bw, 6, '#2a3256'); p.r(bx, 17, Math.round(bw * k), 6, farbe);
    p.r(bx + bw + 6, 9, 10, 18, '#5e3820'); p.r(bx + bw + 8, 11, 6, 16, '#ffd060');
    p.circ(Math.round(bx + bw * k), 20, 5, '#24160f'); p.circ(Math.round(bx + bw * k), 20, 4, farbe);
    // Steuerung unten
    c.fillStyle = 'rgba(10,14,30,0.62)'; c.fillRect(0, H - 24, W, 24);
    R.text('A oder ▲: springen  ·  B oder ▼ gedrückt halten: ducken  ·  Menü: aufgeben', W / 2, H - 8, { size: 11, align: 'center', color: '#e8ecf8' });
    // Meldungen
    const gross = (t, y, col) => R.text(t, W / 2, y, { size: 24, weight: 700, align: 'center', color: col || '#ffffff', serif: true });
    const klein = (t, y, col) => R.text(t, W / 2, y, { size: 13, weight: 700, align: 'center', color: col || '#f4ead8' });
    if (M.phase === 'bereit') {
      if (M.versuch) gross('Versuch ' + (M.versuch + 1) + ' – los!', 120);
      else {
        gross(M.t < 1.6 ? 'Bereit?' : 'Los!', 112);
        klein('Spring mit A über die Eishügel und duck dich mit B unter dem Windhauch!', 140);
      }
      if (M.hilfe) klein('Die Schneewehe ist jetzt etwas langsamer.', 164, '#bfe0ff');
    } else if (fail) {
      gross('Autsch! Noch mal von vorn.', 112, '#ffb49a');
      if (M.fehl >= 2) klein(M.treffer && M.treffer.art === 'W' ? 'Tipp: B gedrückt halten, bis der Windhauch vorbeigezogen ist.' : 'Tipp: A drücken, kurz bevor der Eishügel bei Charly ist.', 140);
      if (laufTempo(P, M.round, M.fehl) < P.tempo[M.round]) klein('Beim nächsten Versuch geht es etwas langsamer.', 162, '#bfe0ff');
    } else if (M.phase === 'ok') {
      gross('Geschafft!', 108, '#b8f08a');
      klein(M.round + 1 >= P.runden.length ? 'Alle vier Blüten sind im Warmen!' : 'Die ' + blume + ' Blüte ist im Warmen.', 134);
    }
  },
  // Schneeballschlacht (N07): Innenhof am Abend. Oben die Schneeburgen der Tannenhirsche, unten Charly.
  // Ein Schatten im Schnee zeigt, wo ein Ball landen wird – er wird größer, je näher der Ball kommt.
  // Blick durchs Fernrohr: links die Sternkarte der Hüterin, rechts die Linse
  fernrohr(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, f = G.save.flags, W = VIEW_W, H = VIEW_H;
    p.r(0, 0, W, H, '#05060c');
    const LX = 326, LY = 178, LR = 166;
    himmelBild(c, P, M.v, time, { cx: LX, cy: LY, r: LR, k: 6, aktiv: M.aktiv, gefunden: Object.fromEntries(P.ziele.filter(id => f['stern_' + id]).map(id => [id, true])), kreuz: true });
    // Richtung und Höhe unter der Linse
    const ri = M.v.az < -67 ? 'Westen' : M.v.az < -22 ? 'Nordwesten' : M.v.az <= 22 ? 'Norden' : M.v.az <= 67 ? 'Nordosten' : 'Osten';
    R.text(ri + ' · Höhe ' + Math.round(M.v.alt) + '°', LX, 368, { size: 11, align: 'center', color: '#c8b898' });
    // Sternkarte (Pergament)
    p.r(8, 10, 150, 336, '#d9c49a'); p.r(8, 10, 150, 2, '#f0e0b8'); p.r(8, 344, 150, 2, '#9a7a4a'); p.r(8, 10, 2, 336, '#b8a070'); p.r(156, 10, 2, 336, '#9a7a4a');
    R.text(M.frei ? 'Sternkarte' : 'Sternkarte der Hüterin', 83, 30, { size: 12, align: 'center', color: '#3a2a1e', serif: true, weight: 700, shadow: false });
    const ziel = G.fernrohrZiel();
    if (ziel) {
      const b = P.sternbilder[ziel];
      R.text('Gesucht:', 83, 50, { size: 10, align: 'center', color: '#6a5030', shadow: false });
      R.text(b.name, 83, 66, { size: 13, align: 'center', color: '#3a2a1e', weight: 700, shadow: false });
      p.r(22, 74, 122, 92, '#cdb688'); himmelSkizze(c, b, 83, 120, 3.4);
      if (M.tipp) R.wrap('Tipp: Es steht ' + himmelRichtung(b.az, b.alt) + '.', 126, 10, 600).forEach((l, i) => R.text(l, 83, 182 + i * 13, { size: 10, align: 'center', color: '#8a3a1e', weight: 600, shadow: false }));
    } else {
      R.wrap(M.frei ? 'Alle gesuchten Sternbilder sind gefunden. Schau dich in Ruhe um.' : 'Alle gefunden!', 126, 10, 600).forEach((l, i) => R.text(l, 83, 56 + i * 13, { size: 10, align: 'center', color: '#3a2a1e', shadow: false }));
    }
    P.ziele.forEach((id, i) => {
      const y = 224 + i * 18, ok = f['stern_' + id], aktuell = id === ziel;
      p.r(18, y - 9, 10, 10, ok ? '#4f6b2a' : '#b8a070'); if (ok) R.text('✓', 23, y, { size: 10, align: 'center', color: '#fff2b0', shadow: false, weight: 700 });
      R.text(ok || aktuell ? P.sternbilder[id].name : '? ? ?', 34, y, { size: 10, color: aktuell ? '#3a2a1e' : ok ? '#4f6b2a' : '#8a7050', weight: aktuell ? 700 : 600, shadow: false });
    });
    R.text('◀▲▼▶ schwenken', 83, 326, { size: 9, align: 'center', color: '#5a4228', shadow: false });
    R.text('A: auswählen · B: zurück', 83, 339, { size: 9, align: 'center', color: '#5a4228', shadow: false });
    // Ruine beschreiben, wenn sie im Blick ist; sonst Meldungen
    let msg = M.msgT > 0 ? M.msg : null;
    if (!msg && M.aktiv === 'ruine') msg = 'Weit im Norden, hinter den Bergen: dunkle Mauern im Schnee. Ruinen?';
    if (msg) {
      const lines = R.wrap(msg, 280, 12, 600), y0 = 292;
      c.fillStyle = 'rgba(8,6,16,0.78)'; c.fillRect(LX - 148, y0 - 14, 296, lines.length * 16 + 10);
      lines.forEach((l, i) => R.text(l, LX, y0 + 2 + i * 16, { size: 12, align: 'center', color: M.aktiv === 'ruine' && !(M.msgT > 0) ? '#bfe0ff' : '#ffd36a', weight: 600 }));
    }
  },
  schneeball(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, S = M.S, W = VIEW_W, H = VIEW_H, COLS = SCHNEEBALL.COLS;
    const colX = k => Math.round(W / 2 + (k - (COLS - 1) / 2) * 84), BY = 128, CY = 318;
    // Himmel und Schlossmauer mit Fenstern
    p.vgrad(0, 0, W, 64, '#141a36', '#2c3a66', 5);
    for (let i = 0; i < 18; i++) p.px((i * 137 + 29) % W, 6 + (i * 53) % 40, i % 3 ? '#cfd8f0' : '#ffffff');
    p.r(0, 40, W, 40, '#5a5868'); p.r(0, 40, W, 2, '#eef4ff'); for (let x = 0; x < W; x += 32) { p.r(x, 40, 1, 40, '#44424e'); p.r(x + 16, 60, 1, 20, '#44424e'); } p.r(0, 60, W, 1, '#44424e');
    [70, 200, 312, 442].forEach(x => { p.r(x, 48, 14, 22, '#2a2032'); p.r(x + 2, 50, 10, 18, '#ffcf6a'); p.r(x + 6, 50, 1, 18, '#2a2032'); });
    // Banner Tannenhirsch (Tannengrün/Kupfer) und Bernfuchs (Bernstein/Moosgrün)
    p.r(128, 42, 22, 30, '#2a5a32'); p.r(128, 42, 22, 3, '#c0703a'); p.r(136, 54, 6, 10, '#c0703a');
    p.r(362, 42, 22, 30, '#e09a2c'); p.r(362, 42, 22, 3, '#4f6b2a'); p.r(370, 54, 6, 10, '#4f6b2a');
    // Schneefeld
    p.r(0, 80, W, H - 80, '#e6eefb'); for (let i = 0; i < 70; i++) p.px((i * 89 + 13) % W, 84 + (i * 47) % (H - 110), i % 2 ? '#c6d4ec' : '#ffffff');
    // Tannenhirsche hinter ihren Schneeburgen
    const name = n => (P.namen || {})[n] || n;
    for (let k = 0; k < COLS; k++) {
      const x = colX(k);
      S.gegner.filter(g => g.col === k).forEach(g => {
        let hoch = 0;
        if (g.phase === 'oben') hoch = Math.min(1, g.t / 0.18) * (g.t > S.oben - 0.18 ? Math.max(0, (S.oben - g.t) / 0.18) : 1);
        const getroffen = g.getroffen && S.t - g.getroffen < 0.7;
        if (getroffen) hoch = Math.max(0, 1 - (S.t - g.getroffen) / 0.7);
        if (hoch <= 0) return;
        const img = SPR.get(g.name, 'down', 0), y = BY - 6 - Math.round(hoch * 30);
        c.save(); c.beginPath(); c.rect(x - 24, 40, 48, BY - 30); c.clip(); c.drawImage(img, x - 16, y); c.restore();
        if (getroffen) for (let i = 0; i < 3; i++) { const a = time * 7 + i * 2.1; p.r(x - 1 + Math.cos(a) * 11, y + 2 + Math.sin(a) * 3, 3, 3, '#ffe27a'); }
        else if (g.phase === 'oben' && g.warf < S.wuerfe && g.t > S.zielen + g.warf * S.abstand - 0.3) { p.r(x + 9, y + 18, 6, 6, '#ffffff'); p.r(x + 9, y + 18, 6, 1, '#cfe0f8'); }
      });
      p.ell(x, BY + 2, 30, 13, '#c6d4ec'); p.ell(x, BY - 1, 28, 11, '#f4f8ff'); p.r(x - 26, BY - 2, 52, 2, '#ffffff');
      for (let i = -2; i <= 2; i++) p.px(x + i * 9, BY + 4 + (i % 2), '#b4c4e2');
    }
    // Schatten, wo die Bälle der Tannenhirsche landen werden
    S.baelle.filter(b => b.von === 'gegner').forEach(b => {
      const k = clamp((S.t - b.t0) / b.dauer, 0, 1), x = colX(b.col);
      c.fillStyle = 'rgba(40,60,110,' + (0.15 + 0.4 * k).toFixed(3) + ')'; c.beginPath(); c.ellipse(x, CY + 2, 6 + 12 * k, 2 + 4 * k, 0, 0, 6.283); c.fill();
    });
    // Finn macht Nachschub, Diego feuert an
    c.drawImage(SPR.get('finn', 'right', 0), 14, CY - 40);
    for (let i = 0; i < 4; i++) p.circ(50 + (i % 2) * 7, CY - 2 - (i >> 1) * 6, 3, '#ffffff');
    c.drawImage(SPR.get('diego', 'left', Math.floor(time * 4) % 2), W - 46, CY - 30);
    // Charly
    const wackeln = S.wackeln > 0 ? Math.round(Math.sin(time * 50) * 2) : 0, cx = colX(S.x);
    c.fillStyle = 'rgba(40,60,110,0.25)'; c.beginPath(); c.ellipse(cx, CY + 2, 12, 3, 0, 0, 6.283); c.fill();
    c.drawImage(SPR.get('charly', 'up', S.cd > 0.2 ? 1 : 0), cx - 16 + wackeln, CY - 38);
    // Bälle im Flug: Charlys werden kleiner (weg von uns), die der Tannenhirsche größer
    S.baelle.forEach(b => {
      const k = clamp((S.t - b.t0) / b.dauer, 0, 1);
      if (b.von === 'charly') { const x = colX(b.col), y = CY - 30 + (BY - 4 - (CY - 30)) * k - Math.sin(k * 3.14) * 26; p.circ(x, Math.round(y), Math.round(5 - 2 * k), '#ffffff'); p.px(x - 1, Math.round(y) - 1, '#cfe0f8'); }
      else { const x0 = colX(b.ab), x1 = colX(b.col), x = x0 + (x1 - x0) * k, y = BY - 10 + (CY - 24 - (BY - 10)) * k - Math.sin(k * 3.14) * 40, r = Math.round(3 + 4 * k); p.circ(Math.round(x), Math.round(y), r + 1, '#9cb4d8'); p.circ(Math.round(x), Math.round(y), r, '#ffffff'); }
    });
    // Schneespritzer
    S.spritzer.forEach(sp => {
      const k = (S.t - sp.t0) / 0.6, x = colX(sp.col), y = sp.oben ? BY - 10 : CY - 10;
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; p.r(Math.round(x + Math.cos(a) * (6 + 16 * k)), Math.round(y + Math.sin(a) * (4 + 8 * k)), 3, 3, 'rgba(255,255,255,' + (1 - k).toFixed(2) + ')'); }
    });
    // Anzeige oben
    c.fillStyle = 'rgba(10,14,30,0.74)'; c.fillRect(0, 0, W, 34);
    R.text('Durchgang ' + (M.round + 1) + ' von ' + P.runden.length, 12, 22, { size: 14, weight: 700, color: '#ffd36a', serif: true });
    R.text('Treffer ' + S.treffer + ' / ' + S.ziel, W / 2, 22, { size: 14, weight: 700, align: 'center', color: '#f4ead8' });
    R.text('Erwischt', W - 96, 22, { size: 12, align: 'right', color: '#c8b898' });
    for (let i = 0; i < S.leben; i++) { const x = W - 82 + i * 22; p.circ(x, 17, 7, i < S.autsch ? '#7a8ca8' : '#ffffff'); if (i < S.autsch) { p.r(x - 4, 16, 9, 2, '#3a4a6a'); } }
    // Steuerung unten
    c.fillStyle = 'rgba(10,14,30,0.62)'; c.fillRect(0, H - 24, W, 24);
    R.text('◀ ▶: ausweichen  ·  A: werfen  ·  B: aufgeben (später nochmal)', W / 2, H - 8, { size: 11, align: 'center', color: '#e8ecf8' });
    const gross = (t, y, col) => R.text(t, W / 2, y, { size: 24, weight: 700, align: 'center', color: col || '#ffffff', serif: true });
    const klein = (t, y, col) => R.text(t, W / 2, y, { size: 13, weight: 700, align: 'center', color: col || '#3a2a1e' });
    const R0 = P.runden[M.round] || {};
    if (M.phase === 'bereit') {
      if (M.versuch) gross('Versuch ' + (M.versuch + 1) + ' – los!', 200, '#2a3a6a');
      else {
        gross(M.t < 1.6 ? 'Bereit?' : 'Los!', 196, '#2a3a6a');
        klein(R0.wuerfe > 1 ? 'Jetzt werfen beide gleich zweimal hintereinander!' : (R0.doppel || []).length ? name(R0.doppel[0]) + ' wirft immer zwei Bälle nebeneinander!' : 'Wirf mit A, wenn ' + name(R0.werfer[0]) + ' auftaucht – und weich seinen Bällen aus!', 224);
      }
      if (M.hilfe) klein('Die Bälle fliegen jetzt etwas langsamer.', 246, '#2a5a9a');
    } else if (M.phase === 'fail') {
      gross('Erwischt! Noch mal von vorn.', 200, '#b8322a');
      if (M.fehl >= 2) klein('Tipp: Der Schatten im Schnee zeigt, wo ein Ball landet – geh rechtzeitig zur Seite.', 226);
      if (schneeballHilfe(M.fehl) > 1) klein('Beim nächsten Versuch fliegen die Bälle etwas langsamer.', 248, '#2a5a9a');
    } else if (M.phase === 'ok') {
      gross('Volltreffer!', 196, '#2a7a3a');
      klein(M.round + 1 >= P.runden.length ? 'Die Tannenhirsche geben auf – Bernfuchs gewinnt!' : 'Durchgang geschafft!', 222);
    }
  },
  // Wasserbecken-Schollen: echte Draufsicht wie bei Frogger/Crossy Road – flache Bahnen über
  // die ganze Breite, Charly in ihrem gewohnten Aussehen, die Kamera scrollt sanft mit.
  // Eisschollen sind unregelmäßig geformt und sinken nach einer Weile, Treibholz schwimmt mit und sinkt nie,
  // über den Ruhestreifen fliegen ab und zu Fledermäuse vorbei.
  schollen(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, W = VIEW_W, H = VIEW_H;
    const marginX = 48, laneW = W - 2 * marginX, cols = SCHOLLEN.COLS, rowH = 46, anchorY = 228;
    const screenX = x => marginX + (x / (cols - 1)) * laneW;
    const yOf = row => anchorY - (row - M.camRow) * rowH;
    const jit = (a, b) => { let h = (a * 2654435761 + b * 2246822519) | 0; h = (h ^ (h >>> 15)) * 2246822519; h = h ^ (h >>> 13); return ((h >>> 0) % 1000) / 1000; };
    c.fillStyle = '#0a1120'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#060a16'; c.fillRect(0, 0, marginX, H); c.fillRect(W - marginX, 0, marginX, H);
    for (let i = 0; i < 24; i++) p.px(Math.round((i * 53 + time * 14) % W), Math.round((i * 97 + time * 30) % H), 'rgba(255,255,255,0.3)');
    const rMin = Math.max(0, Math.floor(M.camRow - 4)), rMax = Math.min(M.lanes - 1, Math.ceil(M.camRow + 5));
    for (let r = rMin; r <= rMax; r++) {
      const y = yOf(r);
      if (y < 24 || y > H - 20) continue;
      const top = y - rowH / 2, ufer = r === 0 || r === M.lanes - 1, scholle = schollenIstScholle(r);
      const farbe = ufer ? '#5e7188' : scholle ? '#132544' : '#d8e6f4';
      p.r(marginX, top, laneW, rowH - 2, farbe);
      if (ufer) {
        for (let k = 0; k < 6; k++) { const bx = marginX + 14 + k * (laneW - 28) / 5; p.ell(bx, top + rowH - 10, 9, 4, 'rgba(255,255,255,0.35)'); p.r(bx - 1, top + rowH - 19, 2, 9, '#3f6a3a'); p.r(bx + 3, top + rowH - 16, 2, 6, '#4f7a46'); }
      } else if (!scholle) {
        for (let k = 0; k < 4; k++) p.line(marginX + 16 + k * laneW / 4, top + 6, marginX + 6 + k * laneW / 4, top + rowH - 10, 'rgba(110,145,190,0.4)');
        for (let k = 0; k < 3; k++) p.ell(marginX + 18 + k * laneW / 3 + jit(r, k) * 16, top + rowH / 2 + (jit(r, k + 9) - 0.5) * 10, 4, 3, 'rgba(160,190,225,0.55)');
        const bat = schollenBatInfo(r, M.tWasser, M.lanes);
        if (bat && bat.active) {
          const bmx = screenX(bat.x), bmy = top + rowH / 2 + Math.sin(time * 9) * 4, flap = Math.sin(time * 24) > 0 ? 2 : 0;
          p.ell(bmx, bmy, 4, 3, '#1c1424'); p.r(bmx - 10, bmy - flap, 7, 2, '#1c1424'); p.r(bmx + 3, bmy - flap, 7, 2, '#1c1424');
          p.px(bmx - 2, bmy - 1, '#ffd36a'); p.px(bmx + 2, bmy - 1, '#ffd36a');
        }
      } else {
        for (let k = 0; k < 3; k++) { const wx = marginX + (((k * 71 + r * 41 - time * 24) % laneW) + laneW) % laneW; p.r(wx, top + 8 + (k % 2) * (rowH - 20), 12, 2, 'rgba(170,205,255,0.28)'); }
        const offRaw = schollenOffRaw(P, r, M.tempoFaktor, M.tWasser), period = SCHOLLEN.FLOE_W + SCHOLLEN.GAP_W;
        for (let k = -2; offRaw + k * period <= cols - 1 + period; k++) {
          const start = offRaw + k * period, x0 = Math.max(-0.6, start), x1 = Math.min(cols - 1 + 0.6, start + SCHOLLEN.FLOE_W);
          if (x1 <= x0) continue;
          const mx = (screenX(x0) + screenX(x1)) / 2, { holz, zustand } = schollenZustandVon(r, k, M.tWasser);
          if (zustand === 'weg') { for (let b = 0; b < 3; b++) p.circ(mx + (jit(r, k * 7 + b) - 0.5) * 24, y + (jit(r, k * 5 + b) - 0.5) * 10, 2, 'rgba(200,225,255,0.3)'); continue; }
          const rx = Math.max(5, (screenX(x1) - screenX(x0)) / 2) * (0.86 + jit(r, k + 1) * 0.26), ry = (rowH - 6) / 2 * (0.8 + jit(r, k + 2) * 0.32);
          const sinkt = zustand === 'sinkt', my = y + (sinkt ? 4 : 0);
          if (holz) {
            c.save(); c.translate(mx, my); c.rotate((jit(r, k + 3) - 0.5) * 0.5);
            p.r(-rx, -ry * 0.5, rx * 2, ry, '#6a4524'); p.r(-rx, -ry * 0.5, rx * 2, 2, '#8a6038');
            p.line(Math.round(-rx + 3), 0, Math.round(rx - 3), 0, '#4a3018'); p.circ(Math.round(rx * 0.35), 0, 2, '#4a3018');
            c.restore();
          } else {
            c.globalAlpha = sinkt ? 0.7 : 1;
            p.ell(mx, my, rx, ry, '#dfeefc');
            p.ell(mx + rx * 0.18 * (jit(r, k + 4) - 0.5), my - ry * 0.12, Math.max(2, rx - 4), Math.max(2, ry - 4), '#c3ddf2');
            p.ell(mx - rx * 0.4, my + ry * 0.28, Math.max(1, rx * 0.2), Math.max(1, ry * 0.2), farbe);
            p.px(mx - rx * 0.4, my - ry * 0.4, '#ffffff');
            if (sinkt) { c.strokeStyle = 'rgba(200,225,255,0.3)'; c.lineWidth = 1; c.beginPath(); c.ellipse(mx, my, rx + 5, ry + 3, 0, 0, 6.283); c.stroke(); }
            c.globalAlpha = 1;
          }
        }
      }
      c.strokeStyle = 'rgba(6,10,20,0.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(marginX, top); c.lineTo(marginX + laneW, top); c.stroke();
    }
    // Charly in ihrem gewohnten Aussehen, von oben gesehen, kleiner Hüpfer bei jedem Sprung
    const hop = M.phase === 'spiel' ? Math.abs(Math.sin(time * 6)) * 6 : 0;
    const px = screenX(M.x), py = yOf(M.row);
    c.fillStyle = 'rgba(8,12,24,0.35)'; c.beginPath(); c.ellipse(px, py + 3, 12, 4, 0, 0, 6.283); c.fill();
    c.drawImage(SPR.get('charly', M.faceDir || 'up', hop > 3 ? 1 : 0), Math.round(px - 16), Math.round(py - hop - 39));
    c.fillStyle = 'rgba(10,14,30,0.74)'; c.fillRect(0, 0, W, 38);
    const stufeAnzeige = schollenStufeAnzeige(M.row);
    R.text('Das Wasserbecken · Stufe ' + stufeAnzeige + ' von ' + P.stufen, 12, 25, { size: 15, weight: 700, color: '#ffd36a', serif: true });
    const bx = W - 158, bw2 = 130, kk = clamp(M.row / (M.lanes - 1), 0, 1);
    p.r(bx, 17, bw2, 6, '#2a3256'); p.r(bx, 17, Math.round(bw2 * kk), 6, '#7fd0ff');
    c.fillStyle = 'rgba(10,14,30,0.62)'; c.fillRect(0, H - 24, W, 24);
    R.text('Steuerkreuz: über die Schollen hüpfen · B: aufgeben (später nochmal versuchen)', W / 2, H - 8, { size: 11, align: 'center', color: '#e8ecf8' });
    const gross = (t, y, col) => R.text(t, W / 2, y, { size: 24, weight: 700, align: 'center', color: col || '#ffffff', serif: true });
    const klein = (t, y, col) => R.text(t, W / 2, y, { size: 13, weight: 700, align: 'center', color: col || '#f4ead8' });
    if (M.phase === 'bereit') {
      if (M.versuch) gross('Versuch ' + (M.versuch + 1) + ' – los!', 54);
      else { gross(M.t < 1.4 ? 'Bereit?' : 'Los!', 50); klein('Eis sinkt nach einer Weile, Treibholz nie – und weich den Fledermäusen aus!', 356); }
      if (M.hilfe) klein('Die Schollen treiben jetzt etwas langsamer.', 340, '#bfe0ff');
    } else if (M.phase === 'fail') {
      gross('Platsch! Noch mal von vorn.', 54, '#ffb49a');
      if (M.fehl >= 2) klein('Tipp: Lieber kurz zur Seite hüpfen, wenn unter dir keine Scholle mehr trägt.', 356);
    } else if (M.phase === 'ok') {
      gross('Geschafft!', 54, '#b8f08a'); klein('Charly erreicht das andere Ufer.', 356);
    }
    if (M.batWarn > 0 && M.phase === 'spiel') R.text('Da fliegt eine Fledermaus – zurück auf die Scholle!', W / 2, 54, { size: 13, weight: 700, align: 'center', color: '#ffd36a' });
  },
  // Nikolaus-Minispiel: Päckchen fallen und werden in Reihen gestapelt
  tetris(G, M) {
    const c = R.ctx, p = Pen(c), cx = VIEW_W / 2;
    c.fillStyle = 'rgba(8,4,12,0.72)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    R.panel(40, 16, 432, 352);
    R.text('Nikolaus’ Päckchenspiel', cx, 38, { size: 16, weight: 700, align: 'center', color: '#ffd36a', serif: true });
    R.text('Reihen voll machen, bis die Punkte reichen', cx, 56, { size: 11, align: 'center', color: '#c8b898' });
    const gx = 64, gy = 72, cell = 18;
    p.r(gx - 2, gy - 2, TETRIS_COLS * cell + 4, TETRIS_ROWS * cell + 4, '#241a2c');
    const cellPen = (col, row, color) => {
      const x = gx + col * cell, y = gy + row * cell;
      p.r(x, y, cell - 1, cell - 1, color);
      p.r(x + cell / 2 - 1, y, 2, cell - 1, '#fff2b0'); p.r(x, y + cell / 2 - 1, cell - 1, 2, '#fff2b0');
    };
    for (let r = 0; r < TETRIS_ROWS; r++) for (let col = 0; col < TETRIS_COLS; col++) {
      const v = M.board[r][col];
      if (v) cellPen(col, r, v); else p.r(gx + col * cell, gy + r * cell, cell - 1, cell - 1, '#15101c');
    }
    if (M.cur) TETRIS_SHAPES[M.cur.shape].rots[M.cur.rot].forEach(([dx, dy]) => cellPen(M.cur.x + dx, M.cur.y + dy, M.cur.color));
    const px0 = 280, py0 = 92;
    R.text('Als Nächstes:', px0, py0 - 10, { size: 11, color: '#c8b898' });
    p.r(px0 - 4, py0 - 4, 80, 56, '#241a2c');
    if (M.next) { const def = TETRIS_SHAPES[M.next], cell2 = 14; def.rots[0].forEach(([dx, dy]) => p.r(px0 + dx * cell2, py0 + dy * cell2, cell2 - 1, cell2 - 1, def.color)); }
    R.text('Punkte: ' + M.score + ' / ' + (M.cfg.target || 300), px0, py0 + 78, { size: 13, weight: 700, color: '#f4ead8' });
    if (M.msg && M.msgT > 0) R.text(M.msg, px0, py0 + 98, { size: 12, weight: 700, color: '#9ae07a' });
    R.text('◀ ▶ schieben · A drehen · ▼ schneller fallen', cx, 338, { size: 11, align: 'center', color: '#c8b898' });
    R.text('B: aufgeben (später nochmal versuchen)', cx, 356, { size: 10, align: 'center', color: '#8a8070' });
  },
  banner(G, time) {
    const b = G.bannerMsg; if (!b) return;
    const age = time - b.t0; if (age > 4) { G.bannerMsg = null; return; }
    const a = Math.min(1, age * 4, (4 - age) * 2), c = R.ctx;
    c.globalAlpha = a; c.font = '700 14px ' + R.FONT; const w = Math.min(VIEW_W - 40, c.measureText(b.text).width + 40), x = (VIEW_W - w) / 2;
    R.panel(x, 12, w, 30, 0.96); R.text(b.text, VIEW_W / 2, 32, { size: 14, weight: 700, align: 'center', color: '#ffd36a' });
    c.globalAlpha = 1;
  },
  toastDraw(dt) {
    if (!this.toastMsg) return;
    this.toastT -= dt; if (this.toastT <= 0) { this.toastMsg = null; return; }
    const c = R.ctx; c.globalAlpha = Math.min(1, this.toastT); c.font = '600 12px ' + R.FONT;
    const w = c.measureText(this.toastMsg).width + 24; c.fillStyle = 'rgba(20,12,24,0.92)'; c.fillRect((VIEW_W - w) / 2, VIEW_H - 40, w, 24);
    R.text(this.toastMsg, VIEW_W / 2, VIEW_H - 24, { size: 12, align: 'center' }); c.globalAlpha = 1;
  },

  // --- Wärme-Anzeige draußen (oder wenn Charly noch kalt ist) ---
  waermeHud(G) {
    const s = G.save, m = DATA.maps[G.mapId], max = waermeMax(s);
    if (!m.kampf && s.waerme >= max && s.energie >= ENERGIE_MAX) return;
    const c = R.ctx, x = VIEW_W - 150, y = 4, w = 70;
    c.fillStyle = 'rgba(20,12,24,0.78)'; c.fillRect(x - 4, y, 150, 30);
    const bar = (yy, v, mx, col, icon) => {
      R.text(icon, x, yy + 9, { size: 9, shadow: false });
      c.fillStyle = '#2a2440'; c.fillRect(x + 14, yy + 2, w, 7);
      c.fillStyle = col; c.fillRect(x + 14, yy + 2, Math.round(w * clamp(v, 0, mx) / mx), 7);
    };
    bar(y + 3, s.waerme, max, s.waerme / max <= 0.3 ? '#9cc0f0' : '#ff8a2a', '🔥');
    bar(y + 16, s.energie, ENERGIE_MAX, '#7a9af0', '✦');
    R.text('☕ ' + s.kakao, x + 92, y + 20, { size: 11, weight: 700, color: '#e8c8a0' });
  },
  // --- Schlosskarte: besuchte Orte, Wege dazwischen, unbekannte Nachbarn als „?“ ---
  // --- Schlosskarte als Pergament: Tintenwege, Bildchen je Ort, Nebel über Unbekanntem ---
  pergament: null,
  buildPergament() {
    const W = VIEW_W - 24, H = VIEW_H - 20, cv = mkCanvas(W, H), g = cv.getContext('2d'), p = Pen(g), R0 = srand(77);
    // ausgefranster Rand
    const rand = []; for (let i = 0; i <= 60; i++) rand.push(3 + R0() * 5);
    g.fillStyle = '#d9c08a'; g.beginPath();
    for (let i = 0; i <= 60; i++) { const t = i / 60; g.lineTo(t * W, rand[i]); }
    for (let i = 0; i <= 40; i++) { const t = i / 40; g.lineTo(W - rand[i % 60], t * H); }
    for (let i = 60; i >= 0; i--) { const t = i / 60; g.lineTo(t * W, H - rand[(i * 7) % 60]); }
    for (let i = 40; i >= 0; i--) { const t = i / 40; g.lineTo(rand[(i * 3) % 60], t * H); }
    g.closePath(); g.fill();
    g.save(); g.clip();
    const rg = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.62);
    rg.addColorStop(0, '#f2e2b8'); rg.addColorStop(0.7, '#e2c992'); rg.addColorStop(1, '#a8834a');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { g.fillStyle = R0() < 0.5 ? 'rgba(120,80,30,0.07)' : 'rgba(255,250,230,0.08)'; g.fillRect(R0() * W | 0, R0() * H | 0, 1 + (R0() * 2 | 0), 1); }
    for (let i = 0; i < 7; i++) { const x = R0() * W, y = R0() * H, r = 10 + R0() * 26, st = g.createRadialGradient(x, y, 0, x, y, r); st.addColorStop(0, 'rgba(140,96,40,0.13)'); st.addColorStop(1, 'rgba(140,96,40,0)'); g.fillStyle = st; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // Kompassrose
    const cx = 76, cy = H - 30;
    g.fillStyle = 'rgba(90,60,30,0.65)';
    [[0, -16], [16, 0], [0, 16], [-16, 0]].forEach(([dx, dy], i) => { g.beginPath(); g.moveTo(cx + dx, cy + dy); g.lineTo(cx + dy / 4, cy - dx / 4); g.lineTo(cx - dy / 4, cy + dx / 4); g.closePath(); g.fillStyle = i === 0 ? '#9a2a1e' : 'rgba(90,60,30,0.7)'; g.fill(); });
    g.beginPath(); g.arc(cx, cy, 3, 0, 6.283); g.fillStyle = '#e8c050'; g.fill();
    g.font = '700 9px ' + R.SERIF; g.fillStyle = '#5a3a1e'; g.textAlign = 'center'; g.fillText('N', cx, cy - 19); g.textAlign = 'left';
    // Wachssiegel mit Bernfuchs
    const sx = W - 34, sy = H - 34;
    g.fillStyle = '#8a1e14'; for (let a = 0; a < 6.28; a += 0.5) { g.beginPath(); g.arc(sx + Math.cos(a) * 15, sy + Math.sin(a) * 15, 5, 0, 6.283); g.fill(); }
    g.beginPath(); g.arc(sx, sy, 16, 0, 6.283); g.fill(); g.fillStyle = '#b02a1e'; g.beginPath(); g.arc(sx, sy, 12, 0, 6.283); g.fill();
    wappen(p, 'bernfuchs', sx, sy + 1);
    g.restore();
    this.pergament = cv;
  },
  // Grundriss eines Raums: jede Kachel ein Pixelfeld, Möbel dunkler, Türen golden (einmal gemalt)
  grundriss: {},
  KFARBE: { decke: '#5a3a20', wand_putz: '#7a5634', wand_stein: '#6a5a4a', wand_schloss: '#6e5236', galerie_front: '#7a5634', galerie_seite: '#7a5634', aussenmauer: '#6a6070', arkade: '#7a6a5a', gelaender: '#8a6a44', saeule_rund: '#8a7a6a',
    dielen: '#d8b483', galerie: '#c8a070', treppe: '#b08a5a', steinboden: '#c8baa2', marmor: '#e4d8c4', laeufer: '#c0563e', torbogen: '#d8c8a8', treppe_runter: '#a8865a', stroh: '#e0c070', geheimgang: '#9a8a70', steinstufe: '#bcae96',
    schnee: '#f2f6fc', weg_schnee: '#d4dce8', schneestufe: '#c8d4e4', tiefschnee: '#ffffff' },
  grundrissBild(mid, s) {
    const key = mid + ':' + s; if (this.grundriss[key]) return this.grundriss[key];
    const m = DATA.maps[mid], w = mapW(m), h = mapH(m), cv = mkCanvas(w * s, h * s), g = cv.getContext('2d');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = DATA.tiles[m.tiles[y][x]];
      g.fillStyle = this.KFARBE[t.paint] || (t.solid ? '#6e5236' : '#d8c8a8'); g.fillRect(x * s, y * s, s, s);
      if (t.kampf) { g.fillStyle = '#b8c8e0'; g.fillRect(x * s + 1, y * s + 1, 1, 1); }
    }
    // feste Möbel als dunklere Flächen (ohne Wandschmuck und bedingte Objekte)
    (m.objects || []).forEach(o => {
      const T = objType(o); if (o.if || T.wall || T.decal || T.overlay || !objSolid(o)) return;
      g.fillStyle = 'rgba(70,40,20,0.55)'; g.fillRect(o.x * s, o.y * s, T.w * s, T.h * s);
    });
    // Außenlinie
    g.strokeStyle = '#3a2210'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, w * s - 1, h * s - 1);
    return (this.grundriss[key] = cv);
  },
  // --- Q17: Bogensteins Bauplan groß (Zoom vom Tisch aufs Pergament, wie die Schlosskarte) ---
  // Ausschnitte in Grundriss-Kacheln [x, y, Breite, Höhe]
  BAUBLICK: { gold: [14, 6, 86, 68], nord: [-2, -27, 142, 126], ziel: [34, 22, 36, 32] },
  BAUGOLD: [[['gemeinschaftsraum', 12, 2], ['grosse_halle', 10, 2]], [['bibliothek', 18, 2], ['innenhof', 4, 2]], [['uhrenturm', 13, 2], ['eulenturm', 6, 2]]],
  // die vierte Linie: von den Ruinen im Norden, unter Schneeweiler hindurch (gestrichelt), mitten ins Schloss
  BAUBLAU: [[46, -19, 0], [51, -15, 0], [57, -11, 1], [64, -9, 1], [70, -5, 1], [66, 0, 0], [62, 8, 0], [58, 20, 0], [54, 33, 0], [51, 46, 0]],
  bauCv: null,
  bauplanKarte(c0, time, o) {
    if (!this.bauCv) this.bauCv = mkCanvas(VIEW_W, VIEW_H);
    if (!this.pergament) this.buildPergament();
    const cv = this.bauCv, c = cv.getContext('2d'), K = DATA.karte.orte, rc = R.ctx;
    c.clearRect(0, 0, VIEW_W, VIEW_H);
    c.drawImage(this.pergament, 12, 10);
    R.ctx = c; // R.text malt auf R.ctx
    try {
      R.text(DATA.karte.titel, VIEW_W / 2, 38, { size: 18, weight: 700, serif: true, align: 'center', color: '#4a2a14', shadow: false });
      c.fillStyle = '#7a4a24'; c.fillRect(VIEW_W / 2 - 80, 44, 160, 1);
      R.text('Bauplan · gez. A. B.', VIEW_W - 40, 34, { size: 10, align: 'right', color: '#6a4a2a', shadow: false, serif: true });
      const AX = 24, AY = 50, AW = VIEW_W - 48, AH = VIEW_H - 76, v = o.blick;
      const sc = Math.min(AW / v[2], AH / v[3]), ox = AX + (AW - v[2] * sc) / 2 - v[0] * sc, oy = AY + (AH - v[3] * sc) / 2 - v[1] * sc;
      const tx = x => ox + x * sc, ty = y => oy + y * sc;
      c.save(); c.beginPath(); c.rect(AX, AY, AW, AH); c.clip();
      c.imageSmoothingEnabled = false;
      const ids = Object.keys(K).filter(id => K[id].x < 140);
      // Norden: Ruinen und Schneeweiler als Tintenskizze
      c.strokeStyle = 'rgba(74,42,20,0.85)'; c.fillStyle = 'rgba(74,42,20,0.85)'; c.lineWidth = Math.max(1, sc * 0.3);
      [[42, -22, 2, 5], [45, -21, 2, 3], [48, -23, 2, 6], [51, -20, 2, 2]].forEach(([x, y, w, h]) => c.fillRect(tx(x), ty(y), w * sc, h * sc));
      c.beginPath(); c.moveTo(tx(41), ty(-17)); c.lineTo(tx(54), ty(-17)); c.stroke();
      for (let i = 0; i < 6; i++) { const hx = 56 + i * 3 + (i % 2), hy = -12 + (i % 3); c.fillStyle = 'rgba(248,236,208,0.9)'; c.fillRect(tx(hx), ty(hy), 2.4 * sc, 1.8 * sc); c.strokeRect(tx(hx), ty(hy), 2.4 * sc, 1.8 * sc);
        c.fillStyle = 'rgba(122,60,30,0.85)'; c.beginPath(); c.moveTo(tx(hx - 0.4), ty(hy)); c.lineTo(tx(hx + 1.2), ty(hy - 1.4)); c.lineTo(tx(hx + 2.8), ty(hy)); c.closePath(); c.fill(); }
      for (let i = 0; i < 9; i++) { const bx = 30 + i * 6 + (i * 7) % 4, by = -4 - (i * 5) % 6; if (bx > 40 && bx < 76) continue; c.fillStyle = 'rgba(60,80,50,0.7)'; c.beginPath(); c.moveTo(tx(bx), ty(by - 2)); c.lineTo(tx(bx - 1.2), ty(by + 1)); c.lineTo(tx(bx + 1.2), ty(by + 1)); c.closePath(); c.fill(); }
      const lab = (t, x, y, size) => { c.font = '700 ' + size + 'px ' + R.SERIF; const tw = c.measureText(t).width + 8; c.fillStyle = 'rgba(248,236,208,0.92)'; c.fillRect(x - tw / 2, y - size, tw, size + 4); R.text(t, x, y, { size, align: 'center', weight: 700, serif: true, color: '#3a2210', shadow: false }); };
      // Räume als Grundriss
      const gs = 4;
      ids.forEach(id => { const m = DATA.maps[id], X = tx(K[id].x), Y = ty(K[id].y), W = mapW(m) * sc, H = mapH(m) * sc;
        c.fillStyle = 'rgba(60,36,16,0.3)'; c.fillRect(X + 2, Y + 2, W, H); c.drawImage(this.grundrissBild(id, gs), X, Y, W, H); });
      c.imageSmoothingEnabled = true;
      // drei goldene Abkürzungen mit Diegos Pfotenspuren
      const pfote = (x, y, r) => { c.fillStyle = 'rgba(248,236,208,0.85)'; c.beginPath(); c.arc(x, y - r * 0.15, r * 1.25, 0, 6.283); c.fill(); c.fillStyle = '#4a2a12'; c.beginPath(); c.ellipse(x, y + r * 0.3, r * 0.55, r * 0.45, 0, 0, 6.283); c.fill();
        [[-0.6, -0.45], [-0.2, -0.8], [0.2, -0.8], [0.6, -0.45]].forEach(([a, b]) => { c.beginPath(); c.arc(x + a * r, y + b * r, r * 0.22, 0, 6.283); c.fill(); }); };
      const pr = clamp(sc * 1.4, 4, 9), lw = Math.max(2.5, sc * 0.5);
      this.BAUGOLD.forEach(([[a, ax, ay], [b, bx, by]], i) => {
        const x1 = tx(K[a].x + ax + 0.5), y1 = ty(K[a].y + ay + 0.5), x2 = tx(K[b].x + bx + 0.5), y2 = ty(K[b].y + by + 0.5);
        const mx = (x1 + x2) / 2 + (y2 - y1) * 0.12, my = (y1 + y2) / 2 - (x2 - x1) * 0.12;
        const kurve = () => { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx, my, x2, y2); };
        c.lineCap = 'round'; kurve(); c.strokeStyle = '#6a4210'; c.lineWidth = lw + 2; c.stroke();
        kurve(); c.strokeStyle = '#e8b838'; c.lineWidth = lw; c.shadowColor = '#ffd36a'; c.shadowBlur = 4 + 2 * Math.sin(time * 3 + i); c.stroke(); c.shadowBlur = 0;
        [x1, x2].forEach((x, j) => { const y = j ? y2 : y1; c.fillStyle = '#ffd36a'; c.beginPath(); c.arc(x, y, lw + 1, 0, 6.283); c.fill(); c.strokeStyle = '#6a4210'; c.lineWidth = 1; c.stroke(); });
        [0.3, 0.5, 0.7].forEach(t => { const u = 1 - t, px = u * u * x1 + 2 * u * t * mx + t * t * x2, py = u * u * y1 + 2 * u * t * my + t * t * y2; pfote(px + pr * 1.9, py - pr * 1.2, pr); });
      });
      // Raumnamen: die wichtigen immer, die übrigen nur nah genug
      const wichtig = ['gemeinschaftsraum', 'grosse_halle', 'bibliothek', 'innenhof', 'uhrenturm', 'eulenturm', 'schlosskern'];
      ids.forEach(id => { if (wichtig.indexOf(id) < 0) return; const m = DATA.maps[id];
        lab(K[id].kurz || m.name, tx(K[id].x + mapW(m) / 2), ty(K[id].y + mapH(m) / 2) + 4, sc >= 4.5 ? 11 : sc >= 3.5 ? 9 : 8); });
      lab('Ruinen', tx(47), ty(-24.5), sc >= 4 ? 11 : 9); lab('Schneeweiler', tx(64), ty(-14.5), sc >= 4 ? 11 : 9);
      // die vierte Linie, eisblau, zeichnet sich selbst
      if (o.blau > 0) {
        const P = this.BAUBLAU, len = []; let L = 0;
        for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); len.push(d); L += d; }
        let rest = L * o.blau, hx = tx(P[0][0]), hy = ty(P[0][1]);
        const bw = Math.max(3, sc * 0.65);
        for (const pass of [0, 1]) {
          let r2 = rest;
          for (let i = 1; i < P.length && r2 > 0; i++) {
            const f = Math.min(1, r2 / len[i - 1]); r2 -= len[i - 1];
            const x1 = tx(P[i - 1][0]), y1 = ty(P[i - 1][1]), x2 = tx(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f), y2 = ty(P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f);
            c.setLineDash(P[i - 1][2] ? [bw * 1.6, bw * 1.2] : []); c.lineCap = 'round';
            c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
            if (pass === 0) { c.strokeStyle = 'rgba(40,90,190,0.8)'; c.lineWidth = bw + 3; c.shadowColor = '#7ab8ff'; c.shadowBlur = 12; }
            else { c.strokeStyle = '#bfe6ff'; c.lineWidth = bw * 0.55; c.shadowBlur = 0; }
            c.stroke(); hx = x2; hy = y2;
          }
        }
        c.setLineDash([]); c.shadowBlur = 0;
        // leuchtende Spitze bzw. pochendes Ende
        const puls = 0.5 + 0.5 * Math.sin(time * 5), rr = bw * (o.blau < 1 ? 1.3 : 1.6 + puls);
        const g = c.createRadialGradient(hx, hy, 0, hx, hy, rr * 3); g.addColorStop(0, 'rgba(234,248,255,0.95)'); g.addColorStop(0.35, 'rgba(140,200,255,0.6)'); g.addColorStop(1, 'rgba(90,150,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(hx, hy, rr * 3, 0, 6.283); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(hx, hy, rr * 0.5, 0, 6.283); c.fill();
        if (o.blau < 1) for (let i = 0; i < 4; i++) { const a = time * 7 + i * 1.57, d = rr * (1.6 + Math.sin(time * 9 + i)); c.fillRect(hx + Math.cos(a) * d - 1, hy + Math.sin(a) * d - 1, 2, 2); }
      }
      c.restore();
    } finally { R.ctx = rc; }
    // Zoom: das Pergament wächst vom Tisch aus über das ganze Bild
    const k = o.k, e = k * k * (3 - 2 * k), sx = o.von ? o.von[0] : VIEW_W / 2, sy = o.von ? o.von[1] : VIEW_H / 2;
    const w = 52 + (VIEW_W - 52) * e, h = w * VIEW_H / VIEW_W, x = sx - w / 2 + (VIEW_W / 2 - sx) * e, y = sy - h / 2 + (VIEW_H / 2 - sy) * e;
    c0.fillStyle = 'rgba(10,6,14,' + (0.85 * e).toFixed(3) + ')'; c0.fillRect(0, 0, VIEW_W, VIEW_H);
    c0.globalAlpha = Math.min(1, k * 2.5); c0.drawImage(cv, x, y, w, h); c0.globalAlpha = 1;
  },
  karte(G, time) {
    const c = R.ctx, K = DATA.karte.orte, seen = G.save.besucht, ox = 12, oy = 10;
    c.fillStyle = 'rgba(10,6,14,0.88)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    if (!this.pergament) this.buildPergament();
    c.drawImage(this.pergament, ox, oy);
    R.text(DATA.karte.titel, VIEW_W / 2, 38, { size: 18, weight: 700, serif: true, align: 'center', color: '#4a2a14', shadow: false });
    c.fillStyle = '#7a4a24'; c.fillRect(VIEW_W / 2 - 80, 44, 160, 1);
    R.text(seen.length + ' von ' + Object.keys(K).length + ' Orten', VIEW_W - 40, 34, { size: 10, align: 'right', color: '#6a4a2a', shadow: false, serif: true });
    const known = id => seen.indexOf(id) >= 0;
    // Welche Räume zeigen? Entdeckte und deren direkte Nachbarn (im Nebel)
    const show = {};
    seen.forEach(id => { if (!K[id]) return; show[id] = true; (DATA.maps[id].doors || []).forEach(d => { if (K[d.to]) show[d.to] = true; }); });
    const ids = Object.keys(show);
    // Maßstab: Grundriss des ganzen Schlosses passt ins Pergament
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    Object.keys(K).forEach(id => { const m = DATA.maps[id]; x0 = Math.min(x0, K[id].x); y0 = Math.min(y0, K[id].y); x1 = Math.max(x1, K[id].x + mapW(m)); y1 = Math.max(y1, K[id].y + mapH(m)); });
    const AW = VIEW_W - 60, AH = VIEW_H - 92, sc = Math.max(2, Math.floor(Math.min(AW / (x1 - x0), AH / (y1 - y0))));
    const bx = Math.round((VIEW_W - (x1 - x0) * sc) / 2), by = 52 + Math.round((AH - (y1 - y0) * sc) / 2);
    const gx = (id, x) => bx + (K[id].x - x0 + x) * sc, gy = (id, y) => by + (K[id].y - y0 + y) * sc;
    // Verbindungen: jede Tür mit ihrer Gegentür (Tintenweg)
    const done = {};
    ids.forEach(a => (DATA.maps[a].doors || []).forEach(d => {
      if (!K[d.to] || !show[d.to]) return;
      const key = [a, d.to].sort().join('|'); if (done[key]) return; done[key] = true;
      const back = (DATA.maps[d.to].doors || []).filter(e => e.to === a).sort((u, v) => (Math.abs(u.x - d.tx) + Math.abs(u.y - d.ty)) - (Math.abs(v.x - d.tx) + Math.abs(v.y - d.ty)))[0];
      if (!back) return;
      const ax = gx(a, d.x + 0.5), ay = gy(a, d.y + 0.5), ex = gx(d.to, back.x + 0.5), ey = gy(d.to, back.y + 0.5), beide = known(a) && known(d.to);
      c.strokeStyle = beide ? 'rgba(74,42,20,0.9)' : 'rgba(110,80,50,0.45)'; c.lineWidth = 2; c.setLineDash(beide ? [4, 2] : [2, 3]);
      c.beginPath(); c.moveTo(ax, ay);
      if (Math.abs(ax - ex) > 2 && Math.abs(ay - ey) > 2) c.lineTo(ax, (ay + ey) / 2), c.lineTo(ex, (ay + ey) / 2);
      c.lineTo(ex, ey); c.stroke();
    }));
    c.setLineDash([]); c.lineWidth = 1;
    // Räume
    ids.forEach(id => {
      const m = DATA.maps[id], X = gx(id, 0), Y = gy(id, 0), W = mapW(m) * sc, H = mapH(m) * sc;
      if (!known(id)) {
        c.fillStyle = 'rgba(235,222,196,0.85)'; c.fillRect(X, Y, W, H);
        for (let i = 0; i < 6; i++) { const a = i * 1.05 + time * 0.25; c.fillStyle = 'rgba(250,244,230,0.7)'; c.beginPath(); c.arc(X + W / 2 + Math.cos(a) * W * 0.25, Y + H / 2 + Math.sin(a) * H * 0.2, Math.min(W, H) * 0.28, 0, 6.283); c.fill(); }
        c.strokeStyle = 'rgba(110,80,50,0.5)'; c.setLineDash([3, 3]); c.strokeRect(X + 0.5, Y + 0.5, W - 1, H - 1); c.setLineDash([]);
        R.text('?', X + W / 2, Y + H / 2 + 5, { size: 14, align: 'center', weight: 700, serif: true, color: '#8a6a4a', shadow: false });
        return;
      }
      c.fillStyle = 'rgba(60,36,16,0.3)'; c.fillRect(X + 2, Y + 2, W, H);
      c.drawImage(this.grundrissBild(id, sc), X, Y);
      // Türen golden hervorheben
      (m.doors || []).forEach(d => { const px = gx(id, d.x), py = gy(id, d.y); c.fillStyle = '#ffd36a'; c.fillRect(px, py, sc, sc); c.strokeStyle = '#7a4a10'; c.strokeRect(px - 0.5, py - 0.5, sc + 1, sc + 1); });
    });
    // Namen über den Räumen (nach den Räumen, damit nichts verdeckt)
    ids.filter(known).forEach(id => {
      const m = DATA.maps[id], X = gx(id, 0), Y = gy(id, 0), W = mapW(m) * sc, H = mapH(m) * sc, name = K[id].kurz || m.name;
      const gross = mapW(m) * mapH(m) > 200, size = gross ? 10 : 8;
      c.font = '700 ' + size + 'px ' + R.SERIF; const tw = c.measureText(name).width + 8, ty = Y + H / 2 + 4;
      c.fillStyle = K[id].draussen ? 'rgba(220,232,248,0.92)' : 'rgba(248,236,208,0.92)'; c.fillRect(X + W / 2 - tw / 2, ty - size, tw, size + 4);
      R.text(name, X + W / 2, ty, { size, align: 'center', weight: 700, serif: true, color: '#3a2210', shadow: false });
    });
    // Du bist hier: Charly an ihrer echten Stelle im Raum
    if (K[G.mapId] && G.player) {
      const px = gx(G.mapId, G.player.x + 0.5), py = gy(G.mapId, G.player.y + 0.5), pulse = 0.5 + 0.5 * Math.sin(time * 4);
      c.strokeStyle = 'rgba(200,40,30,' + (0.4 + pulse * 0.5).toFixed(2) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 5 + pulse * 3, 0, 6.283); c.stroke(); c.lineWidth = 1;
      c.fillStyle = '#c8281e'; c.beginPath(); c.arc(px, py, 3, 0, 6.283); c.fill();
      const hx = px + 16, hy = py - 18 + Math.round(Math.sin(time * 3) * 2);
      c.fillStyle = '#9a2a1e'; c.beginPath(); c.moveTo(hx - 8, hy + 7); c.lineTo(hx - 2, hy + 11); c.lineTo(px + 2, py - 2); c.fill();
      c.beginPath(); c.arc(hx, hy, 12, 0, 6.283); c.fill();
      c.fillStyle = '#f8ecd0'; c.beginPath(); c.arc(hx, hy, 10, 0, 6.283); c.fill();
      c.save(); c.beginPath(); c.arc(hx, hy, 9, 0, 6.283); c.clip(); c.drawImage(SPR.get('charly', 'down', 0), hx - 16, hy - 12); c.restore();
    }
    // Legende
    const ly = VIEW_H - 22; c.fillStyle = '#ffd36a'; c.fillRect(150, ly - 7, 6, 6); c.strokeStyle = '#7a4a10'; c.strokeRect(149.5, ly - 7.5, 7, 7);
    R.text('Tür       ┅ Weg zur Gegentür       ● du       ? noch im Nebel', 160, ly, { size: 9, color: '#5a3a1e', shadow: false, serif: true });
  },

  // --- Code-Fenster (HTML, weil Text kopiert/eingefügt werden muss) ---
  codePanel(mode, code, onLoad, onClose) {
    this.closePanel();
    const el = document.createElement('div'); el.id = 'panel';
    const box = document.createElement('div'); box.className = 'box'; el.appendChild(box);
    const h = document.createElement('h2'); h.textContent = mode === 'export' ? 'Spielstand sichern' : 'Spielstand laden'; box.appendChild(h);
    const p = document.createElement('p');
    p.textContent = mode === 'export'
      ? 'Diesen Code kopieren und gut aufheben (z. B. in den Notizen). Damit lässt sich der Spielstand auf einem anderen Gerät oder nach einem Missgeschick wiederherstellen.'
      : 'Gesicherten Code hier einfügen. Der aktuelle Spielstand wird vorher als Sicherung behalten.';
    box.appendChild(p);
    const ta = document.createElement('textarea'); ta.spellcheck = false; ta.autocapitalize = 'off'; ta.autocomplete = 'off';
    if (mode === 'export') { ta.value = code; ta.readOnly = true; }
    box.appendChild(ta);
    const msg = document.createElement('p'); msg.className = 'msg'; box.appendChild(msg);
    const row = document.createElement('div'); row.className = 'row'; box.appendChild(row);
    const btn = (label, fn, main) => { const b = document.createElement('button'); b.textContent = label; if (main) b.className = 'main'; b.addEventListener('click', fn); row.appendChild(b); };
    if (mode === 'export') {
      btn('Kopieren', () => {
        ta.select();
        const ok = () => { msg.textContent = 'Kopiert ✓'; };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(ok, () => { try { document.execCommand('copy'); ok(); } catch (e) { msg.textContent = 'Bitte den Text markieren und kopieren.'; } });
        else { try { document.execCommand('copy'); ok(); } catch (e) { msg.textContent = 'Bitte den Text markieren und kopieren.'; } }
      }, true);
    } else {
      btn('Laden', () => { const r = onLoad(ta.value); if (r) msg.textContent = r; }, true);
    }
    btn('Schließen', () => { this.closePanel(); if (onClose) onClose(); });
    document.body.appendChild(el);
  },
  closePanel() { const el = document.getElementById('panel'); if (el) el.remove(); },
  panelOpen() { return !!document.getElementById('panel'); },
};
