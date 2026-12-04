(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Only hide reveal elements once we know this script runs
  root.classList.add('js');

  /* ---------- Theme toggle ---------- */
  const toggle = document.querySelector('.theme-toggle');
  const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;
  const currentTheme = () => root.getAttribute('data-theme') || (systemDark() ? 'dark' : 'light');
  toggle?.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* ---------- Footer year ---------- */
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Reveal on scroll (with sibling stagger) ---------- */
  const reveals = document.querySelectorAll('.reveal');
  reveals.forEach((el) => {
    const siblings = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
    el.style.setProperty('--stagger', `${Math.min(siblings.indexOf(el), 6) * 0.08}s`);
  });

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('is-visible');
        // hand transitions back to the component once the reveal is done
        const settle = () => el.classList.add('settled');
        el.addEventListener('transitionend', (e) => { if (e.target === el && e.propertyName === 'opacity') settle(); });
        setTimeout(settle, 1800);
        entry.target.querySelectorAll('.count').forEach(countUp);
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  reveals.forEach((el) => revealObserver.observe(el));

  /* ---------- Number counters ---------- */
  function countUp(el) {
    const to = Number(el.dataset.to);
    if (reduceMotion) { el.textContent = to; return; }
    const duration = 1600;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = Math.round(to * eased);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Rotating words in hero ---------- */
  const word = document.querySelector('.rotator__word');
  const words = ['scaling laws', 'interpretable ML', 'LLM tooling', 'MLOps', 'collective behaviour'];
  if (word && !reduceMotion) {
    let i = 0;
    setInterval(() => {
      word.classList.add('is-out');
      setTimeout(() => {
        i = (i + 1) % words.length;
        word.textContent = words[i];
        word.classList.remove('is-out');
        word.classList.add('is-in');
        void word.offsetWidth; // restart transition
        word.classList.remove('is-in');
      }, 450);
    }, 2800);
  }

  /* ---------- Scroll: progress bar, nav hide/show, hero parallax ---------- */
  const nav = document.querySelector('.nav');
  const heroInner = document.querySelector('.hero__inner');
  let lastY = window.scrollY;
  let ticking = false;

  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    root.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);

    if (nav) nav.classList.toggle('is-hidden', y > lastY && y > 400);
    if (heroInner && !reduceMotion && y < window.innerHeight) {
      heroInner.style.setProperty('--hero-shift', `${y * 0.25}px`);
      heroInner.style.opacity = String(1 - y / (window.innerHeight * 0.9));
    }
    lastY = y;
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------- Active nav link ---------- */
  const links = [...document.querySelectorAll('.nav__links a')];
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${entry.target.id}`));
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  document.querySelectorAll('main section[id]').forEach((s) => sectionObserver.observe(s));

  /* ---------- Card cursor glow + gentle tilt ---------- */
  if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
        card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 3}deg) rotateY(${(x - 0.5) * 3}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }
})();
