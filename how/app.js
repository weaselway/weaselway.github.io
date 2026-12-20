'use strict';
// All figures of the article. Each canvas has a fixed logical size (data-w, data-h);
// drawing code works in those units and the canvas scales to its CSS width.

// Two palettes that follow the page's colour scheme, like style.css. Figures redraw every frame,
// so a switch shows up at once. Colours used with an alpha suffix (C.win + '99') must stay #rrggbb.
const DARK = { bg: '#001a28', bg2: '#00243a', card: '#002d47', line: '#0f3a50', fg: '#eae2b7', muted: '#9db0b5',
  red: '#d62828', orange: '#f77f00', gold: '#fcbf49', green: '#3ccf91', blue: '#5aa9e6', win: '#1f6feb',
  hi: '#0b3d5c', past: '#3d6a80', greenBg: '#0d3b2c', pipe: '#012a40', shade: '0,36,58',
  scrim: 'rgba(0,26,40,.88)', sweep: 'rgba(234,226,183,.08)', shadow: 'rgba(0,0,0,.5)' };
const LIGHT = { bg: '#f7f3e3', bg2: '#efe7c8', card: '#fffaeb', line: '#c9ba86', fg: '#0b2230', muted: '#4f5f66',
  red: '#c62323', orange: '#d96a00', gold: '#b07400', green: '#16875a', blue: '#2b78b8', win: '#1f6feb',
  hi: '#fff1cc', past: '#a99a68', greenBg: '#dcf1e4', pipe: '#e6dcb8', shade: '239,231,200',
  scrim: 'rgba(247,243,227,.9)', sweep: 'rgba(11,34,48,.08)', shadow: 'rgba(0,0,0,.18)' };
const C = {};
const darkScheme = matchMedia('(prefers-color-scheme: dark)');
const applyScheme = () => Object.assign(C, darkScheme.matches ? DARK : LIGHT);
applyScheme();
darkScheme.addEventListener('change', applyScheme);
const HEAD = '"Space Grotesk", system-ui, sans-serif';
const BODY = 'Inter, system-ui, sans-serif';
const MONO = 'ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eout = t => 1 - Math.pow(1 - t, 3);
const eback = t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const mod = (a, n) => ((a % n) + n) % n;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}
function box(ctx, x, y, w, h, o = {}) {
  rr(ctx, x, y, w, h, o.r ?? 10);
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (o.stroke) {
    ctx.setLineDash(o.dash || []); ctx.lineWidth = o.lw ?? 2; ctx.strokeStyle = o.stroke; ctx.stroke(); ctx.setLineDash([]);
  }
}
function txt(ctx, s, x, y, o = {}) {
  ctx.font = `${o.weight ?? 600} ${o.size ?? 16}px ${o.font ?? HEAD}`;
  ctx.fillStyle = o.color ?? C.fg;
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = o.base ?? 'middle';
  ctx.fillText(s, x, y);
  return ctx.measureText(s).width;
}
function pill(ctx, s, x, y, o = {}) {
  ctx.font = `${o.weight ?? 600} ${o.size ?? 14}px ${o.font ?? HEAD}`;
  const w = ctx.measureText(s).width + 2 * (o.pad ?? 12), h = (o.size ?? 14) * 1.9;
  const left = o.align === 'left' ? x : x - w / 2;
  box(ctx, left, y - h / 2, w, h, { r: h / 2, fill: o.fill ?? C.card, stroke: o.stroke ?? C.line, lw: 1.5 });
  txt(ctx, s, left + w / 2, y + 0.5, { size: o.size ?? 14, weight: o.weight ?? 600, font: o.font, color: o.color ?? C.fg });
  return w;
}
function arrow(ctx, x1, y1, x2, y2, o = {}) {
  ctx.strokeStyle = o.color ?? C.muted; ctx.fillStyle = o.color ?? C.muted; ctx.lineWidth = o.lw ?? 2;
  ctx.setLineDash(o.dash || []);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
  const a = Math.atan2(y2 - y1, x2 - x1), s = o.head ?? 9;
  const tip = (x, y, ang) => {
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x - s * Math.cos(ang - 0.45), y - s * Math.sin(ang - 0.45));
    ctx.lineTo(x - s * Math.cos(ang + 0.45), y - s * Math.sin(ang + 0.45)); ctx.fill();
  };
  tip(x2, y2, a);
  if (o.both) tip(x1, y1, a + Math.PI);
}

// The frame card: a little picture with a gold border; `damage` adds the orange changed patch.
function frameCard(ctx, cx, cy, s, o = {}) {
  const w = s, h = s * 0.72, r = s * 0.12;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.shadowColor = C.shadow; ctx.shadowBlur = 14;
  box(ctx, cx - w / 2, cy - h / 2, w, h, { r, fill: C.card });
  ctx.shadowBlur = 0;
  ctx.save(); rr(ctx, cx - w / 2, cy - h / 2, w, h, r); ctx.clip();
  ctx.fillStyle = '#16507a'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(cx - w * 0.22, cy - h * 0.12, s * 0.1, 0, 7); ctx.fill();
  ctx.fillStyle = '#2b7a5e'; ctx.beginPath(); ctx.moveTo(cx - w / 2, cy + h / 2); ctx.lineTo(cx - w * 0.1, cy + h * 0.02);
  ctx.lineTo(cx + w * 0.15, cy + h * 0.25); ctx.lineTo(cx + w * 0.32, cy + h * 0.1); ctx.lineTo(cx + w / 2, cy + h * 0.3);
  ctx.lineTo(cx + w / 2, cy + h / 2); ctx.fill();
  if (o.damage) { ctx.globalAlpha *= o.damage; ctx.fillStyle = C.orange; ctx.fillRect(cx + w * 0.08, cy - h * 0.38, w * 0.34, h * 0.32); }
  ctx.restore();
  box(ctx, cx - w / 2, cy - h / 2, w, h, { r, stroke: o.stroke ?? C.gold, lw: Math.max(2, s * 0.05) });
  ctx.restore();
}

// A small desktop picture in a box, used in several figures. u scales a 960-wide layout.
function mockDesktop(ctx, x, y, w, h, o = {}) {
  const u = w / 960;
  ctx.save(); rr(ctx, x, y, w, h, o.r ?? 0); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#3a3f9e'); g.addColorStop(1, '#2a6f93');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#0d0d12'; ctx.fillRect(x, y, w, 26 * u);
  ctx.fillStyle = '#d8d8d4'; ctx.fillRect(x + 445 * u, y + 9 * u, 70 * u, 8 * u);
  box(ctx, x + 60 * u, y + 70 * u, 400 * u, 300 * u, { r: 8 * u, fill: '#f2f2f0' });
  ctx.fillStyle = '#dcdcd8'; ctx.fillRect(x + 60 * u, y + 78 * u, 400 * u, 22 * u);
  ctx.fillStyle = '#e8e8e4'; ctx.fillRect(x + 60 * u, y + 100 * u, 110 * u, 262 * u);
  ctx.fillStyle = '#7fa7d9';
  for (let i = 0; i < 3; i++) ctx.fillRect(x + (200 + i * 85) * u, y + 125 * u, 55 * u, 42 * u);
  box(ctx, x + 500 * u, y + 150 * u, 400 * u, 260 * u, { r: 8 * u, fill: '#1d1f27' });
  ctx.fillStyle = '#7ad98f';
  for (let i = 0; i < 6; i++) ctx.fillRect(x + 518 * u, y + (185 + i * 26) * u, (120 + ((i * 97) % 180)) * u, 9 * u);
  ctx.restore();
}

// ---------------------------------------------------------------- figure frame
const figs = {};
function figure(id, draw) {
  const cv = document.getElementById(id);
  if (!cv) return null;
  const W = +cv.dataset.w, H = +cv.dataset.h, ctx = cv.getContext('2d');
  cv.style.aspectRatio = `${W} / ${H}`;
  const f = { cv, ctx, W, H, t: 0, visible: false, running: false, shown: false };
  f.reset = () => { f.t = 0; f.onReset && f.onReset(); };
  f.pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  figs[id] = f;
  const fit = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth || W;
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * H / W * dpr);
  };
  fit();
  new ResizeObserver(fit).observe(cv);
  let last = null;
  const frame = now => {
    if (!f.visible) { f.running = false; last = null; return; }
    requestAnimationFrame(frame);
    const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now; f.t += dt;
    const s = cv.width / W;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = C.bg2; ctx.fillRect(0, 0, W, H);
    draw(ctx, f.t, dt, f);
  };
  new IntersectionObserver(es => {
    for (const e of es) {
      f.visible = e.isIntersecting;
      if (f.visible) {
        f.onShow && f.onShow();
        if (!f.running) { f.running = true; requestAnimationFrame(frame); }
      } else f.onHide && f.onHide();
    }
  }, { threshold: 0.15 }).observe(cv);
  return f;
}
document.querySelectorAll('[data-replay]').forEach(b => b.addEventListener('click', () => figs[b.dataset.replay]?.reset()));

