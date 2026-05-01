/* ── Config ──────────────────────────────────────────────────────────────── */
const FRAME_COUNT = 193;
const FRAME_SPEED = 2.0;
const SCROLL_VH = 950;
const SCROLL_RANGE_VH = SCROLL_VH - 100; // 850vh

/* ── State ───────────────────────────────────────────────────────────────── */
let frames = [];
let currentFrame = 0;

/* ── Elements ────────────────────────────────────────────────────────────── */
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const canvasWrap = document.getElementById('canvas-wrap');
const scrollContainer = document.getElementById('scroll-container');
const heroSection = document.getElementById('hero');
const loader = document.getElementById('loader');
const loaderBar = document.getElementById('loader-bar');
const loaderPercent = document.getElementById('loader-percent');
const darkOverlay = document.getElementById('dark-overlay');
const marqueeWrap = document.getElementById('marquee-wrap');

/* ── Lenis ───────────────────────────────────────────────────────────────── */
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

/* ── Canvas ──────────────────────────────────────────────────────────────── */
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  ctx.scale(dpr, dpr);
  drawFrame(currentFrame);
}
window.addEventListener('resize', resizeCanvas);

function drawFrame(index) {
  const img = frames[index];
  if (!img) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const scale = Math.max(w / iw, h / ih) * 0.85;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (w - dw) / 2;
  const dy = (h - dh) / 2;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, dx, dy, dw, dh);
}

/* ── Preloader ───────────────────────────────────────────────────────────── */
function loadFrame(i) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { frames[i] = img; resolve(); };
    img.onerror = resolve;
    img.src = `frames/frame_${String(i + 1).padStart(4, '0')}.webp`;
  });
}

async function preload() {
  // Phase 1: first 10 frames for fast first paint
  await Promise.all(Array.from({ length: Math.min(10, FRAME_COUNT) }, (_, i) => loadFrame(i)));
  resizeCanvas();
  drawFrame(0);

  // Phase 2: remaining frames with progress
  let loaded = 10;
  const update = () => {
    const pct = Math.round((loaded / FRAME_COUNT) * 100);
    loaderBar.style.width = pct + '%';
    loaderPercent.textContent = pct + '%';
  };
  update();

  for (let i = 10; i < FRAME_COUNT; i += 10) {
    await Promise.all(
      Array.from({ length: Math.min(10, FRAME_COUNT - i) }, (_, j) =>
        loadFrame(i + j).then(() => { loaded++; update(); })
      )
    );
  }

  gsap.to(loader, {
    opacity: 0,
    duration: 0.7,
    ease: 'power2.inOut',
    onComplete: () => { loader.style.display = 'none'; },
  });

  initAnimations();
}

/* ── Section Positioning ─────────────────────────────────────────────────── */
function positionSections() {
  document.querySelectorAll('.scroll-section').forEach((section) => {
    const enter = parseFloat(section.dataset.enter) / 100;
    const leave = parseFloat(section.dataset.leave) / 100;
    const mid = (enter + leave) / 2;
    const topVh = 50 + SCROLL_RANGE_VH * mid;
    section.style.top = topVh + 'vh';
    section.style.opacity = '0';
  });
}

/* ── All Animations ──────────────────────────────────────────────────────── */
function initAnimations() {
  gsap.registerPlugin(ScrollTrigger);
  positionSections();
  initHeroEntrance();
  initHeroTransition();
  initFrameBinding();
  initSectionAnimations();
  initCounters();
  initMarquee();
  initDarkOverlay(0.65, 0.82);
  initContactForm();
}

/* ── Hero Entrance ───────────────────────────────────────────────────────── */
function initHeroEntrance() {
  const tl = gsap.timeline({ delay: 0.1 });
  tl.to('.hero-label', { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 0)
    .from('.hero-heading .word', {
      y: 90,
      opacity: 0,
      stagger: 0.1,
      duration: 1.1,
      ease: 'power4.out',
    }, 0.15)
    .to('.hero-tagline', { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.65)
    .to('.scroll-indicator', { opacity: 1, duration: 0.7, ease: 'power2.out' }, 1.1);

  // Set initial states
  gsap.set('.hero-tagline', { y: 20 });
}

/* ── Hero Transition (hero fades as it scrolls away) ────────────────────── */
function initHeroTransition() {
  ScrollTrigger.create({
    trigger: heroSection,
    start: 'top top',
    end: 'bottom top',
    scrub: 0.8,
    onUpdate: (self) => {
      heroSection.style.opacity = Math.max(0, 1 - self.progress * 1.8);
    },
  });
}

/* ── Frame-to-Scroll Binding ─────────────────────────────────────────────── */
function initFrameBinding() {
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      const acc = Math.min(self.progress * FRAME_SPEED, 1);
      const idx = Math.min(Math.floor(acc * FRAME_COUNT), FRAME_COUNT - 1);
      if (idx !== currentFrame) {
        currentFrame = idx;
        requestAnimationFrame(() => drawFrame(currentFrame));
      }
    },
  });
}

