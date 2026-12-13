// ===== Kugelbahn (Astrolabium, Sternbär/Geduld): Die Kugel rollt nach dem ersten Tastendruck ständig weiter,
// Feld für Feld. Das Steuerkreuz lenkt: Eine neue Richtung gilt ab dem nächsten Feld (vorgemerkt, höchstens
// zwei Richtungen), die Gegenrichtung kehrt sofort um. Wer neben die Bahn rollt, fällt hinunter; wer in ein
// Loch rollt, fällt hinein – beides heißt: diese Ebene von vorn. Gitter-Zeichen: # Abgrund (neben der Bahn),
// . Bahn, S Start, Z Ziel, O Loch (sichtbar, muss umfahren werden).
const LAB = { DIRS: { up: { dx: 0, dy: -1 }, down: { dx: 0, dy: 1 }, left: { dx: -1, dy: 0 }, right: { dx: 1, dy: 0 } },
  GEGEN: { up: 'down', down: 'up', left: 'right', right: 'left' } };

function labParse(rows) {
  const h = rows.length, w = (rows[0] || '').length;
  let start = null, goal = null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = rows[y][x];
    if (c === 'S') start = { x, y };
    if (c === 'Z') goal = { x, y };
  }
  return { rows, w, h, start, goal };
}

function labCellAt(lvl, x, y) {
  if (x < 0 || y < 0 || y >= lvl.h || x >= lvl.w) return '#';
  return lvl.rows[y][x];
}

// Was passiert, wenn die Kugel auf Feld (x,y) ankommt: 'bahn' (weiterrollen), 'ab' (neben die Bahn gefallen),
// 'loch' (ins Loch gefallen) oder 'ziel'.
function labFeld(lvl, x, y) {
  const c = labCellAt(lvl, x, y);
  return c === '#' ? 'ab' : c === 'O' ? 'loch' : c === 'Z' ? 'ziel' : 'bahn';
}

// Ein Schritt der Kugel: vom Feld pos ein Feld in Richtung dir
function labSchritt(lvl, pos, dir) {
  const d = LAB.DIRS[dir], x = pos.x + d.dx, y = pos.y + d.dy;
  return { x, y, result: labFeld(lvl, x, y) };
}

const labKey = p => p.x + ',' + p.y;

// Kürzester sicherer Weg (Liste von Feldern) von Start zum Ziel, oder null. Da man auf jedem Feld abbiegen
// kann, ist eine Ebene genau dann lösbar, wenn ein solcher Weg über Bahnfelder existiert.
function labWeg(lvl) {
  const prev = new Map([[labKey(lvl.start), null]]), q = [lvl.start];
  while (q.length) {
    const pos = q.shift();
    if (pos.x === lvl.goal.x && pos.y === lvl.goal.y) {
      const weg = []; for (let p = pos; p; p = prev.get(labKey(p))) weg.unshift(p);
      return weg;
    }
    for (const dir of Object.keys(LAB.DIRS)) {
      const r = labSchritt(lvl, pos, dir);
      if (r.result !== 'bahn' && r.result !== 'ziel') continue;
      const k = labKey(r);
      if (!prev.has(k)) { prev.set(k, pos); q.push({ x: r.x, y: r.y }); }
    }
  }
  return null;
}
function labLoesbar(lvl) { return !!labWeg(lvl); }

// Weg als Richtungsfolge (für Tests): ['right','right','down',…]
function labRichtungen(weg) {
  const out = [];
  for (let i = 1; i < weg.length; i++) {
    const dx = weg[i].x - weg[i - 1].x, dy = weg[i].y - weg[i - 1].y;
    out.push(dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up');
  }
  return out;
}

// Löcher, die nicht an ein erreichbares Bahnfeld grenzen (sinnlose Deko statt Hindernis)
function labLoecherOhneWirkung(lvl) {
  const seen = new Set([labKey(lvl.start)]), q = [lvl.start];
  while (q.length) {
    const pos = q.shift();
    for (const dir of Object.keys(LAB.DIRS)) {
      const r = labSchritt(lvl, pos, dir);
      if (r.result !== 'bahn') continue;
      const k = labKey(r);
      if (!seen.has(k)) { seen.add(k); q.push({ x: r.x, y: r.y }); }
    }
  }
  const tote = [];
  for (let y = 0; y < lvl.h; y++) for (let x = 0; x < lvl.w; x++) {
    if (lvl.rows[y][x] !== 'O') continue;
    if (!Object.values(LAB.DIRS).some(d => seen.has((x + d.dx) + ',' + (y + d.dy)))) tote.push({ x, y });
  }
  return tote;
}