// Each figure gets its own <video>, laid out right under its canvas. Mobile browsers pause
// muted videos that are hidden or off screen, so the element must sit where the canvas is;
// the opaque canvas covers it.
// The recordings show the demo only within these seconds (it loads at the start, closes at the end).
const RANGE = { gnome: [5, 24], kde: [4, 29], hyprland: [3, 29], niri: [13, 29] };
function loopRange(v, [a, b]) {
  v.addEventListener('timeupdate', () => { if (v.currentTime > b || v.currentTime < a - 0.5) v.currentTime = a; });
}
document.querySelectorAll('video[data-range]').forEach(v => loopRange(v, RANGE[v.dataset.range]));
// 10-bit AV1 where the browser can play it (as on the main page), else VP9.
const VEXT = document.createElement('video').canPlayType('video/mp4; codecs="av01.0.09M.10"') ? '-av1.mp4' : '.webm';
function useVideo(f, name, startAt) {
  let stage = f.cv.parentElement;
  if (!stage.classList.contains('stage')) {
    stage = document.createElement('div');
    stage.className = 'stage';
    f.cv.before(stage);
    stage.append(f.cv);
  }
  const v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
  v.src = `../videos/${name}${VEXT}#t=${startAt}`;
  stage.prepend(v);
  loopRange(v, RANGE[name]);
  const show = f.onShow, hide = f.onHide;
  f.onShow = () => { show && show(); v.preload = 'auto'; v.play().catch(() => {}); };
  f.onHide = () => { hide && hide(); v.pause(); };
  return v;
}
const vready = v => v && v.readyState >= 2 && v.videoWidth > 0;

// Footage geometry: 1920x1200, the viewer's client area at (376,104), 1536x960.
const WIN = { x: 376, y: 104, w: 1536, h: 960 };

// ---------------------------------------------------------------- route (intro)
{
  const f = figure('fig-route', (ctx, t) => {
    box(ctx, 20, 20, 590, 250, { r: 14, fill: C.bg, stroke: C.line, lw: 2, dash: [7, 6] });
    box(ctx, 630, 20, 310, 250, { r: 14, fill: C.bg, stroke: C.win + '99', lw: 2 });
    txt(ctx, 'WSL2 virtual machine (Linux)', 36, 40, { size: 13, color: C.muted, align: 'left' });
    txt(ctx, 'Windows', 646, 40, { size: 13, color: C.muted, align: 'left' });
    box(ctx, 20, 286, 920, 34, { r: 8, fill: C.card, stroke: C.line });
    txt(ctx, 'one GPU: /dev/dxg in the VM, Direct3D 12 on Windows', 480, 303, { size: 13, color: C.muted, weight: 500 });

    // where the card is
    const STEP = 1.3, HOLD = 0.6, L = stops.length * STEP + 1.2;
    const tt = mod(t, L), k = Math.min(stops.length - 1, Math.floor(tt / STEP)), w = tt - k * STEP;
    let cx, active = -1, alpha = 1;
    if (w <= HOLD || k === stops.length - 1) {
      cx = stops[k].cx; active = k;
      if (k === stops.length - 1) alpha = 1 - seg(w, HOLD + 0.4, HOLD + 1.2);
      if (k === 0) alpha = eout(seg(w, 0, 0.3));
    } else cx = lerp(stops[k].cx, stops[k + 1].cx, eio(seg(w, HOLD, STEP)));

    stops.forEach((s, i) => {
      const on = i === active, hov = i === f.hover;
      box(ctx, s.x, 110, s.w, 60, { r: 10, fill: on ? C.hi : C.card, stroke: on ? C.gold : hov ? C.muted : C.line, lw: on ? 2.5 : 2 });
      txt(ctx, s.label, s.x + s.w / 2, 140, { size: 16, weight: 700 });
      txt(ctx, s.sub, s.x + s.w / 2, 190, { size: 12.5, color: on ? C.fg : C.muted, weight: 500, font: BODY });
    });
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i], b = stops[i + 1];
      arrow(ctx, a.x + a.w + 3, 140, b.x - 4, 140, { color: C.line, lw: 2, head: 7 });
    }
    arrow(ctx, 532, 236, 715, 236, { color: C.blue + 'aa', dash: [5, 5], both: true, head: 7 });
    txt(ctx, 'input, sound, clipboard: RDP over a vsock', 623, 254, { size: 12, color: C.blue, weight: 500, font: BODY });
    frameCard(ctx, cx, 74, 44, { alpha, damage: cx >= stops[2].cx - 1 ? 1 : 0 });
  });
  const stops = [
    { x: 40, w: 120, label: 'Linux app', sub: 'OpenGL, Vulkan', href: '#drawing' },
    { x: 180, w: 130, label: 'compositor', sub: 'draws the desktop', href: '#monitor' },
    { x: 330, w: 120, label: 'dxgdrm', sub: 'the monitor', href: '#monitor' },
    { x: 470, w: 125, label: 'weaselwayd', sub: 'picks up frames', href: '#copy' },
    { x: 650, w: 130, label: 'viewer', sub: 'FreeRDP', href: '#textures' },
    { x: 800, w: 125, label: 'your screen', sub: 'a window', href: '#desktop' },
  ].map(s => ({ ...s, cx: s.x + s.w / 2 }));
  if (f) {
    const hit = e => { const [x, y] = f.pt(e); return stops.findIndex(s => x >= s.x && x <= s.x + s.w && y >= 100 && y <= 200); };
    f.cv.addEventListener('pointermove', e => { f.hover = hit(e); f.cv.style.cursor = f.hover >= 0 ? 'pointer' : 'default'; });
    f.cv.addEventListener('pointerleave', () => { f.hover = -1; });
    f.cv.addEventListener('click', e => { const i = hit(e); if (i >= 0) location.hash = stops[i].href; });
  }
}

