/**
 * ============================================================
 *  PANEL DE ANALYTICS — render desde localStorage
 * ============================================================
 */
import { getStats, resetStats } from './analytics.js';
import { $ } from '../utils/dom.js';

const CATEGORIES = [
  { key: 'spotify',   label: 'Spotify',   color: '#1DB954' },
  { key: 'youtube',   label: 'YouTube',   color: '#FF0000' },
  { key: 'instagram', label: 'Instagram', color: '#E1306C' },
  { key: 'whatsapp',  label: 'WhatsApp',  color: '#25D366' },
  { key: 'tiktok',    label: 'TikTok',    color: '#69C9D0' },
  { key: 'other',     label: 'Otros',     color: '#C084FC' }
];

function categorize(id) {
  const c = CATEGORIES.find((cat) => id.includes(cat.key));
  return c || CATEGORIES[CATEGORIES.length - 1];
}

/* ============================================================
   INICIO
   ============================================================ */
export function initStats() {
  // Guard de admin
  const isAdmin =
    location.search.includes('admin') ||
    localStorage.getItem('adonay-admin') === 'true';
  if (!isAdmin) {
    document.body.innerHTML = `
      <div style="display:grid;place-items:center;min-height:100vh;text-align:center;padding:2rem;">
        <div>
          <h1 style="font-size:2rem;margin-bottom:1rem;">🔒 Acceso restringido</h1>
          <p style="color:#a1a1aa;margin-bottom:2rem;">Añade <code>?admin</code> a la URL para ver analytics.</p>
          <a href="../index.html" style="color:#C084FC;">← Volver al perfil</a>
        </div>
      </div>`;
    return;
  }

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Theme toggle
  const toggle = $('#theme-toggle');
  toggle?.addEventListener('click', () => {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    toggle.querySelector('.theme-toggle__icon').textContent = next === 'dark' ? '☀️' : '🌙';
  });
  const saved = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  toggle.querySelector('.theme-toggle__icon').textContent = saved === 'dark' ? '☀️' : '🌙';

  // Acciones
  $('#stats-refresh')?.addEventListener('click', render);
  $('#stats-export')?.addEventListener('click', exportCSV);
  $('#stats-reset')?.addEventListener('click', () => {
    if (confirm('¿Borrar TODAS las estadísticas?')) {
      resetStats();
      render();
    }
  });

  render();

  // IntersectionObserver para animar al hacer scroll
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.kpi-card, .stats-card').forEach((el) => io.observe(el));
}

/* ============================================================
   RENDER PRINCIPAL
   ============================================================ */
function render() {
  const { data, total, top, days, links } = getStats();

  // KPIs con count-up
  countUp(document.querySelectorAll('.kpi-card__value[data-count]')[0], total);
  countUp(document.querySelectorAll('.kpi-card__value[data-count]')[1], links);
  const conv = links ? Math.round((total / (links * 50)) * 100) : 0;
  countUp(document.querySelectorAll('.kpi-card__value[data-count]')[2], Math.min(conv, 100));
  $('#kpi-top').textContent = top;

  renderBars(data);
  renderHeatmap(days);
  renderDonut(data, total);
  renderSparkline(days);
}

/* ============================================================
   COUNT-UP ANIMADO
   ============================================================ */
