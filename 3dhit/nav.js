// 가구를 통과하지 않고 돌아서 걷기: 바닥을 격자로 나눠 길을 찾는다
const CELL = .2;

export function free(world, x, z, r = .3) {
  const B = world.bounds;
  if (x < B[0] + .1 || x > B[1] - .1 || z < B[2] + .1 || z > B[3] - .1) return false;
  for (const b of world.solids) {
    if (b.min.y > 1.4) continue;
    if (x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r) return false;
  }
  return true;
}

export function nearest(world, x, z, r = .3) {
  if (free(world, x, z, r)) return [x, z];
  for (let d = CELL; d < 4; d += CELL) for (let k = 0; k < 24; k++) {
    const a = k / 24 * Math.PI * 2, nx = x + Math.cos(a) * d, nz = z + Math.sin(a) * d;
    if (free(world, nx, nz, r)) return [nx, nz];
  }
  return [x, z];
}

const clear = (world, ax, az, bx, bz, r) => {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .1);
  for (let i = 1; i <= n; i++) if (!free(world, ax + (bx - ax) * i / n, az + (bz - az) * i / n, r)) return false;
  return true;
};

export function findPath(world, from, to, r = .28) {
  const [sx, sz] = nearest(world, from[0], from[1], r), [tx, tz] = nearest(world, to[0], to[1], r);
  if (clear(world, sx, sz, tx, tz, r)) return [[tx, tz]];
  const B = world.bounds, W = Math.ceil((B[1] - B[0]) / CELL) + 1, H = Math.ceil((B[3] - B[2]) / CELL) + 1;
  const id = (x, z) => Math.round((z - B[2]) / CELL) * W + Math.round((x - B[0]) / CELL);
  const pos = i => [B[0] + (i % W) * CELL, B[2] + Math.floor(i / W) * CELL];
  const start = id(sx, sz), goal = id(tx, tz), prev = new Int32Array(W * H).fill(-1), queue = [start];
  prev[start] = start;
  for (let h = 0; h < queue.length && prev[goal] < 0; h++) {
    const c = queue[h], cx = c % W, cz = Math.floor(c / W);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= W || z >= H) continue;
      const n = z * W + x; if (prev[n] >= 0) continue;
      if (n !== goal && !free(world, ...pos(n), r)) continue;
      prev[n] = c; queue.push(n);
    }
  }
  if (prev[goal] < 0) return [[sx, sz]];
  const cells = [];
  for (let c = goal; c !== start; c = prev[c]) cells.unshift(pos(c));
  cells.push([tx, tz]);
  // 직선으로 갈 수 있는 구간은 합친다
  const path = []; let ax = sx, az = sz, i = 0;
  while (i < cells.length) {
    let j = cells.length - 1;
    while (j > i && !clear(world, ax, az, cells[j][0], cells[j][1], r)) j--;
    path.push(cells[j]); [ax, az] = cells[j]; i = j + 1;
  }
  return path;
}

// h.root를 목표까지 길 따라 이동. 도착하면 true
export function walkTo(world, h, x, z, dt, speed = .8) {
  let n = h.nav;
  if (!n || Math.hypot(n.x - x, n.z - z) > .35 || n.world !== world) n = h.nav = { x, z, world, path: findPath(world, [h.root.x, h.root.z], [x, z]), i: 0 };
  let step = dt * speed;
  h.walking = false;
  while (n.i < n.path.length && step > 0) {
    const [px, pz] = n.path[n.i], dx = px - h.root.x, dz = pz - h.root.z, l = Math.hypot(dx, dz);
    if (l < .05) { n.i++; continue; }
    const s = Math.min(l, step); h.root.x += dx / l * s; h.root.z += dz / l * s; step -= s;
    h.yaw = Math.atan2(dx, dz); h.walking = true;
  }
  if (h.walking) h.walk += dt * 8 * Math.max(1, speed);
  return n.i >= n.path.length;
}
