// ===== Zwischenszenen mit Kinobalken (Daten: data/szenen.json) =====
// Eine Szene ist eine Liste von Schritten. Jeder Schritt hat genau eine Art:
//   balken: true/false        Kinobalken ein-/ausfahren
//   kamera: [x,y] | null      Kamera schwenkt zu einer Kachel (null = zurück zu Charly)
//   ort: {map, kamera, nacht} | null   andere Karte zeigen, Charly bleibt unsichtbar (Haken)
//   sag: dialogId             Dialog zeigen und warten
//   warte: Sekunden
//   ton: sfx | note: 'C5' | musik: name
//   aktion: {set, unset, join, leave}  wie eine Gesprächs-Aktion (ohne Quest-Fanfare)
//   figur: {char, nach:[x,y], dir, warten}   Figur läuft auf der aktuellen Karte (auch ein Begleiter, wenn keine Figur so heißt)
//   pose: {char, pose}        Haltung eines Begleiters/einer Figur ändern (z. B. 'schlaf', null = normal)
//   spieler: [x,y], dir       Charly läuft (Begleiter folgen)
//   blick: {char|'spieler', dir}
//   blase: {char, text}
//   einblenden / ausblenden: Objekt-id, zeit   (einblenden setzt vorher das Flag "sichtbar", ausblenden nachher "weg")
//   fx: {art, x, y, w, zeit}  Effekte: funken, tropfen, schnee, morgenlicht, frost, flackern, eiswind, schatten (x2,y2,
//                             optional gesicht:true – dann blitzt unter der [Eis-]Krone des vorbeihuschenden Schattens
//                             für einen Moment das Gesicht auf), hauch (Raureif zieht von x,y nach x2,y2),
//                             schrift (text im Raureif), auge (blinzelndes Frostauge an x,y, öffnet und schließt sich einmal),
//                             gesicht (Raureifs Gesicht/Augen blitzen kurz an fester Stelle x,y auf und verblassen
//                             wieder – z. B. unter einer gemalten Krone, die selbst nicht huscht wie bei schatten)
//   gehe: {map, x, y, dir, nurWennWoanders}   Charly wechselt die Karte (mit Abblende)
//   schwarz: {set, unset}     kurz abblenden, dabei Flags ändern
//   tour: 'start'             Führung beginnt
//   lotse: [x,y] | true       ein Lotse aus welt.json "lotsen" (Bedingungen müssen schon erfüllt sein) übernimmt ab x,y die Führung
const SZ = {
  a: null, balken: 0, balkenZiel: 0, kamera: null, fxList: [], schnell: false,
  get laeuft() { return !!this.a; },

  start(id, cb) {
    this.a = { id, steps: DATA.szenen[id], i: 0, wait: null, cb };
    if (/^haken_/.test(id) || (DATA.welt.rueckblicke || {})[id]) G.save.flags['gesehen_' + id] = true;
    this.schnell = false;
    G.mode = 'szene'; G.bubble = null; G.trail = null; G.autoPath = null;
    this.weiter();
  },
  // Führt Schritte aus, bis einer warten muss
  weiter() {
    while (this.a && !this.a.wait) {
      const st = this.a.steps[this.a.i++];
      if (!st) return this.ende();
      this.schnell = false;
      this.schritt(st);
    }
  },
  ende() {
    const a = this.a; this.a = null;
    this.balkenZiel = 0; this.kamera = null; G.autoPath = null;
    if (G.ortAlt) this.ortZurueck();
    G.mode = 'play';
    if (a && a.cb) a.cb(); else G.next();
    G.autoSzenen();
  },
  warten(art, extra) { this.a.wait = Object.assign({ art, t: 0 }, extra || {}); },

  schritt(st) {
    const s = G.save;
    if ('balken' in st) { this.balkenZiel = st.balken ? 1 : 0; this.warten('zeit', { dauer: 0.5 }); }
    else if ('kamera' in st) { this.kamera = st.kamera; this.warten('zeit', { dauer: st.zeit || 1.2 }); }
    else if ('ort' in st) { if (st.ort) this.ortZeigen(st.ort); else this.ortZurueck(); this.warten('zeit', { dauer: 0.3 }); }
    else if (st.sag) { this.warten('dialog'); DLG.show(G.lines(st.sag), () => { if (this.a) { this.a.wait = null; this.weiter(); } }); }
    else if ('warte' in st) this.warten('zeit', { dauer: st.warte });
    else if (st.ton) AU.sfx(st.ton);
    else if (st.note) AU.note(st.note);
    else if (st.musik) AU.playMusic(st.musik);
    else if (st.aktion) G.applyAction(st.aktion, true);
    else if (st.figur) {
      const n = G.npcByChar(st.figur.char), f = n ? null : G.followers.find(e => e.char === st.figur.char);
      if (n) {
        if (st.figur.nach) G.npcWalk(n, st.figur.nach, st.figur.dir);
        else if (st.figur.dir) n.dir = st.figur.dir;
        if (st.figur.warten !== false && st.figur.nach) this.warten('figur', { n, max: 12 });
      } else if (f) {
        // Begleiter (Diego, Mailo …) laufen ohne Charly los
        if (st.figur.nach) G.followerWalk(f, st.figur.nach, st.figur.dir);
        else if (st.figur.dir) f.dir = st.figur.dir;
        if (st.figur.warten !== false && st.figur.nach) this.warten('figur', { n: f, max: 12 });
      }
    }
    else if (st.pose) { const e = G.followers.find(f => f.char === st.pose.char) || G.npcByChar(st.pose.char); if (e) e.pose = st.pose.pose || null; }
    else if (st.spieler) { G.walkPlayer(st.spieler, st.dir); this.warten('spieler', { max: 12 }); }
    else if (st.blick) {
      const e = st.blick.char === 'spieler' ? G.player : (G.followers.find(f => f.char === st.blick.char) || G.npcByChar(st.blick.char));
      if (e) e.dir = st.blick.dir;
    }
    else if (st.blase) {
      const e = (G.hidePlayer ? G.npcByChar(st.blase.char) : null) || G.followers.find(f => f.char === st.blase.char) || G.npcByChar(st.blase.char) || (G.guide && G.guide.char === st.blase.char ? G.guide : null);
      if (e) G.bubble = { e, text: st.blase.text, t0: G.time };
    }
    else if (st.einblenden || st.ausblenden) {
      const id = st.einblenden || st.ausblenden, rein = !!st.einblenden, dauer = st.zeit || 1.5;
      if (rein) s.flags[id + '_da'] = true;
      G.objAlpha[id] = { von: rein ? 0 : 1, nach: rein ? 1 : 0, t0: G.time, dauer };
      this.warten('zeit', { dauer, fertig: () => { delete G.objAlpha[id]; if (!rein) s.flags[id + '_weg'] = true; } });
    }
    else if (st.fx) { this.fxList.push(Object.assign({ t0: G.time, bis: G.time + (st.fx.zeit || 1.5), mid: G.mapId }, st.fx)); if (st.fx.warten) this.warten('zeit', { dauer: st.fx.zeit || 1.5 }); }
    else if (st.gehe) {
      const g = st.gehe;
      if (g.nurWennWoanders && G.mapId === g.map) return;
      G.fade = { t: 0, door: { to: g.map, tx: g.x, ty: g.y, dir: g.dir || 'down' }, done: false };
      this.warten('fade');
    }
    else if (st.schwarz) { G.fade = { t: 0, door: null, done: false, aktion: st.schwarz }; this.warten('fade'); }
    else if (st.tour) G.tourStart();
    else if (st.lotse) G.guideSpawn(Array.isArray(st.lotse) ? { x: st.lotse[0], y: st.lotse[1] } : null);
  },

  update(dt) {
    const a = this.a; if (!a) return;
    if (!DLG.open && (IN.take('a') || IN.take('b'))) this.schnell = true;
    const w = a.wait; if (!w) return;
    const k = this.schnell ? 4 : 1;
    w.t += dt * k;
    let fertig = false;
    if (w.art === 'zeit') fertig = w.t >= w.dauer;
    else if (w.art === 'figur') fertig = (!w.n.path || !w.n.path.length) && !w.n.moving || w.t > w.max;
    else if (w.art === 'spieler') fertig = (!G.autoPath || !G.autoPath.length) && !G.player.moving || w.t > w.max;
    else if (w.art === 'fade') fertig = !G.fade;
    if (fertig) { if (w.fertig) w.fertig(); a.wait = null; this.weiter(); }
  },
  // Wird jedes Bild aufgerufen (auch außerhalb von Szenen): Balken, Effekte
  tick(dt) {
    const sp = this.schnell ? 8 : 2.2;
    this.balken += clamp(this.balkenZiel - this.balken, -dt * sp, dt * sp);
    this.fxList = this.fxList.filter(f => G.time < f.bis);
    this.fxList.forEach(f => {
      if (f.mid !== G.mapId) return;
      const X = f.x * TILE + 16, Y = f.y * TILE + 16, W = (f.w || 1) * TILE;
      if (f.art === 'funken') for (let i = 0; i < 3; i++) R.parts.push({ x: X + (Math.random() - 0.5) * W, y: Y + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 40, life: 0.9, t: 0, col: pickOne(['#ffd36a', '#ff8a2a', '#fff2b0']), mid: G.mapId, big: true });
      if (f.art === 'tropfen' && Math.random() < 0.7) R.parts.push({ x: X - W / 2 + Math.random() * W, y: Y - 20 + Math.random() * 30, vx: 0, vy: 40 + Math.random() * 30, life: 0.8, t: 0, col: '#9ad0ff', mid: G.mapId });
      if (f.art === 'schnee') for (let i = 0; i < 3; i++) R.parts.push({ x: X - W / 2 + Math.random() * W, y: Y + (f.h ? (Math.random() - 0.5) * f.h * TILE : 0), vx: (f.vx || 0) + (Math.random() - 0.5) * 30, vy: (f.vx ? 10 : 30) + Math.random() * 50, life: 2.2, t: 0, col: '#eef4ff', mid: G.mapId, big: Math.random() < 0.4 });
      if (f.art === 'eiswind') for (let i = 0; i < 4; i++) R.parts.push({ x: R.cam.x - 10, y: R.cam.y + Math.random() * VIEW_H, vx: 200 + Math.random() * 160, vy: (Math.random() - 0.3) * 30, life: 3, t: 0, col: pickOne(['#cfe8ff', '#eef8ff', '#9ad0ff']), mid: G.mapId, streak: true });
      if (f.art === 'hauch') { const k = clamp((G.time - f.t0) / (f.bis - f.t0), 0, 1), hx = (f.x + (f.x2 - f.x) * k) * TILE + 16, hy = (f.y + (f.y2 - f.y) * k) * TILE + 16;
        for (let i = 0; i < 3; i++) R.parts.push({ x: hx + (Math.random() - 0.5) * 18, y: hy + (Math.random() - 0.5) * 18, vx: (Math.random() - 0.5) * 12, vy: -6 - Math.random() * 8, life: 1.4, t: 0, col: pickOne(['#cfe8ff', '#eef8ff', '#9ad0ff']), mid: G.mapId, soft: 1 }); }
      if (f.art === 'frost' && Math.random() < 0.5) R.parts.push({ x: X + (Math.random() - 0.5) * W, y: Y + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 6, vy: -4, life: 1.6, t: 0, col: '#cfe8ff', mid: G.mapId, soft: 1 });
    });
  },
  // Overlays über der Welt (unter der Dialogbox)
  draw(time) {
    const c = R.ctx;
    this.fxList.forEach(f => {
      if (f.art !== 'morgenlicht' || f.mid !== G.mapId) return;
      const k = Math.min(1, (time - f.t0) / 1, (f.bis - time) / 1);
      const g = c.createLinearGradient(0, 0, VIEW_W * 0.7, VIEW_H);
      g.addColorStop(0, 'rgba(255,214,140,' + (0.32 * k).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,214,140,0)');
      c.fillStyle = g; c.fillRect(0, 0, VIEW_W, VIEW_H);
    });
    // Schatten mit Eiskrone huscht vorbei (mit Nachzieh-Spur)
    this.fxList.forEach(f => {
      if (f.art !== 'schatten' || f.mid !== G.mapId) return;
      const k = clamp((time - f.t0) / (f.bis - f.t0), 0, 1);
      for (let j = 3; j >= 0; j--) {
        const x2 = f.x2 !== undefined ? f.x2 : f.x, y2 = f.y2 !== undefined ? f.y2 : f.y;
        const kk = clamp(k - j * 0.06, 0, 1), x = (f.x + (x2 - f.x) * kk) * TILE + 16 - R.cam.x, y = (f.y + (y2 - f.y) * kk) * TILE - R.cam.y;
        const dir = Math.abs(x2 - f.x) >= Math.abs(y2 - f.y) ? (x2 > f.x ? 'right' : 'left') : (y2 > f.y ? 'down' : 'up');
        this.schatten(c, x, y, j ? 0.18 / j : 0.85, dir, time);
        // Gesicht unter der Krone: als klar sichtbare glühende Augen gezeichnet (wie beim Frostauge-Effekt),
        // kein Gesicht bei "up" (Rücken zur Kamera).
        if (j === 0 && f.gesicht && dir !== 'up') { this.gesichtAugen(c, x, y, dir); }
      }
    });
    // Schrift im Raureif (Raureifs Stimme): erscheint langsam, eisblau, gesperrt und glimmend
    this.fxList.forEach(f => {
      if (f.art !== 'schrift' || f.mid !== G.mapId) return;
      const a = clamp(Math.min((time - f.t0) / 1.4, (f.bis - time) / 0.8), 0, 1);
      c.globalAlpha = a;
      if (f.grund) {
        // dunkler Frosthauch hinter der Schrift, damit sie auf hellem Boden lesbar bleibt
        const gx = f.x * TILE + 16 - R.cam.x, gy = f.y * TILE + 14 - R.cam.y, rx = f.text.length * (f.size || 20) * 0.52;
        c.save(); c.translate(gx, gy); c.scale(1, (f.size || 20) * 1.5 / rx);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(6,12,30,0.78)'); g.addColorStop(0.7, 'rgba(6,12,30,0.55)'); g.addColorStop(1, 'rgba(6,12,30,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.283); c.fill(); c.restore();
      }
      R.mystisch(f.text, f.x * TILE + 16 - R.cam.x, f.y * TILE + 20 - R.cam.y, { size: f.size || 20, sp: f.sp, align: 'center', time });
      c.globalAlpha = 1;
    });
    // Frostauge unter dem Eis: öffnet sich für einen Lidschlag und schließt sich wieder
    this.fxList.forEach(f => {
      if (f.art !== 'auge' || f.mid !== G.mapId) return;
      const k = clamp((time - f.t0) / (f.bis - f.t0), 0, 1), a = Math.sin(k * Math.PI);
      if (a <= 0.02) return;
      const x = f.x * TILE + 16 - R.cam.x, y = f.y * TILE + 16 - R.cam.y, w = 26, h = Math.max(1, 12 * a);
      c.save(); c.translate(x, y); c.globalAlpha = Math.min(1, a * 1.3);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, w / 2);
      g.addColorStop(0, '#eafcff'); g.addColorStop(0.5, '#8fd8ff'); g.addColorStop(1, 'rgba(40,90,140,0)');
      c.beginPath(); c.ellipse(0, 0, w / 2, h / 2, 0, 0, 6.283);
      c.shadowColor = '#bdeeff'; c.shadowBlur = 10; c.fillStyle = g; c.fill(); c.shadowBlur = 0;
      if (h > 4) { c.fillStyle = '#0a2030'; c.beginPath(); c.ellipse(0, 0, 2.2, h / 2 - 1, 0, 0, 6.283); c.fill(); }
      c.restore();
    });
    // Raureifs Gesicht erscheint kurz an einer festen Stelle (z. B. unter einer gemalten/gezauberten Krone,
    // die selbst nicht huscht wie der Schatten in schatten): zwei glühende Augen blitzen auf und verblassen wieder.
    this.fxList.forEach(f => {
      if (f.art !== 'gesicht' || f.mid !== G.mapId) return;
      const k = clamp((time - f.t0) / (f.bis - f.t0), 0, 1), a = Math.sin(k * Math.PI);
      if (a <= 0.02) return;
      const x = f.x * TILE + 16 - R.cam.x, y = f.y * TILE + 16 - R.cam.y;
      c.globalAlpha = a; this.gesichtAugen(c, x, y - 3, 'down'); c.globalAlpha = 1;
    });
    const h = Math.round(this.balken * 34);
    if (h > 0) { c.fillStyle = '#000'; c.fillRect(0, 0, VIEW_W, h); c.fillRect(0, VIEW_H - h, VIEW_W, h); }
  },

  // Schatten des Winterkönigs: dieselbe Pixelfigur wie Raureif, dunkel eingefärbt, nur die Eiskrone glänzt.
  // Das helle Gesicht unter der Krone (gesicht:true) wird NICHT durch mehr aufgehelltes Sprite erzeugt – die
  // blasse Haut unterscheidet sich bei dieser winzigen, unscharfen Größe kaum vom dunklen Umhang und wirkt nur
  // wie ein größerer Fleck. Stattdessen bleibt die Silhouette immer gleich dunkel, und gesichtAugen() zeichnet
  // zwei klar sichtbare glühende Augen obendrüber – das liest sich auf Anhieb als Gesicht im Dunkeln.
  schattenCache: {},
  schattenBild(dir, fr) {
    const k = dir + fr; if (this.schattenCache[k]) return this.schattenCache[k];
    const src = SPR.get('raureif', dir, fr), cv = mkCanvas(32, 40), g = cv.getContext('2d');
    g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(6,8,20,0.9)'; g.fillRect(0, 0, 32, 40);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(src, 0, 0, 32, 6, 0, 0, 32, 6);   // nur die Eiskrone bleibt hell
    return (this.schattenCache[k] = cv);
  },
  schatten(c, x, y, a, dir, time) {
    const img = this.schattenBild(dir, Math.floor(time * 8) % 2 ? 1 : 2);
    c.globalAlpha = a; c.shadowColor = 'rgba(150,200,255,0.9)'; c.shadowBlur = 4;
    c.drawImage(img, Math.round(x - 16), Math.round(y - 10));
    c.shadowBlur = 0; c.globalAlpha = 1;
  },
  // Zwei (bzw. von der Seite: ein) glühende Augen knapp unter der Krone, in Bildschirm-Pixeln statt
  // Sprite-Pixeln gezeichnet – sonst geht das Gesicht im kleinen, unscharfen Schatten-Sprite optisch unter.
  gesichtAugen(c, x, y, dir) {
    const ey = y + 3, pts = dir === 'down' ? [x - 3.5, x + 2.5] : dir === 'right' ? [x + 4.5] : [x - 5.5];
    c.save(); c.shadowColor = '#eafcff'; c.shadowBlur = 5; c.fillStyle = '#eafcff';
    pts.forEach(ex => { c.beginPath(); c.ellipse(ex, ey, 1.3, 1.3, 0, 0, 6.283); c.fill(); });
    c.restore();
  },
  flackern() { return this.fxList.some(f => f.art === 'flackern' && f.mid === G.mapId); },
  // Haken: andere Karte zeigen, ohne dass Charly dorthin geht
  ortZeigen(o) {
    if (!G.ortAlt) G.ortAlt = { mapId: G.mapId };
    G.mapId = o.map; G.hidePlayer = true; G.nacht = !!o.nacht;
    // Figuren, die in einer früheren Szene hier gelaufen sind, stehen wieder an ihrem Platz (für Rückblicke)
    (DATA.maps[o.map].npcs || []).forEach(n => { if (n.dir0 === undefined) n.dir0 = n.dir; else n.dir = n.dir0; if (n.skript && n.hx !== undefined) { n.x = n.fx = n.hx; n.y = n.fy = n.hy; n.path = []; n.moving = false; n.skript = false; } });
    this.kamera = o.kamera || null; R.camMap = null;
    if (o.musik) AU.playMusic(o.musik);
  },
  ortZurueck() {
    const alt = G.ortAlt; if (!alt) return;
    G.ortAlt = null; G.mapId = alt.mapId; G.hidePlayer = false; G.nacht = false; this.kamera = null; R.camMap = null;
    AU.playMusic(DATA.maps[G.mapId].music);
  },
};
