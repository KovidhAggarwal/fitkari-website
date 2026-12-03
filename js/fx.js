/* Page motion: hero parallax, falling light drops, the coral measuring lines,
   the sideways product gallery, and soft parallax on big images.
   All driven by one rAF loop that rests when nothing changes. */
(function(){
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hero = document.querySelector('.hero, .b-hero');
  const lines = [...document.querySelectorAll('.mline, .track')];
  const pvs = [...document.querySelectorAll('[data-pv]')];
  const gallery = document.querySelector('.gallery');
  const gTrack = gallery && gallery.querySelector('.g-track');
  const cache = new Map();
  const set = (el, prop, v, eps = .002) => {
    const key = el; let m = cache.get(key); if (!m) { m = {}; cache.set(key, m); }
    if (m[prop] === undefined || Math.abs(m[prop] - v) > eps) { el.style.setProperty(prop, v.toFixed(prop === '--gx' ? 1 : 4)); m[prop] = v; }
  };

  /* measuring lines: set path length once */
  document.querySelectorAll('.mline path').forEach(p => {
    const len = Math.ceil(p.getTotalLength ? p.getTotalLength() : 2000);
    p.closest('.mline').style.setProperty('--len', len);
  });

  let gMax = 0;
  function measureGallery(){
    if (!gTrack) return;
    gMax = Math.max(0, gTrack.scrollWidth - innerWidth + 40);
  }
  const galleryOn = () => gallery && innerWidth > 860 && !rm.matches;

  let raf = null;
  function frame(){
    raf = null;
    const vh = innerHeight;
    if (hero) {
      const r = hero.getBoundingClientRect();
      set(hero, '--hp', clamp(-r.top / Math.max(1, r.height), 0, 1));
    }
    lines.forEach(el => {
      const r = el.getBoundingClientRect();
      set(el, '--d', clamp((vh * .92 - r.top) / (vh * .45), 0, 1));
    });
    pvs.forEach(el => {
      const r = el.getBoundingClientRect();
      set(el, '--pv', clamp((vh - r.top) / (vh + r.height), 0, 1));
    });
    if (galleryOn()) {
      const r = gallery.getBoundingClientRect();
      const range = r.height - vh;
      const p = clamp(-r.top / Math.max(1, range), 0, 1);
      set(gTrack, '--gx', p * gMax, .5);
    }
  }
  const kick = () => { if (raf === null) raf = requestAnimationFrame(frame); };
  function arm(){
    if (rm.matches) {
      removeEventListener('scroll', kick);
      lines.forEach(el => el.style.setProperty('--d', 1));
      if (hero) hero.style.setProperty('--hp', 0);
      cache.clear();
    } else {
      addEventListener('scroll', kick, {passive: true});
      cache.clear();
      kick();
    }
  }
  addEventListener('resize', () => { measureGallery(); cache.clear(); kick(); }, {passive: true});
  addEventListener('load', () => { measureGallery(); kick(); });
  rm.addEventListener('change', arm);
  measureGallery();
  arm();

  /* falling light drops in the hero: whisper level, pauses off-screen */
  const cv = document.getElementById('drops');
  if (cv && !rm.matches) {
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, drops = [], on = true, dropRaf = null, last = 0;
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    /* one soft glow drawn once per colour, then stamped for every drop */
    const sprite = col => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
    };
    const sprC = sprite('255,120,90'), sprG = sprite('240,190,110');
    function size(){
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, W / 22));
      let s = 7;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      drops = Array.from({length: n}, () => ({ x: rnd() * W, y: rnd() * H, v: 18 + rnd() * 50, r: .6 + rnd() * 1.8, a: .15 + rnd() * .5, hue: rnd() < .7 ? 'c' : 'g', ph: rnd() * 6.28 }));
    }
    function draw(t){
      dropRaf = null;
      if (!on || document.hidden) return;
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      for (const d of drops) {
        d.y += d.v * dt; if (d.y > H + 10) { d.y = -10; }
        ctx.globalAlpha = d.a * (.6 + .4 * Math.sin(t / 900 + d.ph));
        const rr = d.r * 5;
        ctx.drawImage(d.hue === 'c' ? sprC : sprG, d.x - rr, d.y - rr, rr * 2, rr * 2);
      }
      ctx.globalAlpha = 1;
      dropRaf = requestAnimationFrame(draw);
    }
    size();
    addEventListener('resize', size, {passive: true});
    new IntersectionObserver(es => { on = es[0].isIntersecting; if (on && dropRaf === null) { last = 0; dropRaf = requestAnimationFrame(draw); } }).observe(cv);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && on && dropRaf === null) { last = 0; dropRaf = requestAnimationFrame(draw); } });
    rm.addEventListener('change', e => { if (e.matches) { on = false; ctx.clearRect(0, 0, W, H); } });
  }
})();
