// Turns the measured colours of all sides into the real sticker colours.
// It does not use fixed limits: it compares all stickers of the puzzle with each other, and every colour must come out equally often.
(function (Scope) {
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, cube = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  // Lab: numbers that are close when two colours look alike. Light and shadow count less than the colour itself
  function lab(rgb) {
    const r = lin(rgb[0]), g = lin(rgb[1]), b = lin(rgb[2]), x = cube((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = cube(0.2126 * r + 0.7152 * g + 0.0722 * b), z = cube((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  const far = (a, b) => { const l = (a[0] - b[0]) * 0.45, p = a[1] - b[1], q = a[2] - b[2]; return Math.sqrt(l * l + p * p + q * q); };
  // how stickers usually look in front of a camera (not the bright colours of the screen)
  const LOOK = { white: [205, 208, 210], yellow: [205, 205, 45], green: [30, 150, 80], blue: [25, 80, 175], orange: [230, 110, 35], red: [180, 30, 40], purple: [120, 60, 170], darkblue: [25, 50, 140], darkgreen: [10, 90, 50], pink: [235, 130, 175], cyan: [60, 175, 205], lime: [130, 200, 50], cream: [235, 225, 165], silver: [135, 140, 148] };
  const lookLab = {}; for (const c in LOOK) lookLab[c] = lab(LOOK[c]);
  // light and shadow change the strength of a colour, but nearly not its direction: so the direction counts too
  function unlike(a, b) {
    const ca = Math.hypot(a[1], a[2]), cb = Math.hypot(b[1], b[2]); let d = far(a, b);
    if (ca > 18 && cb > 18) { let t = Math.abs(Math.atan2(a[2], a[1]) - Math.atan2(b[2], b[1])); if (t > Math.PI) t = 2 * Math.PI - t; d = d * 0.55 + t * 62; }
    return d;
  }
  // the most likely colour of one sticker. known = { colour: rgb } of middles that were seen before
  function guess(rgb, allowed, known) { const v = lab(rgb); let best = allowed[0], d = 1e9, second = 1e9; for (const c of allowed) { const w = unlike(v, known && known[c] ? lab(known[c]) : lookLab[c]); if (w < d) { second = d; d = w; best = c; } else if (w < second) second = w; } return { colour: best, far: d, sure: second - d }; }

  // every group gets the same number of stickers. cost[sticker][group]
  function share(cost, groups, each, fixed) {
    const n = cost.length, own = new Array(n).fill(-1), left = new Array(groups).fill(each); fixed.forEach((g, i) => { if (g >= 0) { own[i] = g; left[g]--; } });
    const order = []; for (let i = 0; i < n; i++) if (own[i] < 0) { const s = cost[i].slice().sort((a, b) => a - b); order.push([i, s[1] - s[0]]); } order.sort((a, b) => b[1] - a[1]);
    for (const [i] of order) { let g = -1; for (let k = 0; k < groups; k++) if (left[k] > 0 && (g < 0 || cost[i][k] < cost[i][g])) g = k; own[i] = g; left[g]--; }
    // swap two stickers, or move three in a ring, as long as this makes the whole picture better
    for (let round = 0, again = true; again && round < 60; round++) {
      again = false; const best = Array.from({ length: groups }, () => Array.from({ length: groups }, () => [1e9, -1]));
      for (let i = 0; i < n; i++) if (!(fixed[i] >= 0)) for (let k = 0; k < groups; k++) if (k !== own[i]) { const d = cost[i][k] - cost[i][own[i]]; if (d < best[own[i]][k][0]) best[own[i]][k] = [d, i]; }
      let pick = null, gain = -1e-6; for (let a = 0; a < groups; a++) for (let b = 0; b < groups; b++) if (a !== b) { if (a < b && best[a][b][0] + best[b][a][0] < gain) { gain = best[a][b][0] + best[b][a][0]; pick = [[a, b], [b, a]]; } for (let c = 0; c < groups; c++) if (c !== a && c !== b && best[a][b][0] + best[b][c][0] + best[c][a][0] < gain) { gain = best[a][b][0] + best[b][c][0] + best[c][a][0]; pick = [[a, b], [b, c], [c, a]]; } }
      if (pick) { for (const [a, b] of pick) own[best[a][b][1]] = b; again = true; }
    }
    return own;
  }
  // the best way to give the groups their names
  function nameGroups(middles, names) {
    const n = names.length, cost = middles.map((m) => names.map((c) => unlike(m, lookLab[c]))), out = share(cost, n, 1, new Array(n).fill(-1)); return out.map((k) => names[k]);
  }

  // raw = { side: [[r,g,b], ...] }, names = the colours of the puzzle, middle = number of the middle sticker or -1
  // returns { faces: { side: [colour, ...] }, doubt: [[side, number, other colour, how unsure], ...] }
  function match(raw, names, middle) {
    const sides = Object.keys(raw), per = raw[sides[0]].length, all = sides.flatMap((s) => raw[s].map(lab)), groups = names.length, fixed = new Array(all.length).fill(-1); let centre;
    if (middle >= 0 && sides.length === groups) { centre = sides.map((_, i) => all[i * per + middle].slice()); sides.forEach((_, i) => { fixed[i * per + middle] = i; }); } else centre = names.map((c) => lookLab[c].slice());
    const anchor = centre.map((c) => c.slice()), weight = middle >= 0 ? 3 : 2; let own = [], cost = [];
    for (let round = 0; round < 6; round++) {
      cost = all.map((v) => centre.map((c) => unlike(v, c))); const next = share(cost, groups, per, fixed); if (next.join() === own.join()) break; own = next;
      for (let g = 0; g < groups; g++) { const sum = anchor[g].map((x) => x * weight); let n = weight; own.forEach((k, i) => { if (k === g) { n++; for (let q = 0; q < 3; q++) sum[q] += all[i][q]; } }); centre[g] = sum.map((x) => x / n); }
    }
    const called = middle >= 0 && sides.length === groups ? nameGroups(centre, names) : names.slice(), faces = {}, doubt = [];
    sides.forEach((s, f) => { faces[s] = []; for (let i = 0; i < per; i++) { const k = f * per + i, g = own[k]; faces[s].push(called[g]); if (fixed[k] < 0) for (let o = 0; o < groups; o++) if (o !== g) { const d = cost[k][o] - cost[k][g]; if (d < 22) doubt.push([s, i, called[o], d]); } } });
    doubt.sort((a, b) => a[3] - b[3]); return { faces, doubt };
  }

  // Looks for a real cube in the measured colours: puts each side in its place, turns it right, and tries the least sure stickers the other way round
  // returns { faces, turned: [sides], moved: true/false, changed: number of corrected pairs, sure } - sure is false when no real cube was found
  function readCube(solver, N, raw) {
    const names = ['white', 'yellow', 'green', 'blue', 'orange', 'red'], middle = N % 2 ? (N * N - 1) / 2 : -1, first = match(raw, names, middle), place = { white: 'U', yellow: 'D', green: 'F', blue: 'B', orange: 'L', red: 'R' }, sides = ['U', 'R', 'F', 'D', 'L', 'B'];
    let faces = first.faces, moved = false; const to = {}; sides.forEach((s) => { to[s] = s; });
    if (middle >= 0 && sides.some((s) => place[faces[s][middle]] !== s)) { // the sides came in another order: the middle sticker tells the right place
      const put = {}; for (const s of sides) { to[s] = place[faces[s][middle]]; put[to[s]] = faces[s]; } faces = put; moved = true;
    }
    const done = (f, changed) => { const fit = solver.fitScan(N, f); if (!fit) return null; const list = {}; for (const s of sides) list[to[s]] = solver.turnFace(raw[s], N, fit.turns[to[s]]); return { faces: fit.faces, raw: list, turned: sides.filter((s) => fit.turns[s]), moved, changed, sure: true }; };
    const plain = done(faces, 0); if (plain) return plain;
    const pairs = [], d = first.doubt.slice(0, 40).map(([s, i, c, w]) => [to[s], i, c, w]);
    for (let a = 0; a < d.length; a++) for (let b = a + 1; b < d.length; b++) if (faces[d[a][0]][d[a][1]] === d[b][2] && faces[d[b][0]][d[b][1]] === d[a][2]) pairs.push([d[a], d[b], d[a][3] + d[b][3]]);
    pairs.sort((a, b) => a[2] - b[2]);
    const swap = (f, p) => { const o = {}; for (const s of sides) o[s] = f[s].slice(); o[p[0][0]][p[0][1]] = p[0][2]; o[p[1][0]][p[1][1]] = p[1][2]; return o; }, end = Date.now() + 1500;
    for (const p of pairs.slice(0, 60)) { const r = done(swap(faces, p), 1); if (r) return r; if (Date.now() > end) break; }
    for (let a = 0; a < Math.min(12, pairs.length) && Date.now() < end; a++) for (let b = a + 1; b < Math.min(12, pairs.length); b++) { const x = pairs[a], y = pairs[b]; if ([x[0], x[1]].some((q) => [y[0], y[1]].some((r) => q[0] === r[0] && q[1] === r[1]))) continue; const r = done(swap(swap(faces, x), y), 2); if (r) return r; }
    return { faces, raw, turned: [], moved, changed: 0, sure: false };
  }

  Scope.CubeScanColours = { lab, unlike, guess, match, readCube, LOOK };
  if (typeof module !== 'undefined' && module.exports) module.exports = Scope.CubeScanColours;
})(typeof window !== 'undefined' ? window : globalThis);