// ---------------------------------------------------------------- virtual monitor -> window
{
  const f = figure('fig-monitor', (ctx, t) => {
    const L = 18, tt = Math.min(t, 12);   // play once, then stay on the recording
    const M = { x: 300, y: 175, w: 360, h: 225 };
    const D = { x: WIN.x / 2, y: WIN.y / 2, w: WIN.w / 2, h: WIN.h / 2 };
    const m = eio(seg(tt, 9, 11));               // morph progress
    const fadeAll = 1 - seg(tt, L - 0.8, L);
    ctx.globalAlpha = fadeAll;

    // the real footage fades in during the morph
    if (m > 0 && vready(v)) {
      ctx.globalAlpha = fadeAll * m;
      ctx.drawImage(v, 0, 0, 960, 600);
      ctx.globalAlpha = fadeAll;
    }

    // 0-1: nothing there
    const empty = seg(tt, 0.2, 0.8) * (1 - seg(tt, 1.4, 1.9));
    if (empty > 0) {
      ctx.globalAlpha = fadeAll * empty;
      txt(ctx, 'WSL2: no display device in /dev/dri', 480, 300, { size: 22, color: C.muted });
      ctx.globalAlpha = fadeAll;
    }

    const R = { x: lerp(M.x, D.x, m), y: lerp(M.y, D.y, m), w: lerp(M.w, D.w, m), h: lerp(M.h, D.h, m) };
    const mon = eback(seg(tt, 1.6, 2.3));
    if (mon > 0) {
      const extra = seg(tt, 6.5, 7.2) * (1 - seg(tt, 8.6, 9.4));
      for (let i = 3; i >= 1; i--) {
        if (extra <= 0) break;
        ctx.globalAlpha = fadeAll * extra * (0.55 - i * 0.12);
        box(ctx, M.x + i * 8, M.y - i * 14, M.w, M.h, { r: 10, stroke: C.muted, dash: [8, 7], lw: 2 });
      }
      // stand
      const st = 1 - seg(tt, 8.8, 9.4);
      if (st > 0) {
        ctx.globalAlpha = fadeAll * st * Math.min(1, mon);
        ctx.setLineDash([8, 7]); ctx.strokeStyle = C.muted; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(480, M.y + M.h); ctx.lineTo(480, M.y + M.h + 40); ctx.moveTo(420, M.y + M.h + 42); ctx.lineTo(540, M.y + M.h + 42); ctx.stroke();
        ctx.setLineDash([]);
      }
      // picture on the primary plane
      const pic = seg(tt, 3.2, 3.7) * (1 - m);
      ctx.globalAlpha = fadeAll * pic;
      if (pic > 0) mockDesktop(ctx, R.x, R.y, R.w, R.h, { r: 8 });
      // cursor with hotspot
      const cur = seg(tt, 4.2, 4.6) * (1 - m);
      if (cur > 0) {
        ctx.globalAlpha = fadeAll * cur;
        const cx = R.x + R.w * (0.55 + 0.12 * Math.sin(tt * 1.3)), cy = R.y + R.h * (0.5 + 0.1 * Math.cos(tt * 1.7));
        drawCursor(ctx, cx, cy, 1);
        ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 7); ctx.fill();
      }
      // outline: dashed while virtual, solid gold as the window
      ctx.globalAlpha = fadeAll * Math.min(1, mon);
      const glow = m > 0.99 ? 0.6 + 0.4 * Math.sin((tt - 11) * 2.2) : 1;
      box(ctx, R.x, R.y, R.w, R.h, { r: lerp(10, 2, m), stroke: m > 0.5 ? C.gold : C.muted, dash: m > 0.5 ? [] : [8, 7], lw: lerp(2.5, 3, m) });
      if (m > 0.99) { ctx.globalAlpha = fadeAll * (glow - 0.4); box(ctx, R.x - 3, R.y - 3, R.w + 6, R.h + 6, { r: 4, stroke: C.gold, lw: 1.5 }); }
    }

    // part labels, kept outside the monitor so nothing covers them
    const chips = [
      [2.4, 'left', 215, 'CRTC', 'the display controller'],
      [3.2, 'left', 287, 'primary plane', 'the picture'],
      [4.2, 'left', 359, 'cursor plane', 'with a hotspot'],
      [5.2, 'right', 215, 'connector', 'EDID: 1536 × 960, 120 Hz'],
      [6.5, 'right', 287, '× 4 outputs', 'one per window'],
    ];
    const chipsOut = 1 - seg(tt, 8.4, 9.2);
    for (const [at, side, y, a, b] of chips) {
      const p = eout(seg(tt, at, at + 0.4)) * chipsOut;
      if (p <= 0) continue;
      ctx.globalAlpha = fadeAll * p;
      const x = side === 'left' ? 270 - (1 - p) * 20 : 690 + (1 - p) * 20;
      const al = side === 'left' ? 'right' : 'left';
      txt(ctx, a, x, y - 10, { size: 17, weight: 700, align: al, color: C.fg });
      txt(ctx, b, x, y + 12, { size: 13, weight: 500, align: al, color: C.muted, font: b.startsWith('EDID') ? MONO : BODY });
      ctx.strokeStyle = C.line; ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (side === 'left') { ctx.moveTo(278, y); ctx.lineTo(M.x - 6, y); } else { ctx.moveTo(M.x + M.w + 6, y); ctx.lineTo(682, y); }
      ctx.stroke();
    }

    const lab = seg(tt, 11, 11.6);
    if (lab > 0) {
      ctx.globalAlpha = fadeAll * lab;
      pill(ctx, 'the same monitor, as the viewer\'s window on Windows', 480, 575, { size: 14, fill: C.bg, stroke: C.gold, color: C.gold });
    }
    ctx.globalAlpha = 1;
  });
  let v = null;
  if (f) { v = useVideo(f, 'gnome', 5); }
}

