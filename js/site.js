/* Shared behaviour for every page: links and prices from config, nav, reveals */
(function(){
  const C = window.FITKARI || {};
  const L = C.LINKS || {};
  const P = C.PRICES || {};
  const B = C.BUSINESS || {};
  const BR = C.BRANDS || {};
  const rupee = n => '₹' + Number(n).toLocaleString('en-IN');
  const waMode = C.BUY_MODE === 'whatsapp';

  /* links */
  document.querySelectorAll('[data-link]').forEach(a => {
    const key = a.dataset.link;
    if (key === 'buy') {
      a.href = waMode ? L.whatsapp : L.buy;
      const lbl = a.querySelector('.lbl') || a;
      if (waMode) lbl.textContent = a.dataset.waLabel || 'WhatsApp to buy';
      if (waMode) { a.target = '_blank'; a.rel = 'noopener'; }
    } else if (key === 'brandmail') {
      const subj = a.dataset.subject || 'Fitkari for brands';
      a.href = 'mailto:' + BR.email + '?subject=' + encodeURIComponent(subj);
    } else if (L[key]) {
      a.href = L[key];
    }
  });

  /* prices and text values */
  const perMonthYearly = Math.round((P.yearly || 0) / 12);
  const freeMonths = P.monthly ? Math.round(((P.monthly * 12) - P.yearly) / P.monthly) : 0;
  const vals = {
    monthly: rupee(P.monthly), yearly: rupee(P.yearly),
    yearlyPerMonth: rupee(perMonthYearly), freeMonths: String(freeMonths),
    computers: String(P.computers),
    brandEmail: BR.email, brandName: BR.name,
    bizName: B.legalName, bizAddress: B.address, bizPhone: B.phone, bizEmail: B.email, bizGst: B.gst,
    refundDays: String(B.refundDays)
  };
  document.querySelectorAll('[data-v]').forEach(el => {
    const v = vals[el.dataset.v];
    if (v != null) el.textContent = v;
  });
  document.querySelectorAll('.yr').forEach(el => el.textContent = new Date().getFullYear());

  /* nav: shadow on scroll, mobile menu */
  const nav = document.querySelector('.nav');
  const menuBtn = document.querySelector('.menu-btn');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open);
    });
    nav.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false');
    }));
  }
  const mbar = document.querySelector('.mbar');
  const finalSec = document.querySelector('.final');
  let lastScrolled = null, lastBar = null, finalVisible = false;
  if (finalSec && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => { finalVisible = es[0].isIntersecting; onScroll(); }, {threshold: .2}).observe(finalSec);
  }
  function onScroll(){
    const s = scrollY > 8;
    if (s !== lastScrolled) { nav && nav.classList.toggle('scrolled', s); lastScrolled = s; }
    if (mbar) {
      const show = scrollY > innerHeight * 0.9 && !finalVisible;
      if (show !== lastBar) { mbar.classList.toggle('show', show); lastBar = show; }
    }
  }
  addEventListener('scroll', onScroll, {passive: true});
  onScroll();

  /* reveal on scroll, then retire the stagger delays */
  const rvs = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
      setTimeout(() => e.target.classList.add('done'), 1400);
    }), {threshold: .15, rootMargin: '0px 0px -40px 0px'});
    rvs.forEach(r => io.observe(r));
  } else rvs.forEach(r => r.classList.add('in', 'done'));

  /* pause loops on hidden tabs */
  document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', document.hidden));

  /* images that fail to load fall back to the drawn version */
  document.querySelectorAll('img[data-fallback]').forEach(img => {
    const fail = () => { const box = img.closest('.shot'); if (box) box.classList.add('fallback'); img.remove(); };
    if (img.complete && img.naturalWidth === 0) fail(); else img.addEventListener('error', fail);
  });
})();
