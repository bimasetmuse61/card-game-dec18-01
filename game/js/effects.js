// effects.js — canvas particles (embers, spray, spores, starlight), floating
// damage numbers, combo banners and screen shake. Pure decoration, driven
// by the engine through spawnBurst / floatText / showBanner.

let canvas = null;
let g = null;
let particles = [];
let running = false;

export function initEffects(canvasEl) {
  canvas = canvasEl;
  g = canvas.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
  if (!running) { running = true; requestAnimationFrame(tick); }
}

function resize() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

const SUIT_PARTICLES = {
  ember: { colors: ['#ffb37a', '#ff7a3c', '#ff4d1a'], vy: -1.6, size: 4 },
  tide: { colors: ['#a5ecff', '#38c8e8', '#1a7ab8'], vy: 0.6, size: 4 },
  thorn: { colors: ['#c8ffb4', '#7ee06a', '#2f8f1f'], vy: -0.8, size: 3.5 },
  star: { colors: ['#ecd9ff', '#c99aff', '#ffffff'], vy: -0.4, size: 3 },
};

export function spawnBurst(x, y, suit, count = 26, power = 1) {
  const spec = SUIT_PARTICLES[suit] || SUIT_PARTICLES.star;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.6 + Math.random() * 2.6) * power;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed + spec.vy,
      life: 1,
      decay: 0.012 + Math.random() * 0.02,
      size: 1.5 + Math.random() * spec.size,
      color: spec.colors[Math.floor(Math.random() * spec.colors.length)],
      spin: Math.random() * Math.PI,
    });
  }
  if (particles.length > 700) particles = particles.slice(-700);
}

export function spawnRain(suit, count = 90) {
  for (let i = 0; i < count; i++) {
    spawnBurst(Math.random() * window.innerWidth, Math.random() * window.innerHeight * 0.6, suit, 1, 0.5);
  }
}

function tick() {
  if (!g) return;
  g.clearRect(0, 0, canvas.width, canvas.height);
  particles = particles.filter((p) => p.life > 0);
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.03;
    p.vx *= 0.985;
    p.life -= p.decay;
    p.spin += 0.08;
    g.save();
    g.globalAlpha = Math.max(0, p.life);
    g.translate(p.x, p.y);
    g.rotate(p.spin);
    g.fillStyle = p.color;
    g.shadowColor = p.color;
    g.shadowBlur = 8;
    g.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
    g.restore();
  }
  requestAnimationFrame(tick);
}

export function floatText(x, y, text, className = '') {
  const el = document.createElement('div');
  el.className = `float-text ${className}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.getElementById('fx-layer').appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

let bannerTimer = null;
export function showBanner(main, sub = '', className = '') {
  const banner = document.getElementById('banner');
  banner.className = `show ${className}`;
  banner.innerHTML = `<div class="banner-main">${main}</div>${sub ? `<div class="banner-sub">${sub}</div>` : ''}`;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { banner.className = ''; }, 1700);
}

export function shake(strength = 1) {
  const stage = document.getElementById('stage');
  stage.style.setProperty('--shake', `${strength * 7}px`);
  stage.classList.remove('shaking');
  void stage.offsetWidth;
  stage.classList.add('shaking');
  setTimeout(() => stage.classList.remove('shaking'), 450);
}

export function elementCenter(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