function drawCursor(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 19); ctx.lineTo(4.5, 15); ctx.lineTo(8, 22); ctx.lineTo(11, 20.5);
  ctx.lineTo(7.5, 14); ctx.lineTo(13, 13.5); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- damage demo
{
  const files = { x: 60, y: 70, w: 400, h: 300 };
  const term = { x: 500, y: 150, w: 400, h: 260 };
  const rows = ['Home', 'Recent', 'Starred', 'Documents', 'Music', 'Trash'];
  const folders = ['Code', 'Notes', 'Pics', 'Music', 'Videos', 'Downloads'];
  let pointer = null, lastPointer = null, drag = null, lastSec = -1, lastBlink = -1;
  let hover = null, selRow = 0, selFolder = -1;
  let idleSince = 0, readoutAt = 0, sent = 0, refreshes = 0;
  const readout = document.getElementById('damage-readout');
  const counter = document.getElementById('damage-count');
  const plane = document.getElementById('cursor-plane');
  const pending = [];
  let bucket = [], shown = [], bucketAt = 0;
  const add = (x, y, w, h) => pending.push({ x, y, w, h });
  const inside = (p, r) => p[0] > r.x && p[0] < r.x + r.w && p[1] > r.y && p[1] < r.y + r.h;

  // everything that changes on hover, with the rectangle it repaints
  const items = () => [
    ...rows.map((s, i) => ({ id: 'row' + i, win: files, x: 66, y: 114 + i * 30, w: 118, h: 26 })),
    ...folders.map((s, i) => ({ id: 'dir' + i, win: files, x: 206 + (i % 3) * 82, y: 124 + Math.floor(i / 3) * 86, w: 74, h: 78 })),
    { id: 'open', win: files, x: 350, y: 326, w: 96, h: 32 },
    { id: 'fclose', win: files, x: 425, y: 80, w: 24, h: 24 },
    { id: 'tclose', win: term, x: term.x + term.w - 30, y: term.y + 4, w: 24, h: 22 },
  ];
  const itemAt = p => {
    if (!p) return null;
    const win = inside(p, term) ? term : inside(p, files) ? files : null;
    return items().find(it => it.win === win && inside(p, it)) || null;
  };
  const repaint = id => { const it = items().find(i => i.id === id); if (it) add(it.x - 2, it.y - 2, it.w + 4, it.h + 4); };

  const f = figure('fig-damage', (ctx, t, dt) => {
    // auto pointer when the reader is not using the figure
    let p = pointer;
    if (!p && t - idleSince > 1.5) {
      const a = t * 0.6;
      p = [480 + 330 * Math.sin(a), 300 + 170 * Math.sin(a * 1.7 + 0.6)];
    }
    // clock in the top bar, once a second
    const now = new Date(), sec = now.getSeconds();
    if (sec !== lastSec) { if (lastSec >= 0) add(430, 4, 100, 18); lastSec = sec; }
    // terminal cursor blink
    const blink = Math.floor(t / 0.53) % 2;
    if (blink !== lastBlink) { add(term.x + 32, term.y + 196, 12, 20); lastBlink = blink; }
    // hover highlights
    const h = itemAt(p), hid = h && h.id;
    if (hid !== hover) { repaint(hover); repaint(hid); hover = hid; }
    // the cursor only costs something without a cursor plane
    if (p && lastPointer && (p[0] !== lastPointer[0] || p[1] !== lastPointer[1]) && !plane.checked) {
      add(lastPointer[0] - 2, lastPointer[1] - 2, 18, 26);
      add(p[0] - 2, p[1] - 2, 18, 26);
    }
    lastPointer = p ? [p[0], p[1]] : null;

    const frameRects = pending.splice(0);
    // one outline around all damage of the last 0.1 s, refreshed 10 times a second
    bucket.push(...frameRects);
    if (t - bucketAt >= 0.1) {
      bucketAt = t;
      shown = bucket.length ? [bucket.reduce((a, r) => {
        const x = Math.min(a.x, r.x), y = Math.min(a.y, r.y);
        return { x, y, w: Math.max(a.x + a.w, r.x + r.w) - x, h: Math.max(a.y + a.h, r.y + r.h) - y };
      })] : [];
      bucket = [];
    }

    // draw the desktop
    const g = ctx.createLinearGradient(0, 0, 960, 540);
    g.addColorStop(0, '#3a3f9e'); g.addColorStop(1, '#2a6f93');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = '#0d0d12'; ctx.fillRect(0, 0, 960, 26);
    txt(ctx, 'Activities', 16, 13, { size: 12, align: 'left', color: '#ddd', font: BODY, weight: 600 });
    txt(ctx, now.toLocaleTimeString('en-GB'), 480, 13, { size: 12, color: '#eee', font: BODY, weight: 700 });

    // files window: sidebar on the left, folder view on the right
    const F = files;
    box(ctx, F.x, F.y, F.w, F.h, { r: 10, fill: '#fafafa' });
    box(ctx, F.x, F.y, 130, F.h, { r: [10, 0, 0, 10], fill: '#ebebed' });
    txt(ctx, 'Files', F.x + 65, F.y + 22, { size: 13, color: '#222', font: BODY, weight: 700 });
    box(ctx, 290, 80, 70, 24, { r: 6, fill: '#ebebed' });
    txt(ctx, 'Home', 325, 92, { size: 12, color: '#333', font: BODY, weight: 600 });
    ctx.fillStyle = '#e2e2e2'; ctx.fillRect(F.x + 130, F.y + 44, F.w - 130, 1);
    const close = (it, on, bg, fg) => {
      ctx.beginPath(); ctx.arc(it.x + it.w / 2, it.y + it.h / 2, 9, 0, 2 * Math.PI);
      ctx.fillStyle = on ? bg : 'rgba(128,128,128,0.18)'; ctx.fill();
      txt(ctx, '×', it.x + it.w / 2, it.y + it.h / 2 + 1, { size: 14, color: on ? '#fff' : fg, font: BODY, weight: 600 });
    };
    for (const it of items()) {
      const on = it.id === hover;
      if (it.id.startsWith('row')) {
        const i = +it.id.slice(3), sel = i === selRow;
        if (sel || on) box(ctx, it.x, it.y, it.w, it.h, { r: 6, fill: sel ? (on ? '#cfcfd6' : '#d8d8de') : '#e0e0e5' });
        txt(ctx, rows[i], it.x + 12, it.y + it.h / 2, { size: 12, color: '#333', align: 'left', font: BODY, weight: sel ? 700 : 500 });
      } else if (it.id.startsWith('dir')) {
        const i = +it.id.slice(3), sel = i === selFolder;
        if (sel || on) box(ctx, it.x, it.y, it.w, it.h, { r: 8, fill: sel ? '#d3e3f8' : '#ececf0' });
        box(ctx, it.x + 11, it.y + 8, 24, 10, { r: 3, fill: '#5b8bc8' });
        box(ctx, it.x + 11, it.y + 12, 52, 38, { r: 5, fill: '#6f9fd8' });
        txt(ctx, folders[i], it.x + it.w / 2, it.y + 64, { size: 11, color: '#333', font: BODY, weight: 500 });
      } else if (it.id === 'open') {
        box(ctx, it.x, it.y, it.w, it.h, { r: 6, fill: on ? '#3584e4' : '#e0e0dc' });
        txt(ctx, 'Open', it.x + it.w / 2, it.y + it.h / 2, { size: 13, color: on ? '#fff' : '#333', font: BODY, weight: 600 });
      } else if (it.id === 'fclose') close(it, on, '#c01c28', '#333');
    }

    // terminal
    box(ctx, term.x, term.y, term.w, term.h, { r: 8, fill: '#1d1f27' });
    box(ctx, term.x, term.y, term.w, 30, { r: [8, 8, 0, 0], fill: '#2a2d38' });
    txt(ctx, 'Terminal · drag me', term.x + term.w / 2, term.y + 15, { size: 12, color: '#bbb', font: BODY, weight: 600 });
    close(items().at(-1), hover === 'tclose', '#c01c28', '#bbb');
    const lines = ['$ uname -r', '6.18.64.2-microsoft-standard-WSL2', '$ cat /sys/class/drm/card0/status', 'connected', '$ ls /dev/dri', 'by-path  card0  renderD128', '$ '];
    lines.forEach((s, i) => txt(ctx, s, term.x + 16, term.y + 52 + i * 24, { size: 12.5, color: i % 2 ? '#9fe3b0' : '#e8e8e8', align: 'left', font: MONO, weight: 500 }));
    if (blink) { ctx.fillStyle = '#e8e8e8'; ctx.fillRect(term.x + 34, term.y + 198, 9, 16); }

    // damage flashes
    ctx.strokeStyle = C.orange; ctx.lineWidth = 2;
    for (const d of shown) ctx.strokeRect(d.x, d.y, d.w, d.h);
    if (p) drawCursor(ctx, p[0], p[1], 1.1);

    // counters: frames that carried a change against the refreshes a real monitor would read
    refreshes += Math.min(dt, 0.1) * 120;
    if (frameRects.length) {
      sent++;
      counter.animate([{ color: C.gold }, { color: C.muted }], { duration: 400 });
    }
    counter.textContent = `frames sent: ${sent} of ${Math.floor(refreshes)} refreshes`;
    if (frameRects.length && t - readoutAt > 0.12) {
      readoutAt = t;
      const area = frameRects.reduce((s, r) => s + r.w * r.h, 0);
      const pct = Math.min(100, 100 * area / (960 * 540));
      readout.textContent = `last frame: ${frameRects.length} rectangle${frameRects.length > 1 ? 's' : ''}, ${pct < 0.1 ? pct.toFixed(2) : pct.toFixed(1)}% of the screen`;
    }
  });

  if (f) {
    f.cv.addEventListener('pointermove', e => {
      pointer = f.pt(e); idleSince = f.t;
      if (drag) {
        const old = { ...term };
        term.x = clamp(pointer[0] - drag[0], -200, 760); term.y = clamp(pointer[1] - drag[1], 26, 500);
        if (old.x !== term.x || old.y !== term.y) { add(old.x, old.y, old.w, old.h); add(term.x, term.y, term.w, term.h); }
      }
    });
    f.cv.addEventListener('pointerdown', e => {
      const p = f.pt(e), [x, y] = p;
      pointer = p; idleSince = f.t;
      if (x > term.x && x < term.x + term.w && y > term.y && y < term.y + 30) { drag = [x - term.x, y - term.y]; f.cv.setPointerCapture(e.pointerId); return; }
      const it = itemAt(p);
      if (it && it.id.startsWith('row')) { repaint('row' + selRow); selRow = +it.id.slice(3); repaint(it.id); }
      if (it && it.id.startsWith('dir')) { repaint('dir' + selFolder); selFolder = +it.id.slice(3); repaint(it.id); }
    });
    const end = () => { drag = null; };
    f.cv.addEventListener('pointerup', end);
    f.cv.addEventListener('pointercancel', end);
    f.cv.addEventListener('pointerleave', () => { if (!drag) { pointer = null; idleSince = f.t; } });
  }
}

