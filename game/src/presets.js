// One-click builds: each one lays down points and sticks with the
// world's own builders, so a preset is just a fast way to build what
// a player could build by hand. Every preset is seeded, so the same
// seed builds the same yard.
import { FIELD } from './config.js';
import { jitter } from './random.js';

export function buildTower(world, random, cx = 640) {
  const w = 90; const levels = 7; const h = 52;
  let prev = null;
  for (let level = 0; level < levels; level += 1) {
    const y = FIELD.groundY - level * h;
    const x1 = cx - w / 2 + jitter(random, 3); const x2 = cx + w / 2 + jitter(random, 3);
    const a = world.addPoint(x1, y); const b = world.addPoint(x2, y);
    world.addStick(a, b, level % 2 === 0 ? 'wood' : 'steel');
    if (prev) {
      world.addStick(prev[0], a, 'wood'); world.addStick(prev[1], b, 'wood');
      world.addStick(prev[0], b, 'wood'); world.addStick(prev[1], a, 'wood');
    }
    prev = [a, b];
  }
  const top = world.addPoint(cx, FIELD.groundY - levels * h - 18);
  world.addStick(prev[0], top, 'wood'); world.addStick(prev[1], top, 'wood');
  world.addBallPoint(cx + 130, 120, 18);
  return { name: 'Tower' };
}

export function buildBridge(world, random) {
  const y = 430; const x0 = 300; const x1 = 980; const segs = 8;
  const anchors = [];
  anchors.push(world.addPoint(x0, y, true));
  anchors.push(world.addPoint(x1, y, true));
  let prev = anchors[0];
  const deck = [anchors[0]];
  for (let i = 1; i < segs; i += 1) {
    const x = x0 + ((x1 - x0) * i) / segs;
    const p = world.addPoint(x, y + jitter(random, 4));
    world.addStick(prev, p, 'steel'); deck.push(p); prev = p;
  }
  world.addStick(prev, anchors[1], 'steel'); deck.push(anchors[1]);
  // King posts above the deck, with ropes down to it.
  for (let i = 2; i < segs; i += 2) {
    const dp = world.points[deck[i]];
    const tp = world.addPoint(dp.x, y - 90);
    world.addStick(deck[i], tp, 'steel');
    world.addStick(tp, deck[i - 1], 'rope'); world.addStick(tp, deck[i + 1], 'rope');
  }
  // Three balls waiting on the deck to test it.
  world.addBallPoint(430, y - 60, 15); world.addBallPoint(640, y - 80, 15); world.addBallPoint(850, y - 60, 15);
  return { name: 'Bridge' };
}

export function buildHouse(world, random, x = 180) {
  const y = FIELD.groundY; const w = 190; const h = 150;
  const a = world.addPoint(x, y - h); const b = world.addPoint(x + w, y - h);
  const c = world.addPoint(x + w, y); const d = world.addPoint(x, y);
  world.addStick(a, b, 'wood'); world.addStick(b, c, 'wood');
  world.addStick(c, d, 'wood'); world.addStick(d, a, 'wood');
  world.addStick(a, c, 'wood'); world.addStick(b, d, 'wood');
  const roof = world.addPoint(x + w / 2, y - h - 80);
  world.addStick(a, roof, 'steel'); world.addStick(b, roof, 'steel');
  world.addBallPoint(x + w / 2, y - h - 130, 13);
  void random;
  return { name: 'House' };
}

export function buildCar(world, random, x = 220, y = FIELD.groundY - 64) {
  const a = world.addPoint(x, y - 34); const b = world.addPoint(x + 130, y - 34);
  const c = world.addPoint(x + 130, y); const d = world.addPoint(x, y);
  world.addStick(a, b, 'steel'); world.addStick(b, c, 'steel');
  world.addStick(c, d, 'steel'); world.addStick(d, a, 'steel');
  world.addStick(a, c, 'steel'); world.addStick(b, d, 'steel');
  const w1 = world.addBallPoint(x + 22, y + 18, 20); const w2 = world.addBallPoint(x + 108, y + 18, 20);
  world.points[w1].wheel = true; world.points[w2].wheel = true;
  world.points[w1].car = true;
  world.addStick(d, w1, 'steel'); world.addStick(c, w2, 'steel');
  world.addStick(a, w1, 'rope'); world.addStick(b, w2, 'rope');
  world.state.carStartX = world.points[w1].x;
  void random;
  return { name: 'Car' };
}

export function buildDominoes(world, random) {
  for (let i = 0; i < 12; i += 1) {
    const x = 880 + i * 34;
    world.addBox(x, FIELD.groundY - 64, 12, 64, i % 3 === 0 ? 'steel' : 'wood');
  }
  world.addBallPoint(820, FIELD.groundY - 120, 18);
  void random;
  return { name: 'Dominoes' };
}

export function buildPyramid(world, random) {
  const base = 6; const size = 46;
  for (let row = 0; row < base; row += 1) {
    const count = base - row;
    const y = FIELD.groundY - row * size;
    const x0 = 640 - (count * size) / 2;
    for (let i = 0; i < count; i += 1) {
      world.addBox(x0 + i * size + jitter(random, 2), y - size, size - 4, size - 4, row % 2 ? 'steel' : 'wood');
    }
  }
  world.addBallPoint(640, 90, 20);
  return { name: 'Pyramid' };
}

export function buildCannon(world, random) {
  const x = 90; const y = FIELD.groundY - 40;
  world.addBox(x, y - 50, 70, 50, 'steel');
  const barrel = world.addPoint(x + 70, y - 60);
  const base = world.addPoint(x + 20, y - 20);
  world.addStick(base, barrel, 'steel');
  for (let i = 0; i < 5; i += 1) world.addBallPoint(x + 110 + i * 36, y - 30 - i * 6, 13);
  void random;
  return { name: 'Cannon' };
}

export function buildCrane(world, random) {
  const x = 1050; const y = FIELD.groundY;
  const a = world.addPoint(x, y - 320, true); const b = world.addPoint(x + 60, y - 320, true);
  const c = world.addPoint(x + 60, y); const d = world.addPoint(x, y);
  world.addStick(a, b, 'steel'); world.addStick(b, c, 'steel'); world.addStick(c, d, 'steel'); world.addStick(d, a, 'steel');
  const jib = world.addPoint(x - 190, y - 320);
  world.addStick(a, jib, 'steel');
  const load = world.addBallPoint(x - 190, y - 240, 17);
  world.addRope(x - 190, y - 320, world.points[load].x, world.points[load].y);
  void random;
  return { name: 'Crane' };
}

export const PRESETS = {
  tower: buildTower, bridge: buildBridge, house: buildHouse, car: buildCar,
  domino: buildDominoes, pyramid: buildPyramid, cannon: buildCannon, crane: buildCrane,
};
