// ===== Darstellung: Karte, Figuren, Licht, Effekte =====
const R = {
  cv: null, ctx: null, S: 1, bgCache: {}, objCache: {}, light: null, lctx: null, cam: { x: 0, y: 0 }, parts: [],
  FONT: '"Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif',
  SERIF: 'Georgia, "Times New Roman", serif',

  init() {
    this.cv = document.getElementById('c'); this.ctx = this.cv.getContext('2d');
    this.light = mkCanvas(VIEW_W, VIEW_H); this.lctx = this.light.getContext('2d');
    addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    this.resize();
  },
  // Ganzzahlige Skalierung in Geräte-Pixeln; Platz für Steuerung links/rechts (quer) oder unten (hoch)
  resize() {
    const dpr = window.devicePixelRatio || 1, vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    const land = vw >= vh;
    document.body.classList.toggle('hoch', !land);
    const aw = land ? vw - 2 * Math.min(200, Math.max(140, vw * 0.16)) : vw - 8;
    const ah = land ? vh - 16 : vh - 230;
    let S = Math.floor(Math.min(aw * dpr / VIEW_W, ah * dpr / VIEW_H));
    if (S < 1) S = 1;
    this.S = S;
    this.cv.width = VIEW_W * S; this.cv.height = VIEW_H * S;
    this.cv.style.width = (VIEW_W * S / dpr) + 'px'; this.cv.style.height = (VIEW_H * S / dpr) + 'px';
    this.ctx.imageSmoothingEnabled = false;
  },
  begin() { const c = this.ctx; c.setTransform(this.S, 0, 0, this.S, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },

  // --- Hintergrund einer Karte (Kacheln + Teppiche), einmal gemalt ---
  background(mid) {
    if (this.bgCache[mid]) return this.bgCache[mid];
    const m = DATA.maps[mid], w = mapW(m), h = mapH(m), c = mkCanvas(w * TILE, h * TILE), g = c.getContext('2d');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = m.tiles[y][x], t = DATA.tiles[ch], tc = mkCanvas(TILE, TILE);
      const nb = { up: tileChar(m, x, y - 1), down: tileChar(m, x, y + 1), left: tileChar(m, x - 1, y), right: tileChar(m, x + 1, y), x, y };
      (PAINT_TILE[t.paint] || PAINT_TILE.dielen)(Pen(tc.getContext('2d')), srand(x * 977 + y * 131 + 7), nb);
      g.drawImage(tc, x * TILE, y * TILE);
    }
    // weicher Schatten unter Wänden und Galerie
    for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) {
      if (!DATA.tiles[m.tiles[y][x]].solid && DATA.tiles[m.tiles[y - 1][x]].solid) {
        for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(20,8,4,' + (0.32 - i * 0.05) + ')'; g.fillRect(x * TILE, y * TILE + i, TILE, 1); }
      }
    }
    (m.objects || []).forEach(o => { const t = objType(o); if (t.decal && !o.if) g.drawImage(this.objImg(o, 0), o.x * TILE, o.y * TILE - t.up); });
    return (this.bgCache[mid] = c);
  },
  objImg(o, f) {
    const t = objType(o), k = o.type + ':' + (o.seed || 0) + ':' + (o.v || '') + ':' + f;
    if (!this.objCache[k]) {
      const W = t.w * TILE, H = t.h * TILE + t.up, c = mkCanvas(W, H);
      PAINT_OBJ[t.paint](Pen(c.getContext('2d')), f, srand(31 + (o.seed || 1) * 101), W, H, o.v);
      this.objCache[k] = c;
    }
    return this.objCache[k];
  },
  objFrame(o, time) { const t = objType(o); return t.frames ? Math.floor(time * (t.fps || 4) + o.x * 0.7) % t.frames : 0; },

  camera(px, py, m, focus, mid) {
    const mw = mapW(m) * TILE, mh = mapH(m) * TILE;
    const fx = focus ? focus[0] * TILE : px, fy = focus ? focus[1] * TILE : py;
    const tx = mw <= VIEW_W ? -(VIEW_W - mw) / 2 : clamp(fx + 16 - VIEW_W / 2, 0, mw - VIEW_W);
    const ty = mh <= VIEW_H ? -(VIEW_H - mh) / 2 : clamp(fy + 16 - VIEW_H / 2, 0, mh - VIEW_H);
    // Bei Kartenwechsel springen, sonst bei Vorführungen sanft schwenken
    const k = typeof SZ !== 'undefined' && SZ.schnell ? 0.3 : (typeof SZ !== 'undefined' && SZ.laeuft ? 0.05 : 0.08);
    if (this.camMap !== mid || (!focus && !this.camPan)) { this.camF = { x: tx, y: ty }; }
    else { this.camF.x += (tx - this.camF.x) * k; this.camF.y += (ty - this.camF.y) * k; }
    this.camPan = !!focus || (this.camPan && (Math.abs(tx - this.camF.x) > 1 || Math.abs(ty - this.camF.y) > 1));
    this.camMap = mid;
    this.cam.x = Math.round(this.camF.x); this.cam.y = Math.round(this.camF.y);
  },

  // --- Welt zeichnen ---
  world(G, time) {
    const c = this.ctx, m = DATA.maps[G.mapId], ctx = G.ctx(), cam = this.cam;
    const pp = G.renderPos(G.player);
    this.camera(pp.x, pp.y, m, SZ.kamera || (G.demo ? DATA.puzzles[G.demo.id].focus : null), G.mapId);
    c.fillStyle = '#0c0810'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.drawImage(this.background(G.mapId), -cam.x, -cam.y);
    const objs = visibleObjs(m, ctx);
    // Objekt zeichnen, bei Szenen ggf. halb durchsichtig (Ein-/Ausblenden)
    const draw = (o, f) => {
      const t = objType(o), A = o.id && G.objAlpha[o.id];
      if (A) c.globalAlpha = clamp(A.von + (A.nach - A.von) * Math.min(1, (time - A.t0) / A.dauer), 0, 1);
      c.drawImage(this.objImg(o, f), o.x * TILE - cam.x, o.y * TILE - t.up - cam.y);
      c.globalAlpha = 1;
    };
    objs.forEach(o => { const t = objType(o); if (t.decal && o.if) draw(o, 0); });
    objs.forEach(o => { const t = objType(o); if (t.wall) draw(o, this.objFrame(o, time)); });
    this.paws(G, time);
    // Figuren und Möbel nach Tiefe sortiert
    const list = [];
    objs.forEach(o => { const t = objType(o); if (!t.wall && !t.decal && !t.overlay) list.push({ y: (o.y + t.h) * TILE, d: () => draw(o, this.objFrame(o, time)) }); });
    visibleNpcs(m, ctx).forEach(n => {
      const np = n.fx !== undefined ? G.renderPos(n) : { x: n.x * TILE, y: n.y * TILE };
      const fr = n.moving ? G.walkFrame(n) : (n.anim ? Math.floor(time * 2 + n.x) % 2 : 0);
      list.push({ y: np.y + TILE + 0.5, d: () => this.actor(n.char, np.x, np.y - (n.lift || 0), n.dir, fr, n.pose, time, n.lift) });
    });
    if (G.guide && !G.guide.weg) { const g = G.guide, p = G.renderPos(g); list.push({ y: p.y + TILE + 0.45, d: () => this.actor(g.char, p.x, p.y, g.dir, G.walkFrame(g), null, time) }); }
    if (!G.hidePlayer) {
      G.followers.forEach(f => { const p = G.renderPos(f); list.push({ y: p.y + TILE + 0.4, d: () => this.actor(f.char, p.x, p.y, f.dir, G.walkFrame(f), f.pose, time) }); });
      list.push({ y: pp.y + TILE + 0.6, d: () => this.actor('charly', pp.x, pp.y, G.player.dir, G.walkFrame(G.player), null, time) });
    }
    list.sort((a, b) => a.y - b.y).forEach(e => e.d());
    // Goldenes „!“ über Figuren, die etwas für eine Aufgabe haben; Dinge, die man für eine Aufgabe braucht, funkeln
    if (G.mode === 'play' && !G.hidePlayer) {
      const offen = G.offeneSchritte();
      objs.forEach(o => { if (o.talk && G.hatAufgabe(o, offen)) { const t = objType(o); this.funkeln({ x: o.x + (t.w - 1) / 2, y: o.y - Math.min(1, t.up / 32) * 0.6 }, time, 0.9); } });
      visibleNpcs(m, ctx).forEach(n => {
        if (!n.talk || !G.hatAufgabe(n, offen)) return;
        const np = n.fx !== undefined ? G.renderPos(n) : { x: n.x * TILE, y: n.y * TILE };
        const x = Math.round(np.x + 16 - cam.x), y = Math.round(np.y - 22 - cam.y + Math.sin(time * 4 + n.x) * 2);
        const p = Pen(c);
        p.circ(x, y + 5, 8, '#5a3a10'); p.circ(x, y + 5, 7, '#ffd36a'); p.circ(x - 1, y + 4, 5, '#ffe28a');
        p.r(x - 1, y, 3, 7, '#5a3a10'); p.r(x - 1, y + 8, 3, 2, '#5a3a10');
      });
    }
    objs.forEach(o => { const t = objType(o); if (t.overlay) draw(o, this.objFrame(o, time)); });
    // Rätsel-Vorführung: das gerade klingende Objekt leuchtet
    objs.forEach(o => {
      if (!G.demoVal(o) && !G.flashVal(o)) return;
      const t = objType(o), x = o.x * TILE + t.w * 16 - cam.x, y = o.y * TILE - t.up / 2 - cam.y;
      const g = c.createRadialGradient(x, y, 0, x, y, 34); g.addColorStop(0, 'rgba(255,230,140,0.75)'); g.addColorStop(1, 'rgba(255,230,140,0)');
      c.fillStyle = g; c.fillRect(x - 34, y - 34, 68, 68);
    });
    this.particles(G, m, objs, time);
    this.lights(G, m, objs, pp, time);
    // Leuchtende Objekte (z. B. Raureif-Hand) über der Dunkelheit noch einmal zeichnen
    objs.forEach(o => { if (o.leuchtet) draw(o, this.objFrame(o, time)); });
    // Blauer Schnee leuchtet über der Dunkelheit (sonst verschluckt ihn die Nacht)
    this.parts.forEach(p => { if (!p.blau || p.mid !== G.mapId) return; const x = Math.round(p.x - this.cam.x), y = Math.round(p.y - this.cam.y); c.globalAlpha = (1 - p.t / p.life) * 0.35; c.fillStyle = '#6aa8ff'; c.fillRect(x - 1, y - 1, p.big ? 4 : 3, p.big ? 4 : 3); c.globalAlpha = (1 - p.t / p.life) * 0.95; c.fillStyle = p.col; c.fillRect(x, y, p.big ? 2 : 1, p.big ? 2 : 1); });
    // Eisschauer leuchten über der Dunkelheit
    this.parts.forEach(p => { if (!p.streak) return; c.globalAlpha = (1 - p.t / p.life) * 0.85; c.fillStyle = p.col; c.fillRect(Math.round(p.x - this.cam.x), Math.round(p.y - this.cam.y), 7, 1); c.fillRect(Math.round(p.x - this.cam.x) + 7, Math.round(p.y - this.cam.y), 3, 1); });
    c.globalAlpha = 1;
    this.bubble(G, time);
  },
  // Kleine Sprechblase über einer Figur
  bubble(G, time) {
    const b = G.bubble; if (!b || DLG.open) return;
    const c = this.ctx, p = b.e.fx !== undefined ? G.renderPos(b.e) : { x: b.e.x * TILE, y: b.e.y * TILE };
    const age = time - b.t0, a = Math.min(1, age * 5, (3.2 - age) * 3);
    c.font = '600 9px ' + this.FONT; const w = Math.ceil(c.measureText(b.text).width) + 10;
    const x = Math.round(clamp(p.x + 16 - this.cam.x - w / 2, 2, VIEW_W - w - 2)), y = Math.round(p.y - this.cam.y - 30);
    c.globalAlpha = Math.max(0, a);
    c.fillStyle = 'rgba(250,244,230,0.95)'; c.fillRect(x, y, w, 14); c.fillRect(x + w / 2 - 2, y + 14, 4, 3);
    c.fillStyle = 'rgba(60,40,30,0.6)'; c.fillRect(x, y + 14, w, 1);
    c.fillStyle = '#3a2a1e'; c.textAlign = 'left'; c.fillText(b.text, x + 5, y + 10);
    c.globalAlpha = 1;
  },
  actor(key, x, y, dir, fr, pose, time, lift) {
    const c = this.ctx, cx = x - this.cam.x, cy = y - this.cam.y;
    // Im tiefen Schnee versinken die Figuren bis zur Hälfte
    const m = typeof G !== 'undefined' && G.mapId ? DATA.maps[G.mapId] : null;
    const tief = !lift && m && (DATA.tiles[tileChar(m, Math.round(x / TILE), Math.round(y / TILE))] || {}).kampf;
    c.fillStyle = 'rgba(20,8,4,0.28)';
    if (!lift && !tief) { c.beginPath(); c.ellipse(cx + 16, cy + 29, key === 'diego' ? 11 : 9, 3, 0, 0, 6.283); c.fill(); }
    const img = ANIMALS[key] ? SPR.get(key, dir, fr, pose) : SPR.get(key, dir, fr), top = ANIMALS[key] ? cy - 2 : cy - 10;
    if (tief) {
      const cut = ANIMALS[key] ? cy + 21 : cy + 19;
      c.save(); c.beginPath(); c.rect(cx - 4, top - 4, 40, cut - top + 4); c.clip();
      c.drawImage(img, cx, top); c.restore();
      // Schneewall um die Figur
      const wob = Math.round(Math.sin(time * 6 + x) * 1);
      c.fillStyle = '#8ea4c8'; c.beginPath(); c.ellipse(cx + 16, cut + 3, 15, 5, 0, 0, 6.283); c.fill();
      c.fillStyle = '#eef4ff'; c.beginPath(); c.ellipse(cx + 16, cut + 1, 14, 4, 0, 0, 6.283); c.fill();
      c.fillStyle = '#ffffff'; c.fillRect(cx + 6 + wob, cut - 2, 5, 2); c.fillRect(cx + 20 - wob, cut - 1, 6, 2);
    } else c.drawImage(img, cx, top);
    if (ANIMALS[key] && pose === 'schlaf') this.zzz(cx + 22, cy - 6, time);
  },
  zzz(x, y, time) {
    const c = this.ctx, k = (time * 0.8) % 1;
    c.globalAlpha = 1 - k; c.fillStyle = '#f4ead8'; c.font = '700 8px ' + this.FONT; c.fillText('z', x + k * 6, y - k * 10);
    c.globalAlpha = Math.max(0, 0.8 - k); c.font = '700 6px ' + this.FONT; c.fillText('z', x + 6 + k * 4, y - 8 - k * 8); c.globalAlpha = 1;
  },

  // Goldene Pfotenspur von Diegos Schnüffeln
  paws(G, time) {
    const c = this.ctx, tr = G.trail;
    if (tr) {
      const age = time - tr.t0, life = tr.spuren ? 12 : 7;
      if (age > life) G.trail = null;
      else {
        const fade = age > life - 1.5 ? (life - age) / 1.5 : 1;
        (tr.spuren || [tr]).forEach(sp => sp.pts.forEach((pt, i) => {
          const show = age - i * 0.09; if (show < 0 || i === 0) return;
          const a = Math.min(1, show * 3) * fade, side = i % 2 ? 5 : -5;
          const prev = sp.pts[i - 1], vert = prev.x === pt.x;
          const x = pt.x * TILE + 16 - this.cam.x + (vert ? side : 0), y = pt.y * TILE + 18 - this.cam.y + (vert ? 0 : side);
          c.globalAlpha = a * 0.35; c.fillStyle = '#ffd36a'; c.beginPath(); c.arc(x, y, 7, 0, 6.283); c.fill();
          c.globalAlpha = a; c.fillStyle = '#ffd36a';
          c.fillRect(x - 2, y - 1, 5, 4); c.fillRect(x - 3, y - 4, 2, 2); c.fillRect(x - 1, y - 5, 2, 2); c.fillRect(x + 1, y - 5, 2, 2); c.fillRect(x + 3, y - 4, 2, 2);
          c.fillStyle = '#fff6c8'; c.fillRect(x - 1, y, 2, 1);
        }));
        if (!tr.spuren && tr.target) this.funkeln(tr.target, time, fade);
      }
    }
    // Aufgedeckte Fundstellen funkeln, bis Charly sie gefunden hat
    const m = DATA.maps[G.mapId], ctx = G.ctx();
    (m.secrets || []).forEach(s => { if ((G.revealed[s.id] || s.offen) && condsOk(s.if, ctx) && !(s.count !== false && G.save.secrets.indexOf(s.id) >= 0)) this.funkeln(s, time, 1); });
    c.globalAlpha = 1;
  },
  funkeln(t, time, a) {
    const c = this.ctx, x = t.x * TILE + 16 - this.cam.x, y = t.y * TILE + 14 - this.cam.y, s = 4 + Math.sin(time * 8) * 2;
    c.globalAlpha = a; c.fillStyle = '#fff2b0';
    c.fillRect(x - s, y, s * 2 + 1, 1); c.fillRect(x, y - s, 1, s * 2 + 1); c.fillRect(x - 1, y - 1, 3, 3);
    c.globalAlpha = a * 0.3; c.beginPath(); c.arc(x, y, 10, 0, 6.283); c.fill(); c.globalAlpha = 1;
  },

  particles(G, m, objs, time) {
    const c = this.ctx, kind = (m.ambient || {}).particles;
    if (kind === 'funken') objs.forEach(o => {
      if (o.type !== 'kamin' || Math.random() > 0.12) return;
      this.parts.push({ x: o.x * TILE + 36 + Math.random() * 24, y: o.y * TILE + 60, vx: (Math.random() - 0.5) * 8, vy: -18 - Math.random() * 14, life: 1.2 + Math.random(), t: 0, col: Math.random() < 0.5 ? '#ffd36a' : '#ff8a2a', mid: G.mapId });
    });
    // Ab Haken 18 fällt draußen blauer Schnee (Raureifs Winter rückt näher)
    // Seit Raureif die Krone abgelegt hat (Q23), ist der Schnee golden
    const gold = !!(G.save && G.save.flags.goldschnee), blau = !gold && !!(G.save && G.save.flags.blauschnee), bunt = gold ? 'gold' : blau ? 'blau' : '';
    const farbe = () => gold ? pickOne(['#ffb82a', '#ffcf5a', '#ffe9a0']) : blau ? (Math.random() < 0.6 ? '#9cc8ff' : '#cfe4ff') : '#eef4ff';
    // Bunter Schnee ist sofort überall im Bild, nicht erst von oben
    if (kind === 'schnee' && bunt && !this.parts.some(p => p.mid === G.mapId && p.bunt === bunt)) for (let i = 0; i < 160; i++) this.parts.push({ x: this.cam.x + Math.random() * (VIEW_W + 60) - 30, y: this.cam.y + Math.random() * VIEW_H, vx: -3 + Math.random() * 6, vy: 26 + Math.random() * 22, life: 6 + Math.random() * 6, t: Math.random() * 3, col: farbe(), mid: G.mapId, big: Math.random() < 0.4, bunt });
    if (kind === 'schnee') for (let i = 0; i < (bunt ? 4 : 2); i++) if (Math.random() < 0.6) this.parts.push({ bunt, x: this.cam.x + Math.random() * (VIEW_W + 60) - 30, y: this.cam.y - 4, vx: -3 + Math.random() * 6, vy: 30 + Math.random() * 22, life: 12, t: 0, col: farbe(), mid: G.mapId, big: Math.random() < 0.3 });
    if (G.frostnacht() && Math.random() < 0.18) this.parts.push({ x: this.cam.x + Math.random() * VIEW_W, y: this.cam.y + Math.random() * VIEW_H * 0.6, vx: (Math.random() - 0.5) * 6, vy: 4 + Math.random() * 6, life: 3.5, t: 0, col: Math.random() < 0.5 ? '#cfeaff' : '#eef8ff', mid: G.mapId, soft: 1 });
    if (kind === 'staub' && Math.random() < 0.06) this.parts.push({ x: this.cam.x + Math.random() * VIEW_W, y: this.cam.y + Math.random() * VIEW_H, vx: (Math.random() - 0.5) * 4, vy: -2 - Math.random() * 3, life: 4, t: 0, col: '#d8d0e8', mid: G.mapId, soft: 1 });
    const dt = 1 / 60;
    this.parts = this.parts.filter(p => (p.t += dt) < p.life && p.mid === G.mapId);
    this.parts.forEach(p => {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx += (Math.random() - 0.5) * 2;
      c.globalAlpha = (1 - p.t / p.life) * (p.soft ? 0.5 : 1); c.fillStyle = p.col;
      if (p.streak) return;
      const gr = p.bunt === 'gold' ? (p.big ? 3 : 2) : p.big ? 2 : 1;
      if (gr === 3) { const a = c.globalAlpha; c.globalAlpha = a * 0.35; c.fillRect(Math.round(p.x - this.cam.x) - 2, Math.round(p.y - this.cam.y) - 2, 7, 7); c.globalAlpha = a; }
      c.fillRect(Math.round(p.x - this.cam.x), Math.round(p.y - this.cam.y), gr, gr);
    });
    c.globalAlpha = 1;
  },

  // Dunkelheit mit ausgesparten Lichtern, dazu warmes Leuchten
  lights(G, m, objs, pp, time) {
    // Abend/Nacht auf einer Karte nur unter Bedingungen (z. B. Spiegelsee am Abend von Q19): "ambientNacht" in der Karte
    const an = m.ambientNacht && G.save && condsOk(m.ambientNacht.if, G.ctx()) ? m.ambientNacht : null;
    const amb = an || m.ambient || {}, L = this.lctx, c = this.ctx;
    const srcs = [];
    objs.forEach(o => {
      const t = objType(o); if (!t.light) return;
      let fl = t.light.flicker ? 1 + Math.sin(time * 9 + o.x) * 0.04 + Math.sin(time * 23 + o.y) * 0.03 : 1;
      // Unheimliche Szene: Lichter zucken, gehen kurz fast aus
      const aus = SZ.lichtAus(o, time); if (aus <= 0.02) return; fl *= aus;
      if (SZ.flackern()) { const n = Math.sin(time * 13 + o.x * 7) * Math.sin(time * 5.3 + o.y * 3); fl *= n > 0.75 ? 0.15 : 0.6 + 0.4 * Math.abs(Math.sin(time * 17 + o.x)); }
      // Variante mit eigenem Licht (z. B. gefrorener Tee leuchtet eisblau)
      const li = (t.lightV && t.lightV[o.v]) || t.light;
      srcs.push({ x: o.x * TILE + li.x - this.cam.x, y: o.y * TILE - t.up + li.y - this.cam.y + t.up, r: li.r * fl, col: li.col, stark: li.stark });
    });
    const fin = G.finsternis();
    if (fin) {
      // Klirrs Finsternis: nur Charlys Lichtkegel (mit Luxa größer, leicht in Blickrichtung) und blaue Kaminglut
      const blau = srcs.filter((q, i) => /kamin/.test(objs.filter(o => objType(o).light)[i].type)).map(q => Object.assign(q, { r: q.r * 0.5 }));
      srcs.length = 0; blau.forEach(q => srcs.push(q));
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[(G.player && G.player.dir) || 'down'] || [0, 0], luxa = !!G.save.flags[fin.licht];
      if (!G.hidePlayer) srcs.push({ x: pp.x + 16 + d[0] * 10 - this.cam.x, y: pp.y + 12 + d[1] * 10 - this.cam.y, r: (luxa ? 74 : 24) * (1 + Math.sin(time * 7) * 0.03), col: luxa ? '255,240,200' : '160,170,200' });
    } else if (!G.hidePlayer) srcs.push({ x: pp.x + 16 - this.cam.x, y: pp.y + 12 - this.cam.y, r: 70, col: '255,220,180', soft: true });
    L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, VIEW_W, VIEW_H);
    if (G.nacht) srcs.forEach(q => { if (!q.stark) q.r *= 0.62; });
    const frost = !fin && !G.nacht && G.frostnacht();
    // Frostnacht: alle Lichter schrumpfen, Kälte frisst die Wärme
    if (frost) srcs.forEach(q => { if (!q.soft) q.r *= 0.6; });
    L.fillStyle = fin ? 'rgba(1,2,8,0.97)' : G.nacht ? 'rgba(4,6,24,0.9)' : frost ? 'rgba(8,16,44,' + Math.max(0.74, amb.dark || 0.4) + ')' : 'rgba(' + (amb.tint || '20,10,30') + ',' + (amb.dark || 0.4) + ')'; L.fillRect(0, 0, VIEW_W, VIEW_H);
    L.globalCompositeOperation = 'destination-out';
    srcs.forEach(s => {
      const g = L.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      g.addColorStop(0, s.soft ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      L.fillStyle = g; L.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    });
    c.drawImage(this.light, 0, 0);
    c.globalCompositeOperation = 'lighter';
    srcs.forEach(s => {
      if (s.soft) return;
      const g = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 0.8);
      g.addColorStop(0, 'rgba(' + s.col + ',' + (s.stark ? 0.55 + 0.12 * Math.sin(time * 3) : 0.16) + ')'); g.addColorStop(1, 'rgba(' + s.col + ',0)');
      c.fillStyle = g; c.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    });
    c.globalCompositeOperation = 'source-over';
  },

  // --- Text ---
  text(str, x, y, o) {
    o = o || {}; const c = this.ctx;
    c.font = (o.italic ? 'italic ' : '') + (o.weight || 600) + ' ' + (o.size || 13) + 'px ' + (o.serif ? this.SERIF : this.FONT);
    c.textAlign = o.align || 'left'; c.textBaseline = 'alphabetic';
    if (o.shadow !== false) { c.fillStyle = o.shadowCol || 'rgba(0,0,0,0.6)'; c.fillText(str, x + 1, y + 1); }
    c.fillStyle = o.color || '#f4ead8'; c.fillText(str, x, y);
    c.textAlign = 'left';
  },
  // Raureifs Schrift: aufrecht, weit gesperrt, jeder Buchstabe glimmt und atmet leicht
  // Breite einer Raureif-Schrift (für Umbruch und Einpassen ins Bild)
  mystischBreite(str, size, sp) {
    const c = this.ctx; size = size || 18; c.font = '300 ' + size + 'px ' + this.SERIF;
    const chars = [...str.toUpperCase()];
    return chars.reduce((a, ch) => a + c.measureText(ch).width, 0) + size * (sp || 0.55) * (chars.length - 1);
  },
  mystisch(str, x, y, o) {
    o = o || {}; const c = this.ctx, size = o.size || 18, sp = size * (o.sp || 0.55), t = o.time || 0;
    str = str.toUpperCase();
    c.font = '300 ' + size + 'px ' + this.SERIF; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    const chars = [...str], ws = chars.map(ch => c.measureText(ch).width), total = ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
    let cx = o.align === 'center' ? x - total / 2 : x;
    const a0 = c.globalAlpha;
    chars.forEach((ch, i) => {
      const fl = 0.75 + 0.25 * Math.sin(t * 2.3 + i * 1.7), dy = Math.sin(t * 1.4 + i * 0.9) * 0.8;
      c.globalAlpha = a0 * fl;
      c.shadowColor = 'rgba(90,170,255,0.95)'; c.shadowBlur = size * 0.6;
      c.fillStyle = '#b8dcff'; c.fillText(ch, cx, y + dy);
      c.shadowBlur = 0; c.fillStyle = '#eef8ff'; c.fillText(ch, cx, y + dy);
      // Frostfunkeln: kleine Kreuze wandern über die Buchstaben
      if (((t * 3 + i * 5) | 0) % 6 === 0) { const fx = Math.round(cx + ws[i] * 0.7), fy = Math.round(y - size * 0.75 + dy); c.fillStyle = '#ffffff'; c.fillRect(fx, fy - 2, 1, 5); c.fillRect(fx - 2, fy, 5, 1); }
      cx += ws[i] + sp;
    });
    c.globalAlpha = a0; c.shadowBlur = 0;
  },
  wrap(str, maxW, size, weight) {
    const c = this.ctx; c.font = (weight || 500) + ' ' + size + 'px ' + this.FONT;
    const words = str.split(' '), lines = []; let cur = '';
    words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    return lines;
  },
  panel(x, y, w, h, alpha) {
    const c = this.ctx;
    c.fillStyle = 'rgba(28,18,30,' + (alpha || 0.94) + ')'; c.fillRect(x, y, w, h);
    c.fillStyle = '#e09a2c'; c.fillRect(x, y, w, 2); c.fillRect(x, y + h - 2, w, 2); c.fillRect(x, y, 2, h); c.fillRect(x + w - 2, y, 2, h);
    c.fillStyle = '#4f6b2a'; c.fillRect(x + 3, y + 3, w - 6, 1); c.fillRect(x + 3, y + h - 4, w - 6, 1);
    c.fillStyle = '#ffd36a'; [[x, y], [x + w - 4, y], [x, y + h - 4], [x + w - 4, y + h - 4]].forEach(([a, b]) => c.fillRect(a, b, 4, 4));
  },
};