// ---------------------------------------------------------------- pixel zoom -> GPU stack
{
  const P = { x: 1140.5, y: 610.5 };             // a pixel on the jellyfish, footage coordinates
  const snap = document.createElement('canvas');
  let snapped = false;
  const bars = [
    ['Linux app', 'OpenGL, Vulkan'],
    ['Mesa', 'd3d12 (OpenGL), dzn (Vulkan)'],
    ['/dev/dxg', 'the GPU device in the VM'],
    ['dxgkrnl', 'the Windows graphics kernel'],
    ['Direct3D 12 driver', 'from the GPU vendor'],
    ['GPU', 'the hardware'],
  ];
  const by = i => 40 + i * 66 + (i >= 3 ? 32 : 0);
  const LANE = 760;

  const f = figure('fig-stack', (ctx, t) => {
    const L = 16, tt = Math.min(t, 12.5);  // play once, then stay on the stack
    if (tt < 0.05) snapped = false;
    const k0 = 0.5, oy = -20;
    // zoom phase
    if (tt < 6.2) {
      if (tt >= 1.2 && !snapped && vready(v)) {
        snap.width = v.videoWidth; snap.height = v.videoHeight;
        snap.getContext('2d').drawImage(v, 0, 0);
        snapped = true;
      }
      const src = snapped ? snap : v;
      const z = Math.exp(Math.log(64) * eio(seg(tt, 1.2, 4.2)));
      const k = k0 * z;
      const c = eio(seg(tt, 1.2, 3.0));
      const cx = lerp(P.x * k0, 480, c), cy = lerp(P.y * k0 + oy, 280, c);
      if (src && (snapped || vready(v))) {
        ctx.save();
        ctx.imageSmoothingEnabled = k < 3;
        ctx.setTransform(ctx.getTransform().multiply(new DOMMatrix([k, 0, 0, k, cx - P.x * k, cy - P.y * k])));
        ctx.drawImage(src, 0, 0);
        ctx.restore();
      }
      if (k > 10) {
        // pixel grid
        ctx.strokeStyle = `rgba(0,26,40,${0.6 * seg(k, 10, 25)})`; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = mod(cx - k / 2, k); x < 960; x += k) { ctx.moveTo(x, 0); ctx.lineTo(x, 560); }
        for (let y = mod(cy - k / 2, k); y < 560; y += k) { ctx.moveTo(0, y); ctx.lineTo(960, y); }
        ctx.stroke();
      }
      // isolate the centre pixel, then turn it into the card
      const iso = seg(tt, 4.3, 5.0);
      if (iso > 0) {
        ctx.fillStyle = `rgba(${C.shade},${0.92 * iso})`;
        const s = k0 * 64;
        ctx.beginPath(); ctx.rect(0, 0, 960, 560); ctx.rect(480 + s / 2, 280 - s / 2, -s, s); ctx.fill('evenodd');
        box(ctx, 480 - s / 2, 280 - s / 2, s, s, { r: 2, stroke: C.gold, lw: 3 * iso });
        if (tt < 5.4) txt(ctx, 'one pixel of the frame', 480, 280 + s / 2 + 26, { size: 15, color: C.gold, weight: 600 });
      }
      const fly = eio(seg(tt, 5.3, 6.2));
      if (fly > 0) {
        ctx.fillStyle = `rgba(${C.shade},${fly})`; ctx.fillRect(0, 0, 960, 560);
        frameCard(ctx, lerp(480, LANE, fly), lerp(280, by(0) + 26, fly), lerp(32, 46, fly), { alpha: fly });
      }
      if (tt < 5.3) return;
    }

    // the stack
    ctx.setLineDash([7, 6]); ctx.strokeStyle = C.muted; ctx.lineWidth = 1.5;
    const dy = by(3) - 18;
    ctx.globalAlpha = seg(tt, 6.4, 7.0);
    ctx.beginPath(); ctx.moveTo(40, dy); ctx.lineTo(930, dy); ctx.stroke(); ctx.setLineDash([]);
    txt(ctx, 'WSL2 VM', 930, dy - 12, { size: 12, color: C.muted, align: 'right' });
    txt(ctx, 'Windows', 930, dy + 13, { size: 12, color: C.muted, align: 'right' });
    ctx.globalAlpha = 1;

    // card position on the lane
    const t0 = 7.4, per = 0.75;
    const prog = clamp((tt - t0) / per, 0, bars.length - 1);
    const i0 = Math.floor(prog), fr = prog - i0;
    const mv = eio(seg(fr, 0.45, 1));
    const cardY = lerp(by(i0) + 26, by(Math.min(bars.length - 1, i0 + 1)) + 26, mv);
    const at = fr < 0.45 || prog >= bars.length - 1 ? i0 : -1;

    bars.forEach(([a, b], i) => {
      const p = eback(seg(tt, 5.8 + i * 0.12, 6.3 + i * 0.12));
      if (p <= 0) return;
      ctx.globalAlpha = Math.min(1, p);
      const y = by(i), on = i === at && tt > t0 - 0.2, past = tt > t0 && i <= prog;
      box(ctx, 60, y, 580, 52, { r: 10, fill: i === 5 ? C.greenBg : C.card, stroke: on ? C.gold : past ? C.past : C.line, lw: on ? 2.5 : 2 });
      txt(ctx, a, 80, y + 26, { size: 18, weight: 700, align: 'left' });
      txt(ctx, b, 620, y + 26, { size: 13.5, weight: 500, align: 'right', color: C.muted, font: BODY });
      if (on) { ctx.setLineDash([4, 4]); ctx.strokeStyle = C.gold; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(644, y + 26); ctx.lineTo(LANE - 30, cardY); ctx.stroke(); ctx.setLineDash([]); }
      ctx.globalAlpha = 1;
    });
    // lane
    ctx.strokeStyle = C.line; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(LANE, by(0) + 26); ctx.lineTo(LANE, by(5) + 26); ctx.stroke();
    if (tt >= 6.2) frameCard(ctx, LANE, tt < t0 ? by(0) + 26 : cardY, 46, {});
    const end = seg(tt, t0 + per * 5 + 0.3, t0 + per * 5 + 0.9);
    if (end > 0) {
      ctx.globalAlpha = end;
      txt(ctx, 'now the frame is a texture in GPU memory, owned by the VM', 480, 520, { size: 16, color: C.gold });
      ctx.globalAlpha = 1;
    }
  });
  let v = null;
  if (f) v = useVideo(f, 'gnome', 5);
}

// ---------------------------------------------------------------- app to compositor: wl_shm against dma-buf
figure('fig-dmabuf', (ctx, t) => {
  const L = 3.2, tt = mod(t, L);
  const lab = (s, x, y, o = {}) => txt(ctx, s, x, y, { size: 12.5, color: C.muted, font: BODY, weight: 500, ...o });

  // top: upstream Mesa on WSL
  box(ctx, 10, 10, 940, 195, { r: 12, fill: C.bg, stroke: C.line });
  txt(ctx, 'upstream Mesa on WSL: wl_shm', 26, 28, { size: 14, align: 'left', color: C.red, weight: 700 });
  lab('GPU', 26, 80, { align: 'left' }); lab('CPU', 26, 162, { align: 'left' });
  const boxesTop = [[130, 60, 140, "app's buffer"], [410, 142, 140, 'wl_shm buffer'], [700, 60, 140, "compositor's copy"]];
  for (const [x, y, w, s] of boxesTop) { box(ctx, x, y, w, 40, { r: 8, fill: C.card, stroke: C.line }); lab(s, x + w / 2, y - 10, { color: C.fg, weight: 600 }); }
  const down = [[200, 80], [200, 162], [480, 162]], up = [[480, 162], [770, 162], [770, 80]];
  const line = (pts, color, dash) => { ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.setLineDash(dash || []); ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); ctx.setLineDash([]); };
  line(down, C.line, [6, 6]); line(up, C.line, [6, 6]);
  lab('copied to the CPU', 212, 121, { align: 'left', color: C.red, weight: 600 });
  lab('uploaded again', 758, 121, { align: 'right', color: C.orange, weight: 600 });
  lab('every frame, every window', 930, 190, { align: 'right' });
  const pathAt = (pts, q) => {
    const a = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), b = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
    const d = q * (a + b);
    return d <= a ? [lerp(pts[0][0], pts[1][0], d / a), lerp(pts[0][1], pts[1][1], d / a)]
      : [lerp(pts[1][0], pts[2][0], (d - a) / b), lerp(pts[1][1], pts[2][1], (d - a) / b)];
  };
  let p = tt < 1.4 ? pathAt(down, eio(seg(tt, 0.2, 1.3))) : pathAt(up, eio(seg(tt, 1.5, 2.6)));
  frameCard(ctx, p[0], p[1], 36, { alpha: eout(seg(tt, 0, 0.2)) * (1 - seg(tt, 2.8, 3.1)) });

  // bottom: dma-buf through dxgdrm
  box(ctx, 10, 220, 940, 200, { r: 12, fill: C.bg, stroke: C.line });
  txt(ctx, 'weaselway: dma-buf through dxgdrm', 26, 238, { size: 14, align: 'left', color: C.green, weight: 700 });
  lab('GPU', 26, 300, { align: 'left' }); lab('socket', 26, 378, { align: 'left' });
  box(ctx, 130, 280, 140, 40, { r: 8, fill: C.card, stroke: C.line }); lab('app', 200, 270, { color: C.fg, weight: 600 });
  box(ctx, 700, 280, 140, 40, { r: 8, fill: C.card, stroke: C.line }); lab('compositor', 770, 270, { color: C.fg, weight: 600 });
  box(ctx, 400, 274, 160, 52, { r: 8, fill: C.card, stroke: C.gold }); lab('one GPU buffer', 480, 264, { color: C.gold, weight: 600 });
  const draws = 1 - seg(tt, 0.5, 1.0), reads = seg(tt, 2.0, 2.3) * (1 - seg(tt, 2.8, 3.1));
  arrow(ctx, 272, 300, 396, 300, { color: draws > 0.05 ? C.gold : C.line, head: 8 });
  lab('draws', 334, 288, { color: draws > 0.05 ? C.gold : C.muted });
  arrow(ctx, 698, 300, 564, 300, { color: reads > 0.05 ? C.green : C.line, head: 8 });
  lab('reads', 631, 288, { color: reads > 0.05 ? C.green : C.muted });
  frameCard(ctx, 480, 300, 40, { damage: draws });
  ctx.setLineDash([5, 6]); ctx.strokeStyle = C.line; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(200, 378); ctx.lineTo(770, 378); ctx.stroke(); ctx.setLineDash([]);
  lab('Wayland', 480, 402);
  const q = eio(seg(tt, 0.8, 2.0));
  if (tt > 0.7 && tt < 2.2) pill(ctx, 'dma-buf fd + fence', lerp(260, 700, q), 378, { size: 12, font: MONO, weight: 500, fill: C.greenBg, stroke: C.green, color: C.green, pad: 9 });
});

