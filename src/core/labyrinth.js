// ===== Kugel-Labyrinth (Astrolabium, Sternbär/Geduld): eine Kugel rollt auf Tastendruck in eine Richtung,
// bis sie gegen eine Wand stößt, in eine versteckte Falle rollt (zurück an den Anfang der Ebene) oder das
// Ziel erreicht. Jede Ebene ist ein Gitter aus Zeichen: # Wand, . Boden, S Start, Z Ziel, F versteckte Falle
// (sieht wie Boden aus). Eingabe wirkt nur, solange die Kugel still steht – sie rollt nie von selbst weiter.
const LAB = { DIRS: { up: { dx: 0, dy: -1 }, down: { dx: 0, dy: 1 }, left: { dx: -1, dy: 0 }, right: { dx: 1, dy: 0 } } };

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

// Rollt die Kugel von pos in Richtung dir, bis Wand (result 'floor', neue Ruheposition), Falle
// ('trap') oder Ziel ('goal'). 'blocked': die Wand steht direkt daneben, die Kugel bewegt sich nicht.
function labRoll(lvl, pos, dir) {
  const d = LAB.DIRS[dir];
  let x = pos.x, y = pos.y;
  for (;;) {
    const nx = x + d.dx, ny = y + d.dy, c = labCellAt(lvl, nx, ny);
    if (c === '#') break;
    x = nx; y = ny;
    if (c === 'Z') return { x, y, result: 'goal' };
    if (c === 'F') return { x, y, result: 'trap' };
  }
  return { x, y, result: (x === pos.x && y === pos.y) ? 'blocked' : 'floor' };
}

const labKey = p => p.x + ',' + p.y;

// Gibt es von Start eine Folge von Richtungen zum Ziel, ohne je eine Falle zu nutzen?
function labLoesbar(lvl) {
  const seen = new Set([labKey(lvl.start)]), q = [lvl.start];
  while (q.length) {
    const pos = q.shift();
    for (const dir of Object.keys(LAB.DIRS)) {
      const r = labRoll(lvl, pos, dir);
      if (r.result === 'goal') return true;
      if (r.result === 'trap' || r.result === 'blocked') continue;
      const k = labKey(r);
      if (!seen.has(k)) { seen.add(k); q.push({ x: r.x, y: r.y }); }
    }
  }
  return false;
}

// Fallen, die von keiner sicher erreichbaren Ruheposition aus angerollt werden können (totes Fallen-Feld).
function labFallenOhneWirkung(lvl) {
  const seen = new Set([labKey(lvl.start)]), q = [lvl.start], reached = new Set();
  while (q.length) {
    const pos = q.shift();
    for (const dir of Object.keys(LAB.DIRS)) {
      const r = labRoll(lvl, pos, dir);
      if (r.result === 'trap') { reached.add(labKey(r)); continue; }
      if (r.result === 'goal' || r.result === 'blocked') continue;
      const k = labKey(r);
      if (!seen.has(k)) { seen.add(k); q.push({ x: r.x, y: r.y }); }
    }
  }
  const tote = [];
  for (let y = 0; y < lvl.h; y++) for (let x = 0; x < lvl.w; x++) {
    if (lvl.rows[y][x] === 'F' && !reached.has(x + ',' + y)) tote.push({ x, y });
  }
  return tote;
}
