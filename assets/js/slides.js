// Image-based slide viewer. Usage:
// <section class="slides" data-pattern="slides/{n}.webp" data-count="57"> … markup from research/geese-talk/index.html … </section>
// {n} is replaced with the zero-padded slide number (01, 02, …).

document.querySelectorAll('.slides[data-pattern]').forEach(initViewer);

function initViewer(root) {
  const stage = root.querySelector('.slides__stage');
  const img = root.querySelector('.slides__img');
  const count = root.querySelector('.slides__count');
  const track = root.querySelector('.slides__track');
  const fill = root.querySelector('.slides__fill');
  const prev = root.querySelector('.slides__nav--prev');
  const next = root.querySelector('.slides__nav--next');
  const fsBtn = root.querySelector('.slides__fs');

  const total = Number(root.dataset.count);
  const pad = String(total).length < 2 ? 2 : String(total).length;
  const src = (n) => root.dataset.pattern.replace('{n}', String(n).padStart(pad, '0'));
  const cache = new Map();
  const preload = (n) => {
    if (n < 1 || n > total || cache.has(n)) return;
    const im = new Image();
    im.src = src(n);
    cache.set(n, im);
  };

  let current = 1;

  function show(n, direction = 0) {
    preload(n);
    const im = cache.get(n);
    const swap = () => {
      if (n !== current) return; // user already moved on
      img.classList.remove('is-in');
      img.style.setProperty('--dir', direction);
      img.src = im.src;
      img.alt = `Slide ${n} of ${total}`;
      void img.offsetWidth;
      img.classList.add('is-in');
    };
    im.complete ? swap() : im.addEventListener('load', swap, { once: true });

    count.textContent = `${n} / ${total}`;
    fill.style.transform = `scaleX(${n / total})`;
    track.setAttribute('aria-valuenow', n);
    prev.disabled = n === 1;
    next.disabled = n === total;
    preload(n + 1);
    preload(n + 2);
    preload(n - 1);
  }

  function go(n) {
    n = Math.max(1, Math.min(total, n));
    if (n === current) return;
    const direction = n > current ? 1 : -1;
    current = n;
    show(current, direction);
  }

  track.setAttribute('aria-valuemin', 1);
  track.setAttribute('aria-valuemax', total);

  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  stage.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    const r = stage.getBoundingClientRect();
    go(current + (e.clientX - r.left > r.width / 3 ? 1 : -1));
  });

  // No right-click "save image" or dragging the slide out
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  img.addEventListener('dragstart', (e) => e.preventDefault());

  // Keyboard: arrows work whenever the viewer is mostly on screen
  let inView = false;
  new IntersectionObserver(([e]) => { inView = e.intersectionRatio > 0.5; }, { threshold: [0, 0.5, 1] }).observe(stage);
  document.addEventListener('keydown', (e) => {
    if (!inView && !document.fullscreenElement) return;
    if (e.target.closest?.('input, textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && document.fullscreenElement)) { e.preventDefault(); go(current + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(current - 1); }
    if (e.key === 'Home') go(1);
    if (e.key === 'End') go(total);
  });

  // Swipe
  let x0 = null;
  stage.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) go(current + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  // Click or drag on the progress bar to jump
  const seek = (clientX) => {
    const r = track.getBoundingClientRect();
    go(Math.ceil(((clientX - r.left) / r.width) * total) || 1);
  };
  track.addEventListener('pointerdown', (e) => {
    seek(e.clientX);
    const move = (ev) => seek(ev.clientX);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', () => window.removeEventListener('pointermove', move), { once: true });
  });

  // Full screen
  fsBtn.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else root.requestFullscreen?.();
  });
  document.addEventListener('fullscreenchange', () => {
    root.classList.toggle('is-fullscreen', document.fullscreenElement === root);
  });

  show(1);
}
