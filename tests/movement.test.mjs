import test from "node:test";
import assert from "node:assert/strict";
import { move, obstacles } from "../web/movement.mjs";

const shelf = { id: 1, x: 0, y: 0, z: 0, w: 0.6, d: 0.4, h: 0.5 };
const cabinet = { ...shelf, id: 2, x: 1.025, d: 0.6, h: 0.9 };
function check(start, target, expected, others = [cabinet], walls = []) {
  const boxes = obstacles(
    start,
    [start, ...others],
    (o) => (o.rot === 90 ? { w: o.d, d: o.w } : o),
    walls,
  );
  const pos = move(start, { ...start, ...target }, boxes);
  for (const k of ["x", "y", "z"])
    assert.ok(
      Math.abs(pos[k] - (expected[k] ?? start[k])) < 1e-8,
      JSON.stringify(pos),
    );
}
test("Fast drag and magnetic contact off the grid", () => {
  check(shelf, { x: 3 }, { x: 0.425 });
  check(shelf, { x: 0.4 }, { x: 0.425 });
  check(shelf, { x: 0.35 }, { x: 0.35 });
  check({ ...shelf, x: 2 }, { x: -1 }, { x: 1.625 });
});
test("Slide along a face and move away", () => {
  check(shelf, { x: 2, z: 0.4 }, { x: 0.425, z: 0.4 });
  check({ ...shelf, x: 0.425 }, { z: 2 }, { z: 2 });
  check({ ...shelf, x: 0.425 }, { x: 0 }, { x: 0 });
});
test("Stack, pass overhead and stop below a shelf", () => {
  check({ ...shelf, y: 0.9 }, { x: 2 }, { x: 2 });
  check({ ...shelf, x: 1, y: 1.6 }, { y: 0 }, { y: 0.9 });
  check({ ...shelf, x: 1 }, { y: 2 }, { y: 0.7 }, [{ ...cabinet, y: 1.2 }]);
});
test("Rotated furniture and the nearest of two obstacles", () => {
  check(shelf, { z: -3 }, { z: -0.8 }, [
    { ...cabinet, x: 0, z: -2 },
    { ...cabinet, x: 0, z: -1.3, rot: 90 },
  ]);
});
test("Interior partitions block movement only up to their height", () => {
  const walls = [{ inner: true, t: 0.1, x: 1, z: 0, h: 1, L: 3, dx: 0, dz: 1 }];
  check(shelf, { x: 2 }, { x: 0.65 }, [], walls);
  check({ ...shelf, y: 1 }, { x: 2 }, { x: 2 }, [], walls);
});
