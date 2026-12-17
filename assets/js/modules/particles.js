/**
 * ============================================================
 *  PARTICLES — Constellation / Network background
 *  Vanilla JS, sin librerías. Física + líneas + interacción mouse
 *  + glow + adaptativo por tema + throttle FPS + pausa al ocultar tab
 * ============================================================
 */

const CONFIG = {
  // Densidad: nº de nodos por 10000px² (se recalcula al resize)
  density: 0.9,
  // Distancia máxima para dibujar línea entre dos nodos
  linkDistance: 130,
  // Radio de influencia del mouse
  mouseRadius: 180,
  // Velocidad base de deriva
  speed: 0.4,
  // Grosor de líneas
  lineWidth: 0.6,
  // Tamaño de los nodos (rango)
  nodeSize: [1.2, 2.8],
  // FPS objetivo (throttle)
  fps: 60,
  // Colores de los nodos (cyan + violeta + lila, como tu portafolio)
  nodeColors: ['#22d3ee', '#a78bfa', '#C084FC', '#60A5FA'],
  // Color de las líneas
  lineColor: '167, 139, 250', // RGB sin alpha
  // Si el mouse "jala" los nodos (true) o solo los conecta (false)
  attract: true,
};

let canvas, ctx;
let particles = [];
let mouse = { x: null, y: null };
let rafId = null;
let lastTime = 0;
let isVisible = true;

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
export function initParticles() {
  canvas = document.getElementById('particles-canvas');
  if (!canvas) return;

  ctx = canvas.getContext('2d', { alpha: true });

  resize();
  createParticles();
  bindEvents();
  loop();

  console.log('✨ Partículas constellation activadas.');
}

/* ============================================================
   TAMAÑO (con devicePixelRatio para nitidez en retina)
   ============================================================ */
function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  canvas.style.width = innerWidth + 'px';
  canvas.style.height = innerHeight + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/* ============================================================
   CREAR PARTÍCULAS (cantidad según área de pantalla)
   ============================================================ */
function createParticles() {
  const area = innerWidth * innerHeight;
  const count = Math.min(
    120, // tope para no matar rendimiento en móviles
    Math.floor((area / 10000) * CONFIG.density)
  );

  particles = Array.from({ length: count }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    vx: (Math.random() - 0.5) * CONFIG.speed,
    vy: (Math.random() - 0.5) * CONFIG.speed,
    r: rand(CONFIG.nodeSize[0], CONFIG.nodeSize[1]),
    color: CONFIG.nodeColors[Math.floor(Math.random() * CONFIG.nodeColors.length)],
    pulse: Math.random() * Math.PI * 2, // fase para "respirar"
  }));
}

/* ============================================================
   EVENTOS
   ============================================================ */
function bindEvents() {
  window.addEventListener('resize', debounce(() => {
    resize();
    createParticles();
  }, 250));

  // Mouse (desktop)
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  window.addEventListener('mouseout', () => {
    mouse.x = null;
    mouse.y = null;
  });

  // Touch (móvil) — solo en el canvas, no bloquea scroll
  canvas.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    mouse.x = t.clientX;
    mouse.y = t.clientY;
  }, { passive: true });
  canvas.addEventListener('touchend', () => {
    mouse.x = null;
    mouse.y = null;
  });

  // Pausar cuando la pestaña no está visible (ahorra batería)
  document.addEventListener('visibilitychange', () => {
    isVisible = !document.hidden;
    if (isVisible) loop();
  });
}

/* ============================================================
   LOOP PRINCIPAL (con throttle por FPS)
   ============================================================ */
function loop() {
  if (!isVisible) return;
  rafId = requestAnimationFrame(loop);

  const now = performance.now();
  const frameTime = 1000 / CONFIG.fps;
  if (now - lastTime < frameTime) return; // throttle
  lastTime = now;

  ctx.clearRect(0, 0, innerWidth, innerHeight);

  // Detectar tema para ajustar opacidad de líneas
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const lineAlpha = isLight ? 0.18 : 0.45;

  // Actualizar + dibujar nodos
  for (const p of particles) {
    // Deriva
    p.x += p.vx;
    p.y += p.vy;
    p.pulse += 0.02;

    // Rebotar en bordes
    if (p.x < 0 || p.x > innerWidth) p.vx *= -1;
    if (p.y < 0 || p.y > innerHeight) p.vy *= -1;

    // Atracción suave al mouse
    if (CONFIG.attract && mouse.x !== null) {
      const dx = mouse.x - p.x;
      const dy = mouse.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < CONFIG.mouseRadius && dist > 0) {
        const force = (CONFIG.mouseRadius - dist) / CONFIG.mouseRadius;
        p.vx += (dx / dist) * force * 0.04;
        p.vy += (dy / dist) * force * 0.04;
      }
    }

    // Limitar velocidad máxima (para que no explote con el mouse)
    const maxV = CONFIG.speed * 2;
    p.vx = clamp(p.vx, -maxV, maxV);
    p.vy = clamp(p.vy, -maxV, maxV);

    // Dibujar nodo con "respiración"
    const breathe = 1 + Math.sin(p.pulse) * 0.25;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * breathe, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Dibujar líneas entre nodos cercanos
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const a = particles[i];
      const b = particles[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist < CONFIG.linkDistance) {
        const alpha = (1 - dist / CONFIG.linkDistance) * lineAlpha;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = `rgba(${CONFIG.lineColor}, ${alpha})`;
        ctx.lineWidth = CONFIG.lineWidth;
        ctx.stroke();
      }
    }

    // Líneas del nodo al mouse (más brillantes)
    if (mouse.x !== null) {
      const a = particles[i];
      const dx = a.x - mouse.x;
      const dy = a.y - mouse.y;
      const dist = Math.hypot(dx, dy);
      if (dist < CONFIG.mouseRadius) {
        const alpha = (1 - dist / CONFIG.mouseRadius) * 0.6;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.strokeStyle = `rgba(34, 211, 238, ${alpha})`; // cyan al mouse
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
  }
}

/* ============================================================
   HELPERS
   ============================================================ */
function rand(min, max) { return Math.random() * (max - min) + min; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function debounce(fn, delay) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}