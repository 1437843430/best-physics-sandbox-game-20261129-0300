// Drawing only: the world's state in, pixels out. The 1280x720 field
// is scaled to fit the canvas and centred. Sky, hills and ground are
// painted first, then sticks as thick coloured lines, balls as shaded
// circles, joints as dots, and dust and sparks last. A drag preview
// (a beam, a box or a blast radius) is drawn on top.
import { FIELD, MATERIALS, PALETTE } from './config.js';

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, w: 0, h: 0 };
  const clouds = [];
  for (let i = 0; i < 6; i += 1) clouds.push({ x: random() * FIELD.width, y: 40 + random() * 120, s: 40 + random() * 60, v: 4 + random() * 6 });

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width * ratio));
    const h = Math.max(240, Math.round(rect.height * ratio));
    canvas.width = w; canvas.height = h;
    view.scale = Math.min(w / FIELD.width, h / FIELD.height);
    view.w = FIELD.width * view.scale; view.h = FIELD.height * view.scale;
    view.x = (w - view.w) / 2; view.y = (h - view.h) / 2;
  }
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width,
      y: ((clientY - rect.top) / rect.height) * FIELD.height,
    };
  }
  function drawSky(t) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.7, PALETTE.skyBottom); g.addColorStop(1, '#cfe3ee');
    ctx.fillStyle = g; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(1120, 90, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const c of clouds) {
      const cx = ((c.x + t * c.v) % (FIELD.width + 200)) - 100;
      ctx.beginPath();
      ctx.ellipse(cx, c.y, c.s, c.s * 0.42, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + c.s * 0.6, c.y + 8, c.s * 0.7, c.s * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.hill;
    ctx.beginPath(); ctx.moveTo(0, FIELD.groundY);
    ctx.quadraticCurveTo(320, 560, 640, FIELD.groundY);
    ctx.quadraticCurveTo(980, 600, FIELD.width, FIELD.groundY);
    ctx.lineTo(FIELD.width, FIELD.groundY); ctx.closePath(); ctx.fill();
    // Faint build grid, so a player can line a beam up straight.
    ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1;
    for (let x = 0; x <= FIELD.width; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, FIELD.groundY); ctx.stroke(); }
    for (let y = 0; y <= FIELD.groundY; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); ctx.stroke(); }
    ctx.fillStyle = PALETTE.ground; ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.grass; ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    for (let x = 20; x < FIELD.width; x += 90) ctx.fillRect(x, FIELD.groundY + 22, 26, 6);
  }
  function drawWorld(world, preview) {
    const { points, sticks, particles } = world;
    ctx.lineCap = 'round';
    for (const s of sticks) {
      if (s.broken) continue;
      const a = points[s.a]; const b = points[s.b]; if (!a || !b) continue;
      const mat = MATERIALS[s.material] || MATERIALS.wood;
      ctx.strokeStyle = mat.color; ctx.lineWidth = mat.width;
      if (s.material === 'rope') ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const p of points) {
      if (p.ball) {
        const mat = MATERIALS[p.material || 'rubber'] || MATERIALS.rubber;
        const g = ctx.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.2, p.x, p.y, p.r);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, mat.color); g.addColorStop(1, mat.dark);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
        if (p.wheel) {
          ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#222'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(p.x - p.r + 4, p.y); ctx.lineTo(p.x + p.r - 4, p.y); ctx.stroke();
        }
      } else {
        ctx.fillStyle = p.pinned ? '#f2c94c' : '#eef1f5';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.pinned ? 6 : 3.5, 0, Math.PI * 2); ctx.fill();
        if (p.pinned) { ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.stroke(); }
      }
    }
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (preview) {
      ctx.setLineDash([8, 6]); ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 3;
      if (preview.kind === 'beam' || preview.kind === 'rope') {
        ctx.beginPath(); ctx.moveTo(preview.x1, preview.y1); ctx.lineTo(preview.x2, preview.y2); ctx.stroke();
      } else if (preview.kind === 'box') {
        ctx.strokeRect(preview.x1, preview.y1, preview.x2 - preview.x1, preview.y2 - preview.y1);
      } else if (preview.kind === 'bomb') {
        ctx.beginPath(); ctx.arc(preview.x2, preview.y2, 90, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([]);
    }
  }
  function draw(world, preview, t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(t);
    drawWorld(world, preview);
  }
  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, toLogical, view };
}
