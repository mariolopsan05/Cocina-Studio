// Sweep the centre of the moving footprint through expanded obstacles.
// Each slab stores a unit normal and distances to its two limiting planes.
const EPS = 1e-8;
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function obstacles(item, items, footprint, walls) {
  const { w, d } = footprint(item);
  const boxes = items
    .filter((b) => b.id !== item.id)
    .map((b) => {
      const f = footprint(b),
        x = (w + f.w) / 2,
        z = (d + f.d) / 2;
      return [
        [X, b.x - x, b.x + x],
        [Y, b.y - item.h, b.y + b.h],
        [Z, b.z - z, b.z + z],
      ];
    });
  for (const e of walls) {
    const t = e.inner ? e.t / 2 : 0;
    const slabs = [[Y, -item.h, e.h]];
    for (const n of [X, Z, [e.dx, 0, e.dz], [-e.dz, 0, e.dx]]) {
      const [x, , z] = n,
        center = x * e.x + z * e.z;
      const radius =
        (Math.abs(x) * w + Math.abs(z) * d) / 2 +
        (Math.abs(x * e.dx + z * e.dz) * e.L) / 2 +
        Math.abs(z * e.dx - x * e.dz) * t;
      slabs.push([n, center - radius, center + radius]);
    }
    boxes.push(slabs);
  }
  return boxes;
}

function sweep(p, delta, slabs, magnet) {
  let enter = -Infinity,
    exit = Infinity,
    normal;
  for (const [n, min, max] of slabs) {
    const start = dot(p, n),
      speed = dot(delta, n);
    if (Math.abs(speed) < EPS) {
      if (start <= min + EPS || start >= max - EPS) return;
      continue;
    }
    const a = (min - start) / speed,
      b = (max - start) / speed;
    if (Math.min(a, b) > enter) {
      enter = Math.min(a, b);
      normal = n;
    }
    exit = Math.min(exit, Math.max(a, b));
  }
  // Existing overlaps in old plans must be escapable.
  if (!normal || enter < -EPS || exit <= enter + EPS) return;
  if (enter > 1) {
    // Attract only when approaching a face with overlapping projections.
    if (!magnet || (enter - 1) * Math.abs(dot(delta, normal)) > magnet) return;
    if (
      slabs.some(([n, min, max]) => {
        if (n === normal) return false;
        const end = dot(p, n) + dot(delta, n);
        return end <= min + EPS || end >= max - EPS;
      })
    )
      return;
  }
  return { time: Math.max(0, enter), normal };
}

export function move(item, target, boxes, magnet = 0.026) {
  let p = [item.x, item.y, item.z],
    goal = [target.x, target.y, target.z];
  for (let pass = 0; pass < 5; pass++) {
    const delta = goal.map((v, i) => v - p[i]);
    if (Math.hypot(...delta) < EPS) break;
    let first;
    for (const box of boxes) {
      const hit = sweep(p, delta, box, box.length === 3 ? magnet : 0);
      if (hit && (!first || hit.time < first.time)) first = hit;
    }
    if (!first) {
      p = goal;
      break;
    }
    const { time, normal } = first;
    if (time > 1) {
      // Check the small extra displacement too, including nearby partitions.
      const extra = (time - 1) * dot(delta, normal);
      return move(
        item,
        {
          x: goal[0] + extra * normal[0],
          y: goal[1] + extra * normal[1],
          z: goal[2] + extra * normal[2],
        },
        boxes,
        0,
      );
    }
    p = p.map((v, i) => v + time * delta[i]);
    // Preserve tangential motion so a cabinet can slide along a row.
    const blocked = (1 - time) * dot(delta, normal);
    goal = goal.map((v, i) => v - blocked * normal[i]);
  }
  return { x: p[0], y: p[1], z: p[2] };
}
