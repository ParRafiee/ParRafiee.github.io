document.documentElement.classList.add('js');

// Profile links from window.LINKS; dim any button whose link is not set yet.
document.querySelectorAll('[data-link]').forEach((a) => {
  const url = (window.LINKS || {})[a.dataset.link];
  if (url) a.href = url;
  else a.classList.add('is-missing');
});

// Nav: hairline border once scrolled, mobile menu toggle.
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const toggle = document.getElementById('navToggle');
const links = document.getElementById('navLinks');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
});
links.addEventListener('click', (e) => {
  if (e.target.tagName === 'A') {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
});

// Publications: show all / show fewer.
const pubList = document.getElementById('pubList');
const pubToggle = document.getElementById('pubToggle');
pubToggle.addEventListener('click', () => {
  const expanded = pubList.classList.toggle('expanded');
  pubToggle.setAttribute('aria-expanded', expanded);
  pubToggle.firstChild.textContent = expanded ? 'Show fewer ' : 'Show all publications ';
  pubList.querySelectorAll('.is-extra').forEach((el) => el.classList.add('in'));
});

// Fade-in on scroll.
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
}

document.getElementById('year').textContent = new Date().getFullYear();

// Featured project charts: grouped bars by sample size, hover tooltip per bar.
const PROJECT_DATA = {
  methods: [
    { key: 'bcov', label: 'B-Cov' },
    { key: 'fiml', label: 'FIML' },
    { key: 'breg', label: 'B-Reg' },
  ],
  groups: ['50', '100', '200'],
  conv: { max: 1, label: true, ticks: [0, 0.5, 1], fmt: (v) => Math.round(v * 100) + '%',
          values: { bcov: [0.94, 0.97, 0.96], fiml: [0.37, 0.45, 0.52], breg: [0.85, 0.93, 0.93] } },
  mse:  { max: 2, ticks: [0, 1, 2], fmt: (v) => v.toFixed(2),
          values: { bcov: [0.09, 0.08, 0.06], fiml: [0.45, 0.88, 1.74], breg: [0.81, 0.18, 0.11] } },
};

document.querySelectorAll('.chart[data-chart]').forEach((el) => {
  const spec = PROJECT_DATA[el.dataset.chart];
  const { methods, groups } = PROJECT_DATA;
  const W = 420, H = 190, L = 40, R = 6, T = 18, B = 26;
  const iw = W - L - R, ih = H - T - B;
  const gw = iw / groups.length, bw = 24, gap = 2;
  const y = (v) => T + ih - (v / spec.max) * ih;
  const ns = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs) => { const n = document.createElementNS(ns, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

  const title = document.createElement('div');
  title.className = 'chart-title';
  title.textContent = el.dataset.title;
  el.appendChild(title);

  const svg = mk('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': el.getAttribute('aria-label') });
  spec.ticks.forEach((t) => {
    svg.appendChild(mk('line', { class: 'grid', x1: L, x2: W - R, y1: y(t), y2: y(t) }));
    const lab = mk('text', { class: 'tick', x: L - 6, y: y(t) + 4, 'text-anchor': 'end' });
    lab.textContent = spec.fmt(t);
    svg.appendChild(lab);
  });

  const tip = document.createElement('div');
  tip.className = 'chart-tip';
  el.appendChild(tip);

  groups.forEach((g, gi) => {
    const cx = L + gw * gi + gw / 2;
    const x0 = cx - (methods.length * bw + (methods.length - 1) * gap) / 2;
    methods.forEach((m, mi) => {
      const v = spec.values[m.key][gi];
      const x = x0 + mi * (bw + gap), top = y(v), h = T + ih - top;
      const r = Math.min(4, h);
      // Bar with 4px rounded top, square at the baseline.
      const d = `M${x},${T + ih} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${T + ih} Z`;
      const bar = mk('path', { class: 'bar', d, fill: `var(--m-${m.key})` });
      svg.appendChild(bar);
      if (spec.label && m.key === 'bcov') {
        const val = mk('text', { class: 'val', x: x + bw / 2, y: top - 5, 'text-anchor': 'middle' });
        val.textContent = spec.fmt(v);
        svg.appendChild(val);
      }
      const hit = mk('rect', { class: 'bar-hit', x: x - 1, y: T, width: bw + 2, height: ih });
      hit.addEventListener('mouseenter', () => {
        svg.querySelectorAll('.bar').forEach((b) => b.classList.toggle('dim', b !== bar));
        tip.innerHTML = `<b>${m.label}</b> · N = ${g}<br>${el.dataset.title.split(' (')[0]}: <b>${spec.fmt(v)}</b>`;
        const box = svg.getBoundingClientRect(), scale = box.width / W;
        tip.style.left = (x + bw / 2) * scale + 'px';
        tip.style.top = title.offsetHeight + 6 + top * scale + 'px';
        tip.classList.add('on');
      });
      hit.addEventListener('mouseleave', () => {
        svg.querySelectorAll('.bar').forEach((b) => b.classList.remove('dim'));
        tip.classList.remove('on');
      });
      svg.appendChild(hit);
    });
    const xl = mk('text', { class: 'xlab', x: cx, y: H - 6, 'text-anchor': 'middle' });
    xl.textContent = 'N = ' + g;
    svg.appendChild(xl);
  });
  el.appendChild(svg);
});