// ---------------------------------------------------------------- the CPU copy
{
  const A = [190, 135], B = [190, 395], S = [480, 395], D = [770, 395], E = [770, 135];
  const along = (pts, p) => {
    const lens = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); tot += l; }
    let d = p * tot;
    for (let i = 0; i < lens.length; i++) {
      if (d <= lens[i]) { const q = d / lens[i]; return [lerp(pts[i][0], pts[i + 1][0], q), lerp(pts[i][1], pts[i + 1][1], q)]; }
      d -= lens[i];
    }
    return pts[pts.length - 1];
  };
  const path = (ctx, pts, color, dash, lw = 3) => {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash || []); ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); ctx.setLineDash([]);
  };
  const partial = (pts, p) => {
    const out = [pts[0]];
    const lens = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); tot += l; }
    let d = p * tot;
    for (let i = 0; i < lens.length; i++) {
      if (d >= lens[i]) { out.push(pts[i + 1]); d -= lens[i]; } else { out.push(along([pts[i], pts[i + 1]], d / lens[i])); break; }
    }
    return out;
  };

  figure('fig-copy', (ctx, t) => {
    const L = 7.5, tt = mod(t, L);
    box(ctx, 30, 20, 900, 165, { r: 14, fill: C.bg, stroke: C.line });
    txt(ctx, 'GPU memory', 48, 40, { size: 13, color: C.muted, align: 'left' });
    box(ctx, 30, 285, 900, 160, { r: 14, fill: C.bg, stroke: C.line });
    txt(ctx, 'system memory', 48, 305, { size: 13, color: C.muted, align: 'left' });
    box(ctx, 80, 52, 220, 116, { r: 10, fill: C.card, stroke: C.line });
    txt(ctx, "compositor's frame", 190, 74, { size: 15, weight: 700 });
    txt(ctx, 'in the VM', 190, 95, { size: 12, color: C.muted, font: BODY, weight: 500 });
    box(ctx, 660, 52, 220, 116, { r: 10, fill: C.card, stroke: C.line });
    txt(ctx, "viewer's texture", 770, 74, { size: 15, weight: 700 });
    txt(ctx, 'on Windows', 770, 95, { size: 12, color: C.muted, font: BODY, weight: 500 });
    box(ctx, 370, 312, 220, 116, { r: 10, fill: C.card, stroke: C.line });
    txt(ctx, 'shared memory', 480, 334, { size: 15, weight: 700 });
    txt(ctx, 'set up by WSL for WSLg', 480, 355, { size: 12, color: C.muted, font: BODY, weight: 500 });

    const down = [A, B, S], up = [S, D, E];
    path(ctx, down, C.line, [6, 6]); path(ctx, up, C.line, [6, 6]);
    const pd = eio(seg(tt, 0.6, 2.8)), pu = eio(seg(tt, 3.3, 5.1));
    if (pd > 0) path(ctx, partial(down, pd), C.red, [], 3);
    if (pu > 0) path(ctx, partial(up, pu), C.orange, [], 3);
    txt(ctx, 'read back', 212, 226, { size: 15, align: 'left', color: pd > 0 ? C.red : C.muted, weight: 700 });
    txt(ctx, 'by weaselwayd', 212, 246, { size: 12, align: 'left', color: C.muted, font: BODY, weight: 500 });
    txt(ctx, 'upload', 792, 226, { size: 15, align: 'left', color: pu > 0 ? C.orange : C.muted, weight: 700 });
    txt(ctx, 'by the viewer', 792, 246, { size: 12, align: 'left', color: C.muted, font: BODY, weight: 500 });

    // counter and frame budget
    const ms = 6 * pd;
    txt(ctx, `${ms.toFixed(1)} ms`, 480, 212, { size: 38, weight: 700, color: pd >= 1 ? C.red : C.fg });
    const bx = 360, bw = 240;
    box(ctx, bx, 238, bw, 12, { r: 6, fill: C.card });
    box(ctx, bx, 238, bw * Math.min(1, ms / 8.33), 12, { r: 6, fill: C.red });
    txt(ctx, 'of the 8.3 ms a frame has at 120 Hz', 480, 264, { size: 12, color: C.muted, font: BODY, weight: 500 });

    let pos, alpha = 1;
    if (tt < 0.6) { pos = A; alpha = eout(seg(tt, 0, 0.4)); }
    else if (tt < 3.3) pos = along(down, pd);
    else pos = along(up, pu);
    if (tt > 6.4) alpha = 1 - seg(tt, 6.4, 7.0);
    frameCard(ctx, pos[0], pos[1], 46, { alpha, damage: 1 });
  });

  const res = document.getElementById('calc-res'), hz = document.getElementById('calc-hz'), out = document.getElementById('calc-out');
  const calc = () => {
    const [w, h] = res.value.split('x').map(Number), r = +hz.value;
    const mb = w * h * 4 / 1e6, gbs = w * h * 4 * r / 1e9;
    out.innerHTML = `Each full frame is <strong>${mb.toFixed(1)} MB</strong>. At ${r} Hz that is <strong>${gbs.toFixed(2)} GB/s</strong> read back from the GPU, and the same amount uploaded to it again, whenever the whole screen changes.`;
  };
  if (res) { res.addEventListener('change', calc); hz.addEventListener('change', calc); calc(); }
}

