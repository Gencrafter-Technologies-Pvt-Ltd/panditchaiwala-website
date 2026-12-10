import { animate, stagger } from 'motion';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/* ── one passive scroll listener for the whole session (header state + progress bar) ── */
let lastY = 0;
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const y = window.scrollY;
    const header = $('#header');
    const drawerOpen = $('#drawer')?.classList.contains('is-open');
    if (header) {
      header.classList.toggle('is-solid', y > 24);
      header.classList.toggle('is-hidden', !drawerOpen && y > 420 && y > lastY + 6);
      if (y < lastY - 6) header.classList.remove('is-hidden');
    }
    const bar = $('#progress');
    if (bar) {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    }
    lastY = y;
    ticking = false;
  });
}
addEventListener('scroll', onScroll, { passive: true });

/* ── mobile drawer ── */
function closeDrawer() {
  const d = $('#drawer'), b = $('#burger');
  d?.classList.remove('is-open');
  d?.setAttribute('aria-hidden', 'true');
  b?.setAttribute('aria-expanded', 'false');
  document.documentElement.style.overflow = '';
}
function initDrawer() {
  const d = $('#drawer'), b = $('#burger');
  if (!d || !b || b.dataset.bound) return;
  b.dataset.bound = '1';
  b.addEventListener('click', () => {
    const open = !d.classList.contains('is-open');
    d.classList.toggle('is-open', open);
    d.setAttribute('aria-hidden', String(!open));
    b.setAttribute('aria-expanded', String(open));
    b.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open && !reduce) animate($$('.d-link, .d-foot .btn', d), { opacity: [0, 1], y: [28, 0] }, { delay: stagger(0.05, { startDelay: 0.18 }), duration: 0.6, ease: [0.22, 1, 0.36, 1] });
  });
  d.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) closeDrawer(); });
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
document.addEventListener('astro:before-swap', closeDrawer);

/* ── scroll reveal ── */
let io: IntersectionObserver | undefined;
function initReveal() {
  io?.disconnect();
  const targets = $$('[data-reveal], .mask-reveal, .step');
  if (!('IntersectionObserver' in window) || reduce) { targets.forEach((t) => t.classList.add('in')); return; }
  io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('in'); io!.unobserve(en.target); }
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  targets.forEach((t) => io!.observe(t));
}

/* ── counters (only elements that carry data-count, i.e. figures marked verified) ── */
function initCounters() {
  const els = $$('[data-count]');
  if (!els.length) return;
  const cio = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const el = en.target as HTMLElement;
      cio.unobserve(el);
      const to = Number(el.dataset.count);
      const suffix = el.dataset.suffix ?? '';
      if (reduce) { el.innerHTML = `${to}<em>${suffix}</em>`; continue; }
      animate(0, to, { duration: 2, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { el.innerHTML = `${Math.round(v)}<em>${suffix}</em>`; } });
    }
  }, { threshold: 0.5 });
  els.forEach((e) => cio.observe(e));
}

/* ── magnetic buttons (fine pointers only) ── */
function initMagnetic() {
  if (reduce || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  $$('[data-magnetic]').forEach((el) => {
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.22, y = (e.clientY - r.top - r.height / 2) * 0.3;
      el.style.transform = `translate(${x}px, ${y}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

/* ── hero intro + pointer parallax ── */
function initHero() {
  const hero = $('.hero');
  if (!hero) return;
  const art = $('.hero__art', hero);
  if (!reduce) {
    animate($$('.h-display span > i', hero), { y: ['108%', '0%'] }, { duration: 1.1, delay: stagger(0.11, { startDelay: 0.15 }), ease: [0.16, 1, 0.3, 1] });
    animate($$('.hero [data-intro]', hero), { opacity: [0, 1], y: [24, 0] }, { duration: 0.9, delay: stagger(0.09, { startDelay: 0.55 }), ease: [0.22, 1, 0.36, 1] });
    if (art) animate(art, { opacity: [0, 1], scale: [0.86, 1], rotate: [-4, 0] }, { duration: 1.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] });
    animate($$('.float-card', hero), { opacity: [0, 1], scale: [0.7, 1] }, { duration: 0.8, delay: stagger(0.18, { startDelay: 1.1 }), ease: [0.34, 1.56, 0.64, 1] });
  }
  if (art && !reduce && matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      art.style.setProperty('--mx', String(((e.clientX - r.left) / r.width - 0.5) * 2));
      art.style.setProperty('--my', String(((e.clientY - r.top) / r.height - 0.5) * 2));
    });
  }
}

/* ── mark the active nav link after a client-side navigation ── */
function initActiveNav() {
  const here = location.pathname.replace(/\/$/, '') || '/';
  $$('.nav a').forEach((a) => {
    const p = new URL((a as HTMLAnchorElement).href).pathname.replace(/\/$/, '') || '/';
    if (p === here) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

document.addEventListener('astro:page-load', () => {
  lastY = window.scrollY;
  onScroll();
  initDrawer();
  initReveal();
  initCounters();
  initMagnetic();
  initHero();
  initActiveNav();
});
