// The yard's rules and state, with no drawing and no browser in it:
// verlet points, sticks between them, rolling balls, dust and sparks,
// gravity, wind, breaking, explosions and the grab tool. step() advances
// one fixed step. A point keeps its previous position, so velocity is
// just where it was a step ago; a stick pulls its two ends back to its
// rest length, and breaks when it is stretched too far.
import { FIELD, GRAVITY, ITERATIONS, MATERIALS, MAX_POINTS, MAX_STICKS } from './config.js';
import { jitter } from './random.js';

export function createWorld(random) {
  const points = [];
  const sticks = [];
  const particles = [];
  const state = {
    points, sticks, particles,
    time: 0, broken: 0, brokenBurst: 0, gravityScale: 1, wind: 0,
    paused: false, driving: false, carStartX: null, carTravel: 0,
    shake: 0, explosions: 0,
  };

  function addPoint(x, y, pinned = false, radius = 4) {
    if (points.length >= MAX_POINTS) return -1;
    points.push({ x, y, px: x, py: y, pinned, r: radius, id: points.length });
    return points.length - 1;
  }
  function nearPoint(x, y, maxDist = 20) {
    let best = -1; let bestD = maxDist;
    for (let i = 0; i < points.length; i += 1) {
      const p = points[i];
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }
  function addStick(a, b, material = 'wood') {
    if (a < 0 || b < 0 || a === b) return -1;
    if (sticks.length >= MAX_STICKS) return -1;
    for (const s of sticks) {
      if (!s.broken && ((s.a === a && s.b === b) || (s.a === b && s.b === a))) return -1;
    }
    const pa = points[a]; const pb = points[b];
    const len = Math.max(8, Math.hypot(pb.x - pa.x, pb.y - pa.y));
    sticks.push({ a, b, len, material, broken: false });
    return sticks.length - 1;
  }
  function addBallPoint(x, y, radius = 16, material = 'rubber') {
    const i = addPoint(x, y, false, radius);
    if (i >= 0) points[i].ball = true;
    if (i >= 0) points[i].material = material;
    return i;
  }

  // A rectangle of four points, edges plus both diagonals, so it holds
  // its shape until a hard hit breaks a diagonal.
  function addBox(x, y, w, h, material = 'wood') {
    const a = addPoint(x, y); const b = addPoint(x + w, y);
    const c = addPoint(x + w, y + h); const d = addPoint(x, y + h);
    if (a < 0) return;
    addStick(a, b, material); addStick(b, c, material);
    addStick(c, d, material); addStick(d, a, material);
    addStick(a, c, material); addStick(b, d, material);
  }
  function addBeam(x1, y1, x2, y2, material = 'wood') {
    let a = nearPoint(x1, y1); if (a < 0) a = addPoint(x1, y1);
    let b = nearPoint(x2, y2); if (b < 0) b = addPoint(x2, y2);
    if (a >= 0 && b >= 0) addStick(a, b, material);
    return { a, b };
  }
  function addRope(x1, y1, x2, y2) {
    const segs = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 26));
    let prev = nearPoint(x1, y1); if (prev < 0) prev = addPoint(x1, y1);
    for (let i = 1; i <= segs; i += 1) {
      const t = i / segs;
      const p = addPoint(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 14);
      if (p < 0) break;
      addStick(prev, p, 'rope'); prev = p;
    }
  }
  function spark(x, y, color, n = 8) {
    for (let i = 0; i < n; i += 1) {
      particles.push({
        x, y, vx: jitter(random, 260), vy: jitter(random, 260) - 80,
        life: 0.4 + random() * 0.5, max: 0.9, color, size: 2 + random() * 3,
      });
    }
    if (particles.length > 400) particles.splice(0, particles.length - 400);
  }
  function breakStick(s, silent = false) {
    if (s.broken) return;
    s.broken = true; state.broken += 1; state.brokenBurst += 1;
    if (!silent) {
      const pa = points[s.a]; const pb = points[s.b];
      spark((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, '#f2c94c', 6);
    }
  }
  function explode(x, y, radius = 130, power = 900) {
    state.explosions += 1;
    for (const p of points) {
      if (p.pinned) continue;
      const dx = p.x - x; const dy = p.y - y; const d = Math.hypot(dx, dy) || 1;
      if (d > radius) continue;
      const f = (1 - d / radius) * power;
      p.px -= (dx / d) * f * 0.016; p.py -= (dy / d) * f * 0.016;
    }
    for (const s of sticks) {
      if (s.broken) continue;
      const pa = points[s.a]; const pb = points[s.b];
      const d = Math.hypot((pa.x + pb.x) / 2 - x, (pa.y + pb.y) / 2 - y);
      if (d < radius * 0.7) breakStick(s);
    }
    spark(x, y, '#ff9a3d', 26); spark(x, y, '#e5534b', 18);
    state.shake = 14;
  }
  function eraseAt(x, y, radius) {
    const dead = new Set();
    for (let i = 0; i < points.length; i += 1) {
      if (Math.hypot(points[i].x - x, points[i].y - y) < radius) dead.add(i);
    }
    if (dead.size === 0) return;
    for (const s of sticks) if (dead.has(s.a) || dead.has(s.b)) s.broken = true;
    // Rebuild the point list without the dead ones, remapping sticks.
    const remap = new Map(); const kept = [];
    points.forEach((p, i) => { if (!dead.has(i)) { remap.set(i, kept.length); kept.push(p); } });
    points.length = 0; points.push(...kept);
    const keptSticks = [];
    for (const s of sticks) {
      if (s.broken) continue;
      const a = remap.get(s.a); const b = remap.get(s.b);
      if (a === undefined || b === undefined) continue;
      keptSticks.push({ ...s, a, b });
    }
    sticks.length = 0; sticks.push(...keptSticks);
  }
  function snapshot() {
    return JSON.stringify({
      points: points.map((p) => [Math.round(p.x), Math.round(p.y), p.pinned ? 1 : 0, p.r, p.ball ? 1 : 0]),
      sticks: sticks.filter((s) => !s.broken).map((s) => [s.a, s.b, s.material]),
    });
  }
  function restore(json) {
    try {
      const data = JSON.parse(json);
      points.length = 0; sticks.length = 0; state.broken = 0;
      data.points.forEach(([x, y, pinned, r, ball]) => {
        const i = addPoint(x, y, pinned === 1, r || 4);
        if (ball === 1 && i >= 0) points[i].ball = true;
      });
      data.sticks.forEach(([a, b, material]) => addStick(a, b, material || 'wood'));
    } catch { /* a bad snapshot restores nothing */ }
  }
  function clear() {
    points.length = 0; sticks.length = 0; particles.length = 0;
    state.broken = 0; state.brokenBurst = 0; state.carStartX = null; state.carTravel = 0;
  }

  function step(dt) {
    state.time += dt;
    const g = GRAVITY * state.gravityScale;
    const wind = state.wind * 6;
    for (const p of points) {
      if (p.pinned) { p.px = p.x; p.py = p.y; continue; }
      const vx = (p.x - p.px) * 0.998; const vy = (p.y - p.py) * 0.998;
      p.px = p.x; p.py = p.y;
      p.x += vx + wind * dt * dt * 60;
      p.y += vy + g * dt * dt;
      if (state.shake > 0) p.x += jitter(random, state.shake) * 0.4;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    // The car's wheels get a push while driving is on.
    if (state.driving) {
      for (const p of points) {
        if (p.wheel) { p.px -= 26 * dt; }
      }
    }
    for (let iter = 0; iter < ITERATIONS; iter += 1) {
      for (const s of sticks) {
        if (s.broken) continue;
        const pa = points[s.a]; const pb = points[s.b];
        if (!pa || !pb) continue;
        const dx = pb.x - pa.x; const dy = pb.y - pa.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const strain = Math.abs(d - s.len) / s.len;
        if (strain > MATERIALS[s.material].strength) { breakStick(s); continue; }
        const diff = (d - s.len) / d;
        const wa = pa.pinned ? 0 : 0.5; const wb = pb.pinned ? 0 : 0.5;
        const sum = wa + wb; if (sum === 0) continue;
        pa.x += dx * diff * (wa / sum); pa.y += dy * diff * (wa / sum);
        pb.x -= dx * diff * (wb / sum); pb.y -= dy * diff * (wb / sum);
      }
      // Balls rest on beams: push a ball out of any stick it sinks into.
      for (const p of points) {
        if (!p.ball) continue;
        for (const s of sticks) {
          if (s.broken) continue;
          const a = points[s.a]; const b = points[s.b]; if (!a || !b) continue;
          const dx = b.x - a.x; const dy = b.y - a.y;
          const len2 = dx * dx + dy * dy || 1;
          let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
          t = Math.max(0, Math.min(1, t));
          const cx = a.x + dx * t; const cy = a.y + dy * t;
          const nx = p.x - cx; const ny = p.y - cy;
          const d = Math.hypot(nx, ny) || 0.001; const min = p.r + 3;
          if (d < min) {
            const push = (min - d) / d;
            p.x += nx * push; p.y += ny * push;
            // A little friction: the ball loses sideways speed on a beam.
            p.px += nx * push * 0.2; p.py += ny * push * 0.2;
          }
        }
      }
      // Balls push each other and the joints apart.
      for (let i = 0; i < points.length; i += 1) {
        const a = points[i]; if (!a.ball) continue;
        for (let j = i + 1; j < points.length; j += 1) {
          const b = points[j]; if (!b.ball) continue;
          const dx = b.x - a.x; const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.001; const min = a.r + b.r;
          if (d < min) {
            const push = (min - d) / d * 0.5;
            a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
          }
        }
      }
    }
    // Ground, walls and the ceiling: points stop, slide and lose a
    // little energy; balls bounce a little instead of sticking.
    for (const p of points) {
      const r = p.ball ? p.r : 3;
      if (p.y > FIELD.groundY - r) {
        p.y = FIELD.groundY - r;
        const vy = p.y - p.py;
        p.py = p.y + vy * (p.ball ? -0.35 : -0.05);
        p.px += (p.x - p.px) * 0.12;
      }
      if (p.x < r) { p.x = r; p.px = p.x; }
      if (p.x > FIELD.width - r) { p.x = FIELD.width - r; p.px = p.x; }
      if (p.y < r) { p.y = r; p.py = p.y; }
    }
    for (const pt of particles) {
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 500 * dt;
      if (pt.y > FIELD.groundY - 2) { pt.y = FIELD.groundY - 2; pt.vy *= -0.3; }
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) if (particles[i].life <= 0) particles.splice(i, 1);
    if (state.carStartX !== null) {
      const car = points.find((p) => p.car);
      if (car) state.carTravel = Math.max(state.carTravel, car.x - state.carStartX);
    }
  }

  return {
    state, points, sticks, particles,
    addPoint, nearPoint, addStick, addBallPoint, addBox, addBeam, addRope,
    spark, breakStick, explode, eraseAt, snapshot, restore, clear, step,
  };
}