// ---------------------------------------------------------------- catching the VMBus message
{
  const X0 = 250, X1 = 690, PY = 135, HOOK = 600, SPEED = 170, MSG = 300, REPLY = 400;
  let scen = null, auto = 0;   // auto: 0 = run "off" first, 1 = then "on", 2 = done
  const start = (mode, t) => { scen = { mode, t0: t }; };
  const f = figure('fig-catch', (ctx, t) => {
    if (!scen && auto === 0 && t > 0.8) { start('off', t); auto = 1; }
    if (scen && scen.mode === 'off' && auto === 1 && t - scen.t0 > 7.5) { start('on', t); auto = 2; }
    const on = scen ? scen.mode === 'on' : false;
    const st = scen ? t - scen.t0 : -1;

    // boxes
    box(ctx, 20, 70, 230, 130, { r: 12, fill: C.bg, stroke: C.win, lw: 2 });
    txt(ctx, 'viewer (Windows)', 135, 96, { size: 16, weight: 700 });
    txt(ctx, 'D3DKMTDuplicateHandle', 135, 130, { size: 13, font: MONO, weight: 500, color: C.fg });
    txt(ctx, 'texture → VM', 135, 152, { size: 12, color: C.muted, font: BODY, weight: 500 });
    box(ctx, X1, 70, 250, 130, { r: 12, fill: C.bg, stroke: C.line, lw: 2 });
    txt(ctx, 'dxgkrnl driver', X1 + 125, 106, { size: 16, weight: 700 });
    txt(ctx, 'in the WSL kernel', X1 + 125, 130, { size: 12, color: C.muted, font: BODY, weight: 500 });

    // dxgdrm and weaselwayd, with the dashed link between them behind the pipe
    const dOn = on ? 1 : 0.35;
    if (on && st > 3.2) { ctx.setLineDash([4, 5]); ctx.strokeStyle = C.gold + '88'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(HOOK, 62); ctx.lineTo(HOOK, 300); ctx.stroke(); ctx.setLineDash([]); }
    ctx.globalAlpha = dOn;
    box(ctx, HOOK - 80, 8, 160, 54, { r: 10, fill: C.card, stroke: on ? C.gold : C.muted, lw: 2, dash: on ? [] : [5, 5] });
    txt(ctx, 'dxgdrm', HOOK, 27, { size: 16, weight: 700, color: on ? C.gold : C.muted });
    txt(ctx, on ? 'kprobes on VMBus' : 'not loaded', HOOK, 46, { size: 11.5, color: C.muted, font: BODY, weight: 500 });
    ctx.globalAlpha = 1;
    box(ctx, 470, 300, 260, 70, { r: 10, fill: C.card, stroke: C.line });
    txt(ctx, 'weaselwayd', 600, 322, { size: 15, weight: 700 });

    // pipe
    box(ctx, X0, PY - 20, X1 - X0, 40, { r: 6, fill: C.pipe, stroke: C.line });
    txt(ctx, 'VMBus', 300, PY + 38, { size: 13, color: C.muted, align: 'left' });

    // ordinary traffic
    for (let i = 0; i < 12; i++) {
      const x = X0 + mod(t * SPEED + i * 60, X1 - X0 + 40) - 20;
      if (x < X0 + 4 || x > X1 - 4) continue;
      ctx.fillStyle = C.blue; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.arc(x, PY + ((i * 7) % 3 - 1) * 7, 5, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // bin
    const bx = 815, byy = 300;
    ctx.strokeStyle = C.muted; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx - 28, byy); ctx.lineTo(bx - 22, byy + 60); ctx.lineTo(bx + 22, byy + 60); ctx.lineTo(bx + 28, byy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 34, byy - 6); ctx.lineTo(bx + 34, byy - 6); ctx.stroke();
    txt(ctx, 'dropped', bx, byy + 80, { size: 12, color: C.muted, font: BODY, weight: 500 });

    // Windows waiting for an answer
    const wx = 135, wy = 300;
    ctx.strokeStyle = C.card; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(wx, wy, 34, 0, 7); ctx.stroke();
    let waitLabel = 'waiting for an answer', waitColor = C.muted, waited = 0, center = '5.0 s';
    if (scen) {
      const answerAt = on ? (HOOK - X0) / MSG + 0.5 + (HOOK - X0) / REPLY : Infinity;
      waited = Math.min(st, 5, answerAt);
      if (st >= answerAt) { waitLabel = 'answered in time'; waitColor = C.green; center = '✓'; }
      else if (st >= 5) { waitLabel = 'gave up after 5 s'; waitColor = C.red; center = '✗'; }
      else center = `${(5 - waited).toFixed(1)} s`;
      ctx.strokeStyle = waitColor === C.muted ? C.gold : waitColor;
      ctx.beginPath(); ctx.arc(wx, wy, 34, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * waited / 5); ctx.stroke();
    }
    txt(ctx, center, wx, wy + 1, { size: center.length > 2 ? 17 : 24, weight: 700, color: waitColor === C.muted ? C.fg : waitColor });
    txt(ctx, waitLabel, wx, wy + 56, { size: 12.5, color: waitColor, font: BODY, weight: 600 });

    if (!scen) return;
    // the texture message
    const reach = ((on ? HOOK : X1) - X0) / MSG;
    let px, py, alpha = 1, grabbed = false;
    if (st < reach) { px = X0 + st * MSG; py = PY; }
    else if (!on) {
      const q = seg(st, reach + 0.6, reach + 1.4);
      px = lerp(X1 + 20, bx, eio(q)); py = lerp(PY, byy + 30, q * q);
      if (q >= 1) alpha = 1 - seg(st, reach + 1.4, reach + 1.8);
      if (st > reach) txt(ctx, 'dxgkrnl: unexpected host message', X1 + 125, 224, { size: 12, color: C.red, font: MONO, weight: 500 });
      if (st < reach + 0.6) { px = X1 + 20; py = PY; }
    } else {
      const q = eio(seg(st, reach, reach + 0.5));
      px = HOOK; py = lerp(PY, 35, q); grabbed = q >= 1;
      if (st > reach && st < reach + 0.5) { ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(HOOK, 62); ctx.lineTo(HOOK, py - 12); ctx.stroke(); }
    }
    if (!grabbed) {
      ctx.globalAlpha = alpha;
      box(ctx, px - 15, py - 11, 30, 22, { r: 4, fill: C.gold });
      ctx.fillStyle = C.bg; ctx.fillRect(px - 9, py - 5, 8, 5); ctx.fillRect(px + 1, py, 8, 5);
      ctx.globalAlpha = 1;
    } else {
      pill(ctx, 'shared texture', HOOK + 150, 35, { size: 12.5, fill: C.bg, stroke: C.green, color: C.green });
    }
    if (on && st > reach + 0.5) {
      const back = (st - reach - 0.5) * REPLY, rx = HOOK - back;
      if (rx > X0 + 10) pill(ctx, 'token 0x9f3c…41d7', rx, PY, { size: 11.5, font: MONO, fill: C.greenBg, stroke: C.green, color: C.green, pad: 8 });
      if (st > 3.2) {
        const a = seg(st, 3.2, 3.8);
        ctx.globalAlpha = a;
        txt(ctx, 'token 0x9f3c…41d7  →  fd 42', 600, 348, { size: 12.5, font: MONO, weight: 500, color: C.green });
        ctx.globalAlpha = 1;
      }
    }
  });
  if (f) {
    document.getElementById('catch-off').addEventListener('click', () => { auto = 2; start('off', f.t); });
    document.getElementById('catch-on').addEventListener('click', () => { auto = 2; start('on', f.t); });
  }
}

// ---------------------------------------------------------------- frame timing, heart-monitor style
{
  const Pw = 1 / 120, TS = 0.125, SLOW = 20, X0 = 150, X1 = 940, PW = X1 - X0;
  const ROW1 = 72, ROW2 = 162, GTOP = 232, GBOT = 392;
  let mode = 'own', simT = 0, vNext = 0.004, events = [], misses = [];
  let rng = 12345;
  const rand = () => (rng = (rng * 1103515245 + 12345) % 2147483648) / 2147483648;
  const jitter = () => (rand() + rand() + rand() - 1.5) * 0.0005;   // about ±0.25 ms
  const readout = document.getElementById('timing-readout');
  const setMode = m => {
    mode = m;
    document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    if (m === 'rate') {
      // same tempo, but a phase where frames are ready only 0.4 ms early
      const r0 = vNext + 0.0009, target = Math.ceil(r0 / Pw) * Pw - 0.0004;
      vNext += target - r0;
      if (vNext <= simT) vNext += Pw;
    }
  };
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  setMode('own');

  const spike = d => {
    const w = 0.00025;
    return Math.exp(-((d / w) ** 2)) - 0.25 * Math.exp(-(((d - 0.0006) / 0.0003) ** 2)) + 0.12 * Math.exp(-(((d - 0.0022) / 0.0008) ** 2));
  };
  const xOf = tt => X0 + (mod(tt, TS) / TS) * PW;

  figure('fig-timing', (ctx, t, dt) => {
    // simulate
    const end = simT + dt / SLOW;
    while (vNext <= end) {
      const v = vNext;
      const r = v + 0.0009 + jitter();
      const lead = Math.ceil(r / Pw) * Pw - r;
      const prev = events.length ? events[events.length - 1].lead : lead;
      const late = lead > prev + Pw / 2;
      events.push({ t: v, lead, late });
      if (late) misses.push(t);
      let P = mode === 'own' ? Pw * 1.02 : Pw;
      if (mode === 'lock') P += clamp(0.15 * (lead - 0.003), -0.0005, 0.0005);
      vNext = v + P;
    }
    simT = end;
    events = events.filter(e => e.t > simT - TS - 0.01);
    misses = misses.filter(m => m > t - 10);

    // labels and axes
    txt(ctx, 'Windows monitor', 14, ROW1 - 8, { size: 13, align: 'left', weight: 700, color: C.green });
    txt(ctx, 'vblank', 14, ROW1 + 10, { size: 11.5, align: 'left', color: C.muted, font: BODY, weight: 500 });
    txt(ctx, 'virtual monitor', 14, ROW2 - 8, { size: 13, align: 'left', weight: 700, color: C.gold });
    txt(ctx, 'dxgdrm vblank', 14, ROW2 + 10, { size: 11.5, align: 'left', color: C.muted, font: BODY, weight: 500 });
    txt(ctx, 'frame ready', 14, GTOP + 52, { size: 13, align: 'left', weight: 700 });
    txt(ctx, 'before the', 14, GTOP + 70, { size: 11.5, align: 'left', color: C.muted, font: BODY, weight: 500 });
    txt(ctx, 'Windows vblank', 14, GTOP + 86, { size: 11.5, align: 'left', color: C.muted, font: BODY, weight: 500 });
    const gy = ms => lerp(GBOT, GTOP, ms / (Pw * 1000));
    ctx.strokeStyle = C.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(X0, GBOT); ctx.lineTo(X1, GBOT); ctx.moveTo(X0, GTOP); ctx.lineTo(X1, GTOP); ctx.stroke();
    txt(ctx, '0', X0 - 8, GBOT, { size: 11, align: 'right', color: C.muted, font: BODY });
    txt(ctx, '8.3 ms', X0 - 8, GTOP, { size: 11, align: 'right', color: C.muted, font: BODY });
    ctx.setLineDash([5, 5]); ctx.strokeStyle = mode === 'lock' ? C.green : C.line;
    ctx.beginPath(); ctx.moveTo(X0, gy(3)); ctx.lineTo(X1, gy(3)); ctx.stroke(); ctx.setLineDash([]);
    txt(ctx, '3 ms', X0 - 8, gy(3), { size: 11, align: 'right', color: mode === 'lock' ? C.green : C.muted, font: BODY });

    // sweep traces: x is time modulo the screen width, the sweep overwrites the oldest data
    const now = simT, gap = TS * 0.04;
    const trace = (base, color, valueAt) => {
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.shadowColor = color; ctx.shadowBlur = 8;
      ctx.beginPath();
      let pen = false;
      for (let px = 0; px <= PW; px++) {
        const tp = (px / PW) * TS, age = mod(mod(now, TS) - tp, TS);
        if (age > TS - gap) { pen = false; continue; }
        const y = base - 38 * valueAt(now - age);
        if (pen) ctx.lineTo(X0 + px, y); else { ctx.moveTo(X0 + px, y); pen = true; }
      }
      ctx.stroke();
      ctx.restore();
    };
    const winVal = tt => { const k = Math.round(tt / Pw); return spike(tt - k * Pw); };
    const virtVal = tt => {
      let best = 1;
      for (const e of events) { const d = tt - e.t; if (Math.abs(d) < 0.004) best = Math.min(best, Math.abs(d)); }
      if (best === 1) return 0;
      const e = events.find(e => Math.abs(tt - e.t) === best);
      return spike(tt - e.t);
    };
    trace(ROW1, C.green, winVal);
    trace(ROW2, C.gold, virtVal);
    // sweep head
    const hx = xOf(now);
    ctx.fillStyle = C.sweep; ctx.fillRect(hx - 1, 30, 2, GBOT - 30);

    // lead graph
    for (const e of events) {
      const age = now - e.t;
      if (age < 0 || age > TS - gap) continue;
      const x = xOf(e.t), y = gy(e.lead * 1000);
      ctx.fillStyle = e.late ? C.red : C.fg;
      ctx.globalAlpha = 1 - 0.6 * (age / TS);
      ctx.beginPath(); ctx.arc(x, y, e.late ? 5.5 : 3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;

    const desc = { own: 'own clock, 2% off (100 ppm × 200)', rate: 'measured rate, phase left alone', lock: 'measured rate, vblank shifted to 3 ms' }[mode];
    readout.textContent = `${desc} · missed refreshes in the last 10 s: ${misses.length}`;
  });
}

// ---------------------------------------------------------------- four desktops on the beat
{
  const names = ['GNOME', 'KDE Plasma', 'Hyprland', 'niri'];
  const keys = ['gnome', 'kde', 'hyprland', 'niri'];
  const starts = [5, 5, 5, 13];
  const feats = ['keyboard, mouse, touchpad gestures', 'copy and paste, both ways', 'sound through PipeWire', 'up to four monitors', 'HDR that follows Windows'];
  const vids = [];
  const BEAT = 0.7;
  const drawDesk = (ctx, i, x, y, w, h) => {
    const v = vids[i];
    if (vready(v)) ctx.drawImage(v, WIN.x, WIN.y, WIN.w, WIN.h, x, y, w, h);
    else { ctx.fillStyle = C.card; ctx.fillRect(x, y, w, h); }
  };
  const f = figure('fig-desktops', (ctx, t) => {
    const L = 16, tt = Math.min(t, 9);    // play once, then stay on the grid
    const nb = Math.floor(tt / BEAT);
    const grid = eio(seg(tt, 7.0, 8.2));
    const cur = Math.min(nb, 9) % 4;
    const fade = 1 - seg(tt, L - 0.7, L);
    ctx.globalAlpha = fade;
    const slots = [[0, 0], [484, 0], [0, 304], [484, 304]];
    if (grid <= 0) {
      drawDesk(ctx, cur, 0, 0, 960, 600);
      pill(ctx, names[cur], 20, 568, { align: 'left', size: 15, fill: C.bg, stroke: C.gold, color: C.gold });
      // feature labels, one per beat from beat 4 on
      feats.forEach((s, i) => {
        const at = (4 + i) * BEAT, p = eout(seg(tt, at, at + 0.25)) * (1 - seg(tt, 6.6, 7.0));
        if (p <= 0) return;
        ctx.globalAlpha = fade * p;
        pill(ctx, s, 20 + (1 - p) * -20, 330 + i * 44, { align: 'left', size: 15, fill: C.scrim, stroke: C.line });
        ctx.globalAlpha = fade;
      });
    } else {
      for (let i = 0; i < 4; i++) {
        const [sx, sy] = slots[i];
        if (i === cur) {
          drawDesk(ctx, i, lerp(0, sx, grid), lerp(0, sy, grid), lerp(960, 476, grid), lerp(600, 296, grid));
        } else {
          ctx.globalAlpha = fade * grid;
          drawDesk(ctx, i, sx, sy, 476, 296);
          ctx.globalAlpha = fade;
        }
      }
      if (grid >= 1) for (let i = 0; i < 4; i++) pill(ctx, names[i], slots[i][0] + 12, slots[i][1] + 272, { align: 'left', size: 13, fill: C.bg, stroke: C.gold, color: C.gold });
    }
    // beat ticker
    if (tt < 7.0) {
      const ph = mod(tt, BEAT) / BEAT;
      ctx.fillStyle = C.gold; ctx.globalAlpha = fade * (1 - ph) * 0.9;
      ctx.fillRect(0, 596, 960, 4);
    }
    ctx.globalAlpha = 1;
  });
  if (f) keys.forEach((k, i) => vids.push(useVideo(f, k, starts[i])));
}

// ---------------------------------------------------------------- route bar
{
  const bar = document.getElementById('routebar'), card = document.getElementById('rb-card'), fill = document.getElementById('rb-fill');
  const stops = [...bar.querySelectorAll('.rb-stop')];
  const ids = stops.map(s => s.getAttribute('href').slice(1)), n = stops.length - 1;
  bar.style.setProperty('--n', n);
  const route = document.getElementById('fig-route');
  let raf = 0;
  const update = () => {
    raf = 0;
    const y = window.scrollY + window.innerHeight * 0.35;
    const tops = ids.map(id => document.getElementById(id).getBoundingClientRect().top + window.scrollY);
    bar.classList.toggle('show', route.getBoundingClientRect().bottom < 0);
    let i = 0;
    while (i < tops.length - 1 && tops[i + 1] <= y) i++;
    let p;
    if (y < tops[0]) p = 0;
    else if (i >= n) p = n;
    else p = i + eio(clamp(((y - tops[i]) / (tops[i + 1] - tops[i]) - 0.75) / 0.25));
    card.style.left = `calc(var(--pad) + (100% - 2 * var(--pad)) * ${p / n})`;
    fill.style.width = `${(p / n) * 100}%`;
    const here = Math.round(p);
    stops.forEach((s, k) => { s.classList.toggle('past', k <= p + 0.01); s.classList.toggle('here', k === here && y >= tops[0]); });
  };
  const req = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  update();
}
