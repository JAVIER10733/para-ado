import { $ } from '../utils/dom.js';

export function initTheme() {
  const toggleBtn = $('#theme-toggle');
  const icon = toggleBtn?.querySelector('.theme-toggle__icon');
  const html = document.documentElement;

  // Cargar tema guardado o detectar preferencia del sistema
  const savedTheme = localStorage.getItem('theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const currentTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');

  html.setAttribute('data-theme', currentTheme);
  updateIcon(icon, currentTheme);

  // Toggle al hacer click + confetti
  toggleBtn?.addEventListener('click', () => {
    const newTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateIcon(icon, newTheme);
    
    // 🎉 Disparar confetti al cambiar tema
    launchThemeConfetti(newTheme);
  });

  // Escuchar cambios del sistema operativo en tiempo real
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem('theme')) {
      const sysTheme = e.matches ? 'dark' : 'light';
      html.setAttribute('data-theme', sysTheme);
      updateIcon(icon, sysTheme);
      launchThemeConfetti(sysTheme);
    }
  });
}

function updateIcon(icon, theme) {
  if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
}

/* ============================================================
   CONFETTI PARA CAMBIO DE TEMA
   ============================================================ */
function launchThemeConfetti(newTheme) {
  const canvas = $('#confetti-canvas');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  canvas.width = innerWidth;
  canvas.height = innerHeight;

  // Colores según el tema
  const colors = newTheme === 'light' 
    ? ['#C084FC', '#F472B6', '#60A5FA', '#34D399', '#FBBF24'] // Vibrantes para modo claro
    : ['#9F7AEA', '#EC4899', '#3B82F6', '#10B981', '#F59E0B']; // Más suaves para modo oscuro

  const particles = Array.from({ length: 80 }, () => ({
    x: innerWidth / 2,
    y: innerHeight / 2,
    vx: (Math.random() - 0.5) * 18,
    vy: (Math.random() - 0.5) * 18 - 6,
    size: Math.random() * 6 + 3,
    color: colors[Math.floor(Math.random() * colors.length)],
    rotation: Math.random() * 360,
    rotSpeed: (Math.random() - 0.5) * 15,
    life: 1
  }));

  let frame = 0;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      p.vy += 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotSpeed;
      p.life -= 0.015;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    });
    frame++;
    if (frame < 100) requestAnimationFrame(animate);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  animate();
}