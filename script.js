// ===== Theme toggle =====
const themeToggle = document.querySelector('.theme-toggle');
// This version opens in cream; dark is the choice you make
const savedTheme = localStorage.getItem('bw-site-theme-v2') || 'light';
if (savedTheme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = isDark ? 'light' : 'dark';
    if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('bw-site-theme-v2', next);
  });
}

// ===== Mobile menu toggle =====
const menuBtn = document.querySelector('.mobile-menu-btn');
const navLinks = document.querySelector('.nav-links');

if (menuBtn && navLinks) {
  menuBtn.addEventListener('click', () => {
    navLinks.classList.toggle('active');
    menuBtn.classList.toggle('open');
  });

  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('active');
      menuBtn.classList.remove('open');
    });
  });
}

// ===== Smooth scroll for anchor links =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

// ===== Hero signature moment =====
// Runs only when the head script set .motion (reduced motion is respected there).
(() => {
  const root = document.documentElement;
  const stage = document.querySelector('.stage');
  const receipt = document.querySelector('.receipt');
  if (!root.classList.contains('motion') || !stage || !receipt) return;

  // Tilt: 1 at the top of the page, 0 after ~360px of scroll
  let ticking = false;
  const setTilt = () => {
    const t = Math.max(0, 1 - window.scrollY / 360);
    stage.style.setProperty('--tilt', t.toFixed(3));
    ticking = false;
  };
  setTilt();
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(setTilt); }
  }, { passive: true });

  // Figures start at their pre-receipt values, then count to the real ones
  const counters = [...document.querySelectorAll('.stage [data-from], .hf-num')];
  const fmt = n => 'R' + Math.round(n).toLocaleString('en-US');
  counters.forEach(el => { el.textContent = fmt(+el.dataset.from); });
  const bar = document.querySelector('.stage [data-w-from]');
  let barTo = '';
  if (bar) { barTo = bar.style.getPropertyValue('--w'); bar.style.setProperty('--w', bar.dataset.wFrom); }

  const countUp = () => {
    const start = performance.now(), dur = 700;
    counters.forEach(el => el.classList.add('ticking'));
    if (bar) bar.style.setProperty('--w', barTo);
    const step = now => {
      const p = Math.min(1, (now - start) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      counters.forEach(el => {
        const a = +el.dataset.from, b = +el.dataset.to;
        el.textContent = fmt(a + (b - a) * e);
      });
      if (p < 1) requestAnimationFrame(step);
      else setTimeout(() => counters.forEach(el => el.classList.remove('ticking')), 500);
    };
    requestAnimationFrame(step);
  };

  // The big hero figure counts up from zero first
  const big = document.querySelector('.hf-num');
  if (big) big.textContent = fmt(0);
  const countIn = () => {
    if (!big) return;
    const start = performance.now(), dur = 1300, to = +big.dataset.from;
    const step = now => {
      const p = Math.min(1, (now - start) / dur);
      big.textContent = fmt(to * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const run = () => {
    setTimeout(countIn, 150);
    setTimeout(() => stage.classList.add('play'), 300);
    setTimeout(() => receipt.classList.add('printed'), 1300);
    setTimeout(() => receipt.classList.add('scanned'), 2500);
    setTimeout(countUp, 2800);
  };
  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run, { once: true });
})();
