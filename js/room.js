/* The room that builds itself.
   A tiny 3D renderer for boxes, drawn as SVG. Scroll drives one value p (0..1):
   plan view -> walls rise into 3D -> products drop in -> fit check -> PDF. */
(function(){
  const svg = document.querySelector('svg.room');
  if (!svg) return;
  const build = document.querySelector('.build');
  const stage = document.querySelector('.stage');
  const bands = [...document.querySelectorAll('.band')];
  const sizeChip = document.querySelector('.size-chip');
  const checkChip = document.querySelector('.check-chip');
  const pdf = document.querySelector('.pdf');
  const cue = null;

  /* ---------- math helpers ---------- */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const back = t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const smooth = (p, e0, e1) => { const t = clamp((p - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

  function shade(hex, amt){
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = amt < 0 ? 0 : 255, t = Math.abs(amt);
    r = Math.round((f - r) * t + r); g = Math.round((f - g) * t + g); b = Math.round((f - b) * t + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  /* ---------- the room (feet) ---------- */
  const W = 8, D = 6, H = 7, T = .35;   // width (x), depth (y), height, wall thickness
  const S = 34;                          // pixels per foot
  const cx = W / 2, cy = D / 2;
  let cam = { yaw: 0, elev: Math.PI / 2 };

  function P(x, y, z){
    const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    const dx = x - cx, dy = y - cy;
    const u = dx * c - dy * s;
    const v = dx * s + dy * c;
    return [u * S, v * Math.sin(cam.elev) * S - z * Math.cos(cam.elev) * S];
  }
  const depth = (x, y, z) => {
    const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    return ((x - cx) * s + (y - cy) * c) * Math.cos(cam.elev) + z * Math.sin(cam.elev) * .02;
  };
  const pts = arr => arr.map(p => P(...p).map(n => n.toFixed(1)).join(',')).join(' ');

  function boxSVG(x, y, z, w, d, h, col, op = 1, extra = ''){
    if (h <= 0.001 || op <= 0.001) return '';
    const top = shade(col, .1), sx = col, sy = shade(col, -.14);
    const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    let out = `<g opacity="${op.toFixed(3)}" ${extra}>`;
    if (s > 0.02) out += `<polygon fill="${sx}" stroke="${sx}" points="${pts([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]])}"/>`;
    if (c > 0.02) out += `<polygon fill="${sy}" stroke="${sy}" points="${pts([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]])}"/>`;
    out += `<polygon fill="${top}" stroke="${top}" points="${pts([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]])}"/>`;
    return out + '</g>';
  }
  const poly = (arr, attrs) => `<polygon points="${pts(arr)}" ${attrs}/>`;
  const line = (a, b, attrs) => { const p = P(...a), q = P(...b); return `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" ${attrs}/>`; };

  /* products: each drops in during its own window */
  const C = { wall:'#2F55E0', floor:'#2446C4', cream:'#F4EFE6', white:'#FBFAF6', wood:'#C98A4B', chrome:'#E6AE5C', coral:'#FC5444', glass:'#CFE6FF' };

  function scene(p, t){
    /* timeline */
    const kWall = easeInOut(seg(p, .17, .40));
    const kShower = back(seg(p, .40, .50)), kWC = back(seg(p, .45, .56)), kVan = back(seg(p, .50, .61)), kMir = easeOut(seg(p, .55, .64));
    const kFit = smooth(p, .62, .70), kFitOk = smooth(p, .70, .76);
    const kPdf = smooth(p, .80, .90);
    const drawIn = easeOut(clamp(t, 0, 1));   // first-load ramp for the plan lines

    /* camera: top-down plan -> 3D, then a slow turn */
    cam.elev = lerp(Math.PI / 2 * .985, Math.PI / 6.2, kWall);
    cam.yaw = lerp(0, Math.PI / 4.4, kWall) + lerp(0, .16, smooth(p, .62, 1));

    let s = '';
    /* floor slab */
    s += boxSVG(-T, -T, -.45, W + T, D + T, .45, C.floor);
    /* floor tiles */
    let g = '';
    for (let i = 1; i < W; i++) g += line([i, 0, 0.01], [i, D, 0.01], '');
    for (let j = 1; j < D; j++) g += line([0, j, 0.01], [W, j, 0.01], '');
    s += `<g stroke="rgba(255,255,255,.16)" stroke-width="1">${g}</g>`;

    /* clearance zones on the floor (under products) */
    if (kFit > 0) {
      const bad = 1 - kFitOk;
      const zc = bad > .5 ? C.coral : '#2BB673';
      const fillA = (.18 * kFit).toFixed(3);
      s += `<g opacity="${kFit.toFixed(3)}">` +
        poly([[4.9,2.25,.02],[6.5,2.25,.02],[6.5,4.25,.02],[4.9,4.25,.02]], `fill="${zc}" fill-opacity="${fillA}" stroke="${zc}" stroke-width="2.2" stroke-dasharray="7 6" stroke-linejoin="round"`) +
        poly([[1.95,3.4,.02],[3.75,3.4,.02],[3.75,5.4,.02],[1.95,5.4,.02]], `fill="${zc}" fill-opacity="${fillA}" stroke="${zc}" stroke-width="2.2" stroke-dasharray="7 6" stroke-linejoin="round"`) +
        `</g>`;
    }

    /* walls rise */
    const wh = H * kWall;
    if (wh > .01) {
      s += boxSVG(-T, -T, 0, W + T, T, wh, C.wall);
      s += boxSVG(-T, 0, 0, T, D, wh, C.wall);
      /* wall tile lines */
      let wl = '';
      for (let z = 1.4; z < wh; z += 1.4) {
        wl += line([0, 0.01, z], [W, 0.01, z], '');
        wl += line([0.01, 0, z], [0.01, D, z], '');
      }
      s += `<g stroke="rgba(255,255,255,.13)" stroke-width="1.2">${wl}</g>`;
    } else {
      /* plan view: wall outline drawn in */
      const L = (W + D) * 2;
      s += `<g fill="none" stroke="#F3F0EA" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(L*S).toFixed(0)}" stroke-dashoffset="${((1-drawIn)*L*S).toFixed(0)}">` +
        `<polyline points="${pts([[W,-T/2,0],[-T/2,-T/2,0],[-T/2,D,0]])}"/></g>`;
    }

    /* objects, depth sorted */
    const objs = [];
    const add = (o) => objs.push(o);
    const drop = k => (1 - k) * 4.5;
    // shower: tray + glass + head
    if (kShower > 0) {
      const z0 = drop(kShower);
      add({ d: depth(1.4, 1.3, 0), svg: boxSVG(0, 0, z0, 2.8, 2.6, .18, C.white, clamp(kShower * 1.4, 0, 1)) });
      add({ d: depth(2.8, 1.3, 1) + .5, svg: `<g opacity="${clamp(kShower*1.4,0,1).toFixed(3)}">` + poly([[2.8,0,z0+.18],[2.8,2.6,z0+.18],[2.8,2.6,z0+6.4],[2.8,0,z0+6.4]], `fill="${C.glass}" fill-opacity=".32" stroke="#fff" stroke-opacity=".9" stroke-width="2" stroke-linejoin="round"`) + `</g>` });
      add({ d: depth(1.3, .2, 6), svg: boxSVG(1.0, 0, 6.1 + z0 * .3, .6, .45, .1, C.chrome, clamp(kShower * 1.4, 0, 1)) + boxSVG(1.22, 0, 5.4 + z0 * .3, .14, .14, .8, C.chrome, clamp(kShower * 1.4, 0, 1)) });
    }
    // WC: tank + bowl + seat
    if (kWC > 0) {
      const z0 = drop(kWC), o = clamp(kWC * 1.4, 0, 1);
      add({ d: depth(5.7, .3, 1), svg: boxSVG(5.05, 0, 1.25 + z0, 1.3, .55, 1.5, C.white, o) });
      add({ d: depth(5.7, 1.3, 0) + .01, svg: boxSVG(5.15, .55, z0, 1.1, 1.65, 1.3, C.white, o) + boxSVG(5.1, .6, 1.3 + z0, 1.2, 1.65, .1, C.cream, o) });
    }
    // vanity: wood counter + basin + tap
    if (kVan > 0) {
      const z0 = drop(kVan), o = clamp(kVan * 1.4, 0, 1);
      const dv = depth(.9, 4.4, 2.5);
      add({ d: dv, svg: boxSVG(0, 3.3, 2.15 + z0, 1.9, 2.2, .6, C.wood, o) });
      add({ d: dv + .02, svg: boxSVG(.35, 3.7, 2.75 + z0, 1.25, 1.4, .5, C.white, o) + boxSVG(.5, 3.85, 3.2 + z0, .95, 1.1, .06, '#DCD6CA', o) });
      add({ d: dv + .03, svg: boxSVG(.1, 4.3, 2.75 + z0, .22, .2, .9, C.chrome, o) + boxSVG(.1, 4.3, 3.55 + z0, .6, .2, .12, C.chrome, o) });
    }
    // mirror on the left wall: an arch with a coral frame
    if (kMir > 0 && wh > 4) {
      const arch = (inset) => {
        const a = [], y0 = 3.55 + inset, y1 = 5.15 - inset, zb = 3.8 + inset, zt = 5.6;
        a.push([0.02, y0, zb]);
        const r = (y1 - y0) / 2, yc = (y0 + y1) / 2;
        for (let i = 0; i <= 14; i++) { const t = Math.PI - (i / 14) * Math.PI; a.push([0.02, yc + Math.cos(t) * r, zt + Math.sin(t) * r * 1.05 - inset * .4]); }
        a.push([0.02, y1, zb]);
        return a;
      };
      add({ d: -99, svg: `<g opacity="${kMir.toFixed(3)}">` + poly(arch(0), `fill="${C.coral}" stroke="${C.coral}" stroke-linejoin="round"`) + poly(arch(.16), `fill="url(#mirrorGrad)"`) + `</g>` });
    }
    objs.sort((a, b) => a.d - b.d).forEach(o => s += o.svg);

    /* dimension lines (front of the room) */
    const dimO = 1 - smooth(p, .30, .40);
    if (dimO > 0) {
      const off = .9, k = drawIn;
      s += `<g opacity="${dimO.toFixed(3)}" stroke="${C.coral}" stroke-width="2.4" stroke-linecap="round">` +
        line([0, D + off, 0], [W * k, D + off, 0], '') + line([0, D + off - .25, 0], [0, D + off + .25, 0], '') + (k > .98 ? line([W, D + off - .25, 0], [W, D + off + .25, 0], '') : '') +
        line([W + off, 0, 0], [W + off, D * k, 0], '') + line([W + off - .25, 0, 0], [W + off + .25, 0, 0], '') + (k > .98 ? line([W + off - .25, D, 0], [W + off + .25, D, 0], '') : '') +
        `</g>`;
      const a = P(W / 2, D + off + .7, 0), b = P(W + off + .75, D / 2, 0);
      s += `<g opacity="${(dimO * k).toFixed(3)}" fill="#F3D29B" font-size="15">` +
        `<text x="${a[0].toFixed(1)}" y="${a[1].toFixed(1)}" text-anchor="middle">8' 0"</text>` +
        `<text x="${b[0].toFixed(1)}" y="${b[1].toFixed(1)}" text-anchor="middle" dominant-baseline="middle">6' 0"</text></g>`;
    }
    return s;
  }

  const defs = `<defs><linearGradient id="mirrorGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3F6FB"/><stop offset=".55" stop-color="#C9D2DF"/><stop offset="1" stop-color="#E8EDF5"/></linearGradient></defs>`;
  svg.setAttribute('viewBox', '-250 -270 500 470');
  svg.setAttribute('stroke-linejoin', 'round');
  let lastSVG = '';
  function render(p, t){
    const out = defs + scene(p, t);
    if (out !== lastSVG) { svg.innerHTML = out; lastSVG = out; }
  }

  /* ---------- caption bands ---------- */
  /* split headlines into words, seeded so it looks the same on every load */
  function rng(seed){ let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  bands.forEach((b, bi) => {
    const r = rng(17 + bi * 31);
    b.querySelectorAll('[data-split]').forEach(el => {
      const text = el.textContent.trim();
      el.setAttribute('aria-label', text);
      const words = text.split(/\s+/);
      el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true" style="--th:${(i / words.length * .38 + r() * .05).toFixed(3)}">${w}</span>`).join(' ');
    });
    const [a, z] = b.dataset.range.split(',').map(Number);
    b._a = a; b._b = z; b._op = -1; b._k = -1;
  });

  function updateBands(p, loadK){
    bands.forEach((b, i) => {
      const a = b._a, z = b._b, f = Math.min(.02, (z - a) / 3);
      let op = (i === 0 ? 1 : smooth(p, a, a + f)) * (i === bands.length - 1 ? 1 : 1 - smooth(p, z - f, z));
      let k = clamp((p - a) / Math.min(.05, (z - a) * .35), 0, 1);
      if (i === 0) k = Math.max(k, loadK);
      if (Math.abs(op - b._op) > .004) { b.style.opacity = op.toFixed(3); b._op = op; b.style.visibility = op < .01 ? 'hidden' : 'visible'; b.style.pointerEvents = op > .5 ? 'auto' : 'none'; }
      if (Math.abs(k - b._k) > .008 || (k === 1 && b._k !== 1)) { b.style.setProperty('--k', k.toFixed(3)); b._k = k; }
    });
  }
  const chipState = {};
  function setO(el, key, v){ if (!el) return; if (chipState[key] === undefined || Math.abs(chipState[key] - v) > .004) { el.style.setProperty('--o', v.toFixed(3)); chipState[key] = v; } }
  let lastWarn = null;
  function updateChips(p, loadK){
    setO(sizeChip, 'size', Math.min(loadK, 1 - smooth(p, .30, .38)));
    setO(checkChip, 'check', smooth(p, .62, .68) * (1 - smooth(p, .80, .86)));
    const warn = p < .72;
    if (checkChip && warn !== lastWarn) {
      checkChip.classList.toggle('warn', warn);
      checkChip.querySelector('i').textContent = warn ? '!' : '✓';
      checkChip.querySelector('span').textContent = warn ? 'Checking space in front of the WC…' : 'Fits. 24 in free in front of the WC';
      lastWarn = warn;
    }
    setO(pdf, 'pdf', smooth(p, .80, .90));
    setO(cue, 'cue', 1 - smooth(p, .02, .06));
  }

  /* ---------- scroll drive: eased, rests when still ---------- */
  const rmQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let target = 0, shown = 0, rafId = null, lastTick = 0, onScreen = true;
  let loadK = 0, loadStart = null;

  function progress(){
    const r = build.getBoundingClientRect();
    const range = r.height - stage.offsetHeight;
    return clamp(-r.top / Math.max(1, range), 0, 1);
  }
  function tick(now){
    const dt = Math.min(100, now - (lastTick || now)); lastTick = now;
    if (loadStart === null) loadStart = now;
    loadK = easeOut(clamp((now - loadStart) / 1300, 0, 1));
    shown += (target - shown) * (1 - Math.pow(1 - .14, dt / 16.667));
    const settled = Math.abs(target - shown) < .0004 && loadK >= 1;
    if (settled) shown = target;
    render(shown, loadK);
    updateBands(shown, loadK);
    updateChips(shown, loadK);
    if (settled || !onScreen) { rafId = null; lastTick = 0; }
    else rafId = requestAnimationFrame(tick);
  }
  function kick(){ if (rafId === null) rafId = requestAnimationFrame(tick); }
  function onScroll(){ target = progress(); if (onScreen) kick(); }

  function applyMode(){
    const rm = rmQuery.matches;
    document.documentElement.classList.toggle('rm', rm);
    if (rm) {
      removeEventListener('scroll', onScroll);
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
      render(1, 1);
      bands.forEach(b => { b.style.opacity = 1; b.style.visibility = 'visible'; b.style.pointerEvents = 'auto'; b.style.setProperty('--k', 1); b._op = -1; b._k = -1; });
      [sizeChip, checkChip, cue].forEach(el => el && el.style.setProperty('--o', 0));
      if (pdf) pdf.style.setProperty('--o', 1);
      for (const k in chipState) delete chipState[k];
    } else {
      bands.forEach(b => { b.style.opacity = ''; b._op = -1; b._k = -1; });
      for (const k in chipState) delete chipState[k];
      addEventListener('scroll', onScroll, {passive: true});
      target = shown = progress();
      lastSVG = '';
      kick();
    }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { onScreen = es[0].isIntersecting; if (onScreen && !rmQuery.matches) { target = progress(); kick(); } }).observe(build);
  }
  addEventListener('resize', () => { if (!rmQuery.matches) { target = progress(); kick(); } }, {passive: true});
  rmQuery.addEventListener('change', applyMode);
  applyMode();
})();

/* ---------- the fit check demo ---------- */
(function(){
  const box = document.querySelector('#fitPlan');
  const range = document.querySelector('#fitRange');
  if (!box || !range) return;
  const out = document.querySelector('#fitOut');
  const verdict = document.querySelector('#fitVerdict');
  const NEED = 24;          // inches of free space wanted in front of the WC
  const WC = 28;            // WC depth in inches
  const PX = 3.2;           // px per inch
  const roomW = 60;         // inches
  function fmt(inches){ return Math.floor(inches / 12) + "' " + (inches % 12) + '"'; }
  let lastOk = null;
  function draw(){
    const depth = Number(range.value);          // room depth in inches
    const free = depth - WC;
    const ok = free >= NEED;
    const w = roomW * PX, h = depth * PX, ox = 20, oy = 20 + (84 - depth) * PX / 2;
    const col = ok ? '#1E8E5A' : '#D63A2B';
    const wcX = ox + w / 2 - 10 * PX, wcW = 20 * PX;
    const zoneH = Math.min(NEED, Math.max(0, free)) * PX;
    box.setAttribute('viewBox', `0 0 ${w + 40} ${86 * PX + 60}`);
    box.innerHTML =
      `<rect x="${ox}" y="${oy}" width="${w}" height="${h}" rx="6" fill="#EEF1FB" stroke="#0E1B55" stroke-width="5"/>` +
      `<g fill="none" stroke="#C7CEE8" stroke-width="1">${Array.from({length: Math.floor(depth / 12)}, (_, i) => `<line x1="${ox}" x2="${ox + w}" y1="${oy + (i + 1) * 12 * PX}" y2="${oy + (i + 1) * 12 * PX}"/>`).join('')}</g>` +
      `<rect x="${wcX}" y="${oy + h - zoneH}" width="${wcW}" height="${zoneH}" fill="${col}" fill-opacity=".14" stroke="${col}" stroke-width="2.5" stroke-dasharray="8 6"/>` +
      `<rect x="${wcX + 2 * PX}" y="${oy + 2}" width="${16 * PX}" height="${8 * PX}" rx="6" fill="#fff" stroke="#9AA3C2" stroke-width="2"/>` +
      `<rect x="${wcX + 3 * PX}" y="${oy + 8 * PX}" width="${14 * PX}" height="${20 * PX}" rx="${7 * PX}" fill="#fff" stroke="#9AA3C2" stroke-width="2"/>` +
      `<text x="${ox + w / 2}" y="${oy + h - zoneH / 2}" text-anchor="middle" dominant-baseline="middle" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="11" fill="${col}">${free > 0 ? free + ' in' : ''}</text>` +
      `<text x="${ox + w / 2}" y="${oy + h + 22}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="#4B4D5C">door side</text>`;
    out.textContent = fmt(depth);
    range.style.setProperty('--fill', ((depth - range.min) / (range.max - range.min) * 100) + '%');
    if (ok !== lastOk) {
      verdict.className = 'verdict ' + (ok ? 'ok' : 'bad');
      verdict.querySelector('i').textContent = ok ? '✓' : '!';
      lastOk = ok;
    }
    verdict.querySelector('span').textContent = ok
      ? `Fits. ${free} inches free in front of the WC.`
      : `Too tight. Only ${Math.max(0, free)} inches in front of the WC. You need about ${NEED}.`;
  }
  range.addEventListener('input', draw);
  draw();
})();