function countUp(el, target) {
  if (!el) return;
  const duration = 1200;
  const start = performance.now();
  const from = 0;
  function step(now) {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 4); // easeOutQuart
    el.textContent = Math.round(from + (target - from) * eased);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ============================================================
   BARRAS POR LINK
   ============================================================ */
function renderBars(data) {
  const list = $('#bars-list');
  if (!list) return;
  const entries = Object.entries(data)
    .map(([id, v]) => ({ id, count: v.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const max = entries[0]?.count || 1;

  list.innerHTML = entries.map((e) => `
    <div class="bar-row">
      <span class="bar-row__label">${e.id}</span>
      <div class="bar-row__track">
        <div class="bar-row__fill" data-width="${(e.count / max) * 100}"></div>
      </div>
      <span class="bar-row__value">${e.count}</span>
    </div>
  `).join('') || '<p style="color:var(--text-muted);text-align:center;">Sin datos aún. Haz clic en los links del perfil. 🎯</p>';

  // Animar widths con stagger
  requestAnimationFrame(() => {
    list.querySelectorAll('.bar-row__fill').forEach((f, i) => {
      setTimeout(() => { f.style.width = f.dataset.width + '%'; }, i * 80);
    });
  });
}

/* ============================================================
   HEATMAP SEMANAL
   ============================================================ */
function renderHeatmap(days) {
  const hm = $('#heatmap');
  if (!hm) return;
  const max = Math.max(...days.map((d) => d.count), 1);
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  hm.innerHTML = days.map((d) => {
    const level = Math.min(4, Math.floor((d.count / max) * 4));
    const dayName = dayNames[d.date.getDay()];
    return `
      <div class="hm-cell hm-${level}" title="${d.date.toLocaleDateString('es-MX')}: ${d.count} clicks">
        <span class="hm-cell__day">${dayName}</span>
        ${d.count}
      </div>`;
  }).join('');
}

/* ============================================================
   DONUT (conic-gradient)
   ============================================================ */
function renderDonut(data, total) {
  const donut = $('#donut');
  const legend = $('#donut-legend');
  const totalEl = $('#donut-total');
  if (!donut || !legend) return;

  const byCat = {};
  CATEGORIES.forEach((c) => (byCat[c.key] = 0));
  Object.entries(data).forEach(([id, v]) => {
    const cat = categorize(id);
    byCat[cat.key] += v.count;
  });

  const active = CATEGORIES.filter((c) => byCat[c.key] > 0);
  let acc = 0;
  const stops = active.map((c) => {
    const pct = (byCat[c.key] / (total || 1)) * 360;
    const seg = `${c.color} ${acc}deg ${acc + pct}deg`;
    acc += pct;
    return seg;
  });

  donut.style.background = stops.length
    ? `conic-gradient(${stops.join(', ')})`
    : 'conic-gradient(var(--glass-border) 0deg, var(--glass-border) 360deg)';

  totalEl.textContent = total;

  legend.innerHTML = active.map((c) => `
    <li>
      <span class="dot" style="background:${c.color}"></span>
      <strong>${c.label}</strong> · ${byCat[c.key]}
    </li>
  `).join('') || '<li style="color:var(--text-muted);">Sin datos</li>';
}

/* ============================================================
   SPARKLINE SVG
   ============================================================ */
function renderSparkline(days) {
  const line = $('#spark-line');
  const area = $('#spark-area');
  const dots = $('#spark-dots');
  const labels = $('#spark-labels');
  if (!line) return;

  const w = 300, h = 80, pad = 10;
  const max = Math.max(...days.map((d) => d.count), 1);
  const stepX = (w - pad * 2) / (days.length - 1);

  const pts = days.map((d, i) => {
    const x = pad + i * stepX;
    const y = h - pad - (d.count / max) * (h - pad * 2);
    return [x, y];
  });

  const polyline = pts.map(([x, y]) => `${x},${y}`).join(' ');
  line.setAttribute('points', polyline);

  const areaPath = `M ${pts[0][0]},${h - pad} L ${pts.map((p) => p.join(',')).join(' L ')} L ${pts[pts.length - 1][0]},${h - pad} Z`;
  area.setAttribute('d', areaPath);

  dots.innerHTML = pts.map(([x, y], i) => `
    <circle class="sparkline__dot" cx="${x}" cy="${y}" r="4">
      <title>${days[i].count} clicks</title>
    </circle>`).join('');

  const dayNames = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  labels.innerHTML = days.map((d) => dayNames[d.date.getDay()]).join(' ');
}

/* ============================================================
   EXPORTAR CSV
   ============================================================ */
function exportCSV() {
  const { data } = getStats();
  const rows = [['Link ID', 'Clicks', 'Último click']];
  Object.entries(data).forEach(([id, v]) => {
    rows.push([id, v.count, new Date(v.last).toLocaleString('es-MX')]);
  });
  const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `adonay99-analytics-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}