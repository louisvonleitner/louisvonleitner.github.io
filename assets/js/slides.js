// PDF slide viewer built on pdf.js. Usage:
// <section class="slides" data-src="slides.pdf"> … markup from research/geese-talk/index.html … </section>
import * as pdfjsLib from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc =
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';

document.querySelectorAll('.slides[data-src]').forEach(initViewer);

async function initViewer(root) {
  const stage = root.querySelector('.slides__stage');
  const canvas = root.querySelector('.slides__canvas');
  const loading = root.querySelector('.slides__loading');
  const count = root.querySelector('.slides__count');
  const track = root.querySelector('.slides__track');
  const fill = root.querySelector('.slides__fill');
  const prev = root.querySelector('.slides__nav--prev');
  const next = root.querySelector('.slides__nav--next');
  const fsBtn = root.querySelector('.slides__fs');
  const ctx = canvas.getContext('2d');

  let pdf;
  let current = 1;
  let renderTask = null;
  let direction = 0;

  try {
    pdf = await pdfjsLib.getDocument(root.dataset.src).promise;
  } catch (err) {
    loading.innerHTML = 'Could not load the slides. <a href="' + root.dataset.src + '">Open the PDF</a> instead.';
    console.error(err);
    return;
  }
  loading.hidden = true;

  // Use the first page's aspect ratio for the stage so the layout doesn't jump
  const first = await pdf.getPage(1);
  const vp0 = first.getViewport({ scale: 1 });
  stage.style.aspectRatio = `${vp0.width} / ${vp0.height}`;

  async function render(n) {
    const page = await pdf.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const box = stage.getBoundingClientRect();
    const scale = Math.min(box.width / base.width, box.height / base.height) * (window.devicePixelRatio || 1);
    const vp = page.getViewport({ scale });

    if (renderTask) renderTask.cancel();
    // draw offscreen, then swap, so the transition never shows a half-drawn slide
    const off = document.createElement('canvas');
    off.width = vp.width;
    off.height = vp.height;
    renderTask = page.render({ canvasContext: off.getContext('2d'), viewport: vp });
    try { await renderTask.promise; } catch { return; }
    renderTask = null;

    canvas.classList.remove('is-in');
    canvas.style.setProperty('--dir', direction);
    canvas.width = off.width;
    canvas.height = off.height;
    ctx.drawImage(off, 0, 0);
    void canvas.offsetWidth;
    canvas.classList.add('is-in');

    count.textContent = `${n} / ${pdf.numPages}`;
    fill.style.transform = `scaleX(${n / pdf.numPages})`;
    track.setAttribute('aria-valuenow', n);
    track.setAttribute('aria-valuemin', 1);
    track.setAttribute('aria-valuemax', pdf.numPages);
    prev.disabled = n === 1;
    next.disabled = n === pdf.numPages;
  }

  function go(n) {
    n = Math.max(1, Math.min(pdf.numPages, n));
    if (n === current) return;
    direction = n > current ? 1 : -1;
    current = n;
    render(current);
  }

  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  stage.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    const r = stage.getBoundingClientRect();
    go(current + (e.clientX - r.left > r.width / 3 ? 1 : -1));
  });

  // No right-click "save image" or dragging the slide out
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('dragstart', (e) => e.preventDefault());

  // Keyboard: arrows work whenever the viewer is mostly on screen
  let inView = false;
  new IntersectionObserver(([e]) => { inView = e.intersectionRatio > 0.5; }, { threshold: [0, 0.5, 1] }).observe(stage);
  document.addEventListener('keydown', (e) => {
    if (!inView && !document.fullscreenElement) return;
    if (e.target.closest?.('input, textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && document.fullscreenElement)) { e.preventDefault(); go(current + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(current - 1); }
    if (e.key === 'Home') go(1);
    if (e.key === 'End') go(pdf.numPages);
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
    go(Math.ceil(((clientX - r.left) / r.width) * pdf.numPages) || 1);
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
    render(current);
  });

  // Re-render sharply after resizing
  let t;
  new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => render(current), 150); }).observe(stage);

  render(current);
}