// EMA project: three-step animated explainer.
// 1) the 89 x 42 prompt grid, 2) one student's 42 reports, 3) the split into the
// student's average (between persons) and each report's distance from it (within persons).
(() => {
  const fig = document.getElementById('emaFig');
  if (!fig) return;
  const stage = fig.querySelector('.ema-stage');
  const capEl = fig.querySelector('.ema-cap');
  const stepDots = fig.querySelectorAll('.ema-dots i');
  const legend = fig.querySelector('.ema-legend');
  const ns = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => { const n = document.createElementNS(ns, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
  const txt = (parent, x, y, s, cls, anchor = 'start', extra = {}) => { const t = mk('text', { x, y, class: cls, 'text-anchor': anchor, ...extra }, parent); t.textContent = s; return t; };

  // Illustrative values (seeded so the picture is identical on every load): one student's
  // 42 reports with day-to-day drift, and the other 88 students' averages.
  let seed = 11;
  const rand = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const norm = () => { let u = 0, v = 0; while (!u) u = rand(); while (!v) v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const clamp = (v) => Math.min(0.94, Math.max(0.08, v));
  const dayFx = Array.from({ length: 14 }, () => norm() * 0.07);
  const VALS = Array.from({ length: 42 }, (_, i) => clamp(0.64 + dayFx[Math.floor(i / 3)] + norm() * 0.08));
  const MEAN = VALS.reduce((a, b) => a + b) / VALS.length;
  const OTHERS = Array.from({ length: 88 }, () => clamp(0.46 + norm() * 0.13));

  const N = 89, F = 27;                       // students; the focal student's row
  const X0 = 64, CW = 8, CG = 1, DG = 4;      // grid: cell width, gap within a day, gap between days
  const cellX = (i) => X0 + Math.floor(i / 3) * (3 * CW + 2 * CG + DG) + (i % 3) * (CW + CG);
  const TOP = 40, BOT = 276;                  // decomposition plot area
  const Y = (v) => BOT - (BOT - TOP) * v;
  const PX = (i) => 66 + Math.floor(i / 3) * 25.4 + (i % 3) * 7;
  const CX = 505, YM = Y(MEAN);

  const CAPS = [
    '89 students answered 3 random prompts a day for 14 days. Each cell is one prompt.',
    'Follow one student across all 42 prompts.',
    "Each report splits into two parts: the student's own average, compared across students (between persons), and the report's distance from that average (within persons).",
  ];
  const LABEL = "Animated illustration in three steps. First, a grid of 89 rows (students) by 42 columns (3 random prompts on each of 14 days). Second, one student's row becomes 42 momentary reports. Third, those reports are split into the student's own average, shown among the averages of all 89 students (between persons), and each report's distance from that average (within persons).";

  function drawGrid(svg) {
    const wrap = mk('g', {}, svg), lab = mk('g', {}, wrap), rows = [];
    for (let d = 0; d < 14; d++) txt(lab, cellX(d * 3) + 13, 22, String(d + 1), 'tick', 'middle');
    txt(lab, X0 - 8, 22, 'Day', 'tick', 'end');
    txt(lab, 40, 163, 'Students', 'tick', 'middle', { transform: 'rotate(-90 40 163)' });
    for (let r = 0; r < N; r++) {
      const g = mk('g', { opacity: 0 }, wrap);
      rows.push(g);
      for (let i = 0; i < 42; i++) mk('rect', { x: cellX(i), y: 30 + r * 3, width: CW, height: 2, class: 'ema-c' }, g);
    }
    return { wrap, lab, rows };
  }

  // Beeswarm: place each average at its height, nudged sideways until it doesn't overlap.
  function swarm(values, r, fixed) {
    const placed = [fixed], out = [];
    values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v).forEach(({ v, i }) => {
      const y = Y(v);
      for (const off of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6]) {
        const x = CX + off * (2 * r + 0.8);
        if (placed.every((p) => Math.hypot(p.x - x, p.y - y) > 2 * r + 0.5)) { placed.push({ x, y }); out[i] = { x, y }; return; }
      }
      out[i] = { x: CX, y };
    });
    return out;
  }

  function drawSplit(svg) {
    const axes = mk('g', { opacity: 0 }, svg);
    mk('line', { x1: 56, x2: 420, y1: BOT + 6, y2: BOT + 6, class: 'ema-axis' }, axes);
    txt(axes, PX(1), BOT + 22, 'Day 1', 'tick', 'middle');
    txt(axes, PX(40), BOT + 22, 'Day 14', 'tick', 'middle');
    txt(axes, 30, (TOP + BOT) / 2, 'Momentary impulsivity', 'tick', 'middle', { transform: `rotate(-90 30 ${(TOP + BOT) / 2})` });
    const mean = mk('line', { x1: 56, x2: 56, y1: YM, y2: YM, class: 'ema-mean', opacity: 0 }, svg);
    const sticks = VALS.map((_, i) => mk('line', { x1: PX(i), x2: PX(i), y1: YM, y2: YM, class: 'ema-stick', opacity: 0 }, svg));
    const column = mk('g', { opacity: 0 }, svg);
    txt(column, CX, TOP - 28, "89 students'", 'ema-hdr', 'middle');
    txt(column, CX, TOP - 8, 'averages', 'ema-hdr', 'middle');
    swarm(OTHERS, 2.5, { x: CX, y: YM }).forEach((p) => mk('circle', { cx: p.x, cy: p.y, r: 2.5, class: 'ema-other' }, column));
    const leader = mk('line', { x1: 424, x2: CX - 8, y1: YM, y2: YM, class: 'ema-leader', opacity: 0 }, svg);
    const fdot = mk('circle', { cx: 420, cy: YM, r: 4.6, class: 'ema-fdot', opacity: 0 }, svg);
    return { axes, mean, sticks, column, leader, fdot };
  }

  let run = 0;
  const speed = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
  const wait = (ms) => new Promise((res) => setTimeout(res, ms * speed));
  function tween(el, attrs, dur, delay, token) {
    return new Promise((res) => {
      const go = () => {
        const t0 = performance.now(), d = dur * speed;
        const step = (now) => {
          if (token !== run) return res();
          const t = d === 0 ? 1 : Math.min(1, Math.max(0, (now - t0) / d));
          const e = 1 - Math.pow(1 - t, 3);
          for (const k in attrs) el.setAttribute(k, attrs[k][0] + (attrs[k][1] - attrs[k][0]) * e);
          if (t < 1) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
      };
      delay * speed ? setTimeout(go, delay * speed) : go();
    });
  }
  function setStep(n) {
    capEl.textContent = CAPS[n - 1];
    stepDots.forEach((d, i) => d.classList.toggle('on', i < n));
  }

  async function play() {
    const token = ++run, alive = () => token === run;
    legend.classList.remove('on');
    const svg = mk('svg', { viewBox: '0 0 560 320', role: 'img', 'aria-label': LABEL });
    stage.replaceChildren(svg);
    const S = drawSplit(svg);
    const grid = drawGrid(svg);

    setStep(1);
    grid.rows.forEach((g, r) => tween(g, { opacity: [0, 1] }, 350, r * 14, token));
    await wait(2700); if (!alive()) return;

    setStep(2);
    grid.rows[F].querySelectorAll('rect').forEach((c) => c.classList.add('f'));
    grid.rows.forEach((g, r) => { if (r !== F) tween(g, { opacity: [1, 0.12] }, 500, 0, token); });
    await wait(1500); if (!alive()) return;

    tween(grid.lab, { opacity: [1, 0] }, 400, 0, token);
    grid.rows.forEach((g, r) => { if (r !== F) tween(g, { opacity: [0.12, 0] }, 400, 0, token); });
    const pts = [...grid.rows[F].children].map((c) => mk('circle', { cx: +c.getAttribute('x') + CW / 2, cy: +c.getAttribute('y') + 1, r: 1.5, class: 'ema-pt f' }, svg));
    grid.rows[F].setAttribute('opacity', 0);
    pts.forEach((p, i) => tween(p, { cx: [+p.getAttribute('cx'), PX(i)], cy: [+p.getAttribute('cy'), Y(VALS[i])], r: [1.5, 3.2] }, 900, i * 18, token));
    await wait(1700); if (!alive()) return;
    grid.wrap.remove();
    tween(S.axes, { opacity: [0, 1] }, 500, 0, token);
    await wait(700); if (!alive()) return;

    setStep(3);
    S.mean.setAttribute('opacity', 1);
    tween(S.mean, { x2: [56, 420] }, 800, 0, token);
    pts.forEach((p) => p.classList.remove('f'));
    S.sticks.forEach((s, i) => { s.setAttribute('opacity', 1); tween(s, { y2: [YM, Y(VALS[i])] }, 500, 400 + i * 10, token); });
    await wait(1600); if (!alive()) return;
    tween(S.column, { opacity: [0, 1] }, 600, 0, token);
    tween(S.fdot, { opacity: [0, 1], cx: [420, CX] }, 900, 200, token);
    tween(S.leader, { opacity: [0, 1] }, 400, 800, token);
    await wait(1100); if (!alive()) return;
    legend.classList.add('on');
  }

  fig.querySelector('.ema-replay').addEventListener('click', play);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries, io) => {
      if (entries[0].isIntersecting) { io.disconnect(); play(); }
    }, { threshold: 0.4 }).observe(stage);
  } else {
    play();
  }
})();