/* ── Section Animations ──────────────────────────────────────────────────── */
function initSectionAnimations() {
  document.querySelectorAll('.scroll-section').forEach((section) => {
    const type = section.dataset.animation;
    const persist = section.dataset.persist === 'true';
    const enter = parseFloat(section.dataset.enter) / 100;
    const leave = parseFloat(section.dataset.leave) / 100;

    const children = section.querySelectorAll(
      '.section-label, .section-heading, .section-body, .section-note, .cta-button, .stat'
    );

    // Make section container visible; children start hidden via GSAP
    gsap.set(section, { opacity: 1 });

    const tl = gsap.timeline({ paused: true });

    switch (type) {
      case 'slide-left':
        gsap.set(children, { x: -70, opacity: 0 });
        tl.to(children, { x: 0, opacity: 1, stagger: 0.13, duration: 0.9, ease: 'power3.out' });
        break;
      case 'slide-right':
        gsap.set(children, { x: 70, opacity: 0 });
        tl.to(children, { x: 0, opacity: 1, stagger: 0.13, duration: 0.9, ease: 'power3.out' });
        break;
      case 'rotate-in':
        gsap.set(children, { y: 40, rotation: 2.5, opacity: 0 });
        tl.to(children, { y: 0, rotation: 0, opacity: 1, stagger: 0.11, duration: 0.9, ease: 'power3.out' });
        break;
      case 'stagger-up':
        gsap.set(children, { y: 55, opacity: 0 });
        tl.to(children, { y: 0, opacity: 1, stagger: 0.14, duration: 0.85, ease: 'power3.out' });
        break;
      case 'clip-reveal':
        gsap.set(children, { clipPath: 'inset(100% 0 0 0)', opacity: 0 });
        tl.to(children, { clipPath: 'inset(0% 0 0 0)', opacity: 1, stagger: 0.14, duration: 1.1, ease: 'power4.inOut' });
        break;
      default:
        gsap.set(children, { y: 50, opacity: 0 });
        tl.to(children, { y: 0, opacity: 1, stagger: 0.12, duration: 0.9, ease: 'power3.out' });
    }

    let isVisible = false;

    ScrollTrigger.create({
      trigger: section,
      start: 'top 80%',
      onEnter:     () => { isVisible = true;  tl.play(); },
      onLeave:     () => { if (!persist) { isVisible = false; tl.reverse(); } },
      onLeaveBack: () => { isVisible = false; tl.reverse(); },
      onEnterBack: () => { isVisible = true;  tl.play(); },
    });
  });
}

/* ── Counter Animations ──────────────────────────────────────────────────── */
function initCounters() {
  document.querySelectorAll('.stat-number').forEach((el) => {
    const target = parseFloat(el.dataset.value);
    const decimals = parseInt(el.dataset.decimals || '0');
    let triggered = false;

    ScrollTrigger.create({
      trigger: el.closest('.scroll-section'),
      start: 'top 80%',
      onEnter: () => {
        if (triggered) return;
        triggered = true;
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target,
          duration: 2,
          ease: 'power1.out',
          onUpdate() {
            el.textContent = decimals === 0
              ? Math.round(obj.val).toLocaleString()
              : obj.val.toFixed(decimals);
          },
        });
      },
    });
  });
}

/* ── Horizontal Marquee ──────────────────────────────────────────────────── */
function initMarquee() {
  const text = marqueeWrap.querySelector('.marquee-text');

  gsap.to(text, {
    xPercent: -28,
    ease: 'none',
    scrollTrigger: {
      trigger: scrollContainer,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
    },
  });

  // Opacity fade based on scroll-container progress
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      const p = self.progress;
      const fadeIn = 0.03;
      const fadeOut = 0.03;
      const showStart = 0.25;
      const showEnd = 0.78;
      let opacity = 0;
      if (p >= showStart - fadeIn && p < showStart) {
        opacity = (p - (showStart - fadeIn)) / fadeIn;
      } else if (p >= showStart && p <= showEnd) {
        opacity = 1;
      } else if (p > showEnd && p <= showEnd + fadeOut) {
        opacity = 1 - (p - showEnd) / fadeOut;
      }
      marqueeWrap.style.opacity = opacity;
    },
  });
}

/* ── Dark Overlay ────────────────────────────────────────────────────────── */
function initDarkOverlay(showStart, showEnd) {
  const fade = 0.04;
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      const p = self.progress;
      let opacity = 0;
      if (p >= showStart - fade && p < showStart) {
        opacity = (p - (showStart - fade)) / fade;
      } else if (p >= showStart && p <= showEnd) {
        opacity = 0.9;
      } else if (p > showEnd && p <= showEnd + fade) {
        opacity = 0.9 * (1 - (p - showEnd) / fade);
      }
      darkOverlay.style.opacity = opacity;
    },
  });
}

/* ── Contact Form ────────────────────────────────────────────────────────── */
function initContactForm() {
  gsap.from('.contact-inner > *', {
    y: 40,
    opacity: 0,
    stagger: 0.12,
    duration: 0.9,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '.contact-section',
      start: 'top 75%',
    },
  });

  gsap.from('.form-group, .form-submit', {
    y: 30,
    opacity: 0,
    stagger: 0.1,
    duration: 0.8,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '.contact-form',
      start: 'top 80%',
    },
  });

  document.getElementById('contact-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('.form-submit');
    const orig = btn.textContent;
    btn.textContent = 'Message Sent ✓';
    btn.style.background = 'var(--text)';
    btn.style.color = 'var(--bg)';
    setTimeout(() => {
      btn.textContent = orig;
      btn.style.background = '';
      btn.style.color = '';
      e.target.reset();
    }, 3000);
  });
}

/* ── Boot ────────────────────────────────────────────────────────────────── */
resizeCanvas();
preload();
