/**
 * ============================================================
 *  EDITOR EN VIVO — Adonay99 Link in Bio
 *  🔐 Autenticación EN MEMORIA: al cerrar el drawer se revoca
 *     el acceso y vuelve a pedir contraseña.
 * ============================================================
 */
import { $ } from '../utils/dom.js';

const STORAGE_KEY   = 'adonay99-custom-data';
const EDITOR_THEME  = 'editor-theme';
const ADMIN_PASSWORD = 'adonay99'; // 🔐 Contraseña del admin

/* 🔐 CAMBIO: autenticación en memoria (NO en localStorage) */
let isAuthed = false;
let rememberSession = false; // si el usuario marca "recordar", dura hasta cerrar pestaña

/* ============================================================
   ESTADO
   ============================================================ */
let state = {
  name:   'Adonay99',
  bio:    'Músico(a) · 📍 CDMX · 27 años<br />Artista urbano MX 🇲🇽',
  accent: '#C084FC',
  links:  []
};

/* ============================================================
   HISTORIAL (undo / redo)
   ============================================================ */
const history = { stack: [], index: -1, max: 50 };

function pushHistory(label = 'cambio') {
  history.stack = history.stack.slice(0, history.index + 1);
  history.stack.push({
    snapshot: JSON.parse(JSON.stringify(state)),
    label,
    time: Date.now()
  });
  if (history.stack.length > history.max) history.stack.shift();
  history.index = history.stack.length - 1;
  updateHistoryUI();
}

function undo() {
  if (history.index <= 0) { showToast('⚠️ Nada que deshacer'); return; }
  const done = history.stack[history.index];
  history.index--;
  state = JSON.parse(JSON.stringify(history.stack[history.index].snapshot));
  applyState();
  renderLinksList();
  morphAccent(state.accent, true);
  showToast(`↩️ Deshecho: ${done.label}`);
}

function redo() {
  if (history.index >= history.stack.length - 1) { showToast('⚠️ Nada que rehacer'); return; }
  history.index++;
  state = JSON.parse(JSON.stringify(history.stack[history.index].snapshot));
  applyState();
  renderLinksList();
  morphAccent(state.accent, true);
  showToast(`↪️ Rehizo: ${history.stack[history.index].label}`);
}

function updateHistoryUI() {
  const undoBtn = $('#btn-undo');
  const redoBtn = $('#btn-redo');
  const label   = $('#history-label');
  if (undoBtn) undoBtn.disabled = history.index <= 0;
  if (redoBtn) redoBtn.disabled = history.index >= history.stack.length - 1;
  if (label && history.stack[history.index]) {
    label.textContent = `📝 ${history.stack[history.index].label}`;
  }
}

/* ============================================================
   🔐 AUTENTICACIÓN (en memoria)
   ============================================================ */
function isAuthenticated() {
  return isAuthed === true;
}

function setAuthenticated(val) {
  isAuthed = val;
  // Si quiere recordar sesión, usar sessionStorage (se borra al cerrar pestaña)
  if (rememberSession && val) {
    sessionStorage.setItem('adonay99-auth', 'true');
  } else if (!val) {
    sessionStorage.removeItem('adonay99-auth');
  }
}

function openPasswordModal() {
  const modal = $('#password-modal');
  if (!modal) return;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  setTimeout(() => $('#password-input')?.focus(), 100);
}

function closePasswordModal() {
  const modal = $('#password-modal');
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  const input = $('#password-input');
  if (input) {
    input.value = '';
    input.classList.remove('is-error');
  }
  $('#password-error')?.classList.remove('is-visible');
}

function checkPassword(password) {
  if (password === ADMIN_PASSWORD) {
    // Leer checkbox "recordar" si existe
    const rememberCb = $('#remember-session');
    rememberSession = rememberCb ? rememberCb.checked : false;

    setAuthenticated(true);
    closePasswordModal();
    openEditorDrawer();
    showToast('🔓 Acceso concedido');
    return true;
  } else {
    const input = $('#password-input');
    const error = $('#password-error');
    input?.classList.add('is-error');
    error?.classList.add('is-visible');
    setTimeout(() => input?.classList.remove('is-error'), 500);
    return false;
  }
}

/* 🔐 CAMBIO: revocar acceso al cerrar drawer */
function revokeAccess() {
  setAuthenticated(false);
  console.log('🔒 Acceso revocado. Se pedirá contraseña de nuevo.');
}

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
export function initEditor(defaultLinks) {
  const fab = $('#editor-open');
  if (!fab) return;

  // FAB siempre visible
  fab.style.display = 'grid';

  // 🔐 CAMBIO: restaurar sesión SOLO si el usuario marcó "recordar"
  if (sessionStorage.getItem('adonay99-auth') === 'true') {
    isAuthed = true;
    rememberSession = true;
  }

  // Cargar datos persistidos
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try { state = { ...state, ...JSON.parse(saved) }; }
    catch (e) { console.warn('[Editor] Datos corruptos, usando defaults'); }
  }
  if (!state.links.length && defaultLinks?.listen) {
    state.links = defaultLinks.listen.slice(0, 6);
  }

  // Snapshot inicial del historial
  history.stack = [{ snapshot: JSON.parse(JSON.stringify(state)), label: 'Inicio', time: Date.now() }];
  history.index = 0;

  applyState();
  bindEvents();
  bindKeyboardShortcuts();
  startAutosave();

  console.log('🎛️ Editor en vivo listo.');
}

/* ============================================================
   EVENTOS PRINCIPALES
   ============================================================ */
function bindEvents() {
  const drawer   = $('#editor-drawer');
  const backdrop = $('#editor-backdrop');

  // 🔐 CAMBIO: FAB → siempre pide contraseña si no está autenticado
  $('#editor-open')?.addEventListener('click', () => {
    if (isAuthenticated()) {
      openEditorDrawer();
    } else {
      openPasswordModal();
    }
  });

  // Modal de contraseña
  $('#password-modal .password-modal__close')?.addEventListener('click', closePasswordModal);
  $('#password-modal .password-modal__backdrop')?.addEventListener('click', closePasswordModal);
  $('#password-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const password = $('#password-input').value;
    checkPassword(password);
  });

  // Toggle mostrar/ocultar contraseña
  $('#toggle-password')?.addEventListener('click', () => {
    const input = $('#password-input');
    if (!input) return;
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    $('#toggle-password').textContent = isPassword ? '🙈' : '👁️';
  });

  // Drawer
  const openEditorDrawer = () => {
    drawer.classList.add('is-open');
    backdrop.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    renderLinksList();
  };

  const closeEditorDrawer = () => {
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    revokeAccess(); // 🔐 CAMBIO: revocar acceso al cerrar
  };

  $('#editor-close')?.addEventListener('click', closeEditorDrawer);
  backdrop?.addEventListener('click', closeEditorDrawer);

  // Perfil
  $('#edit-name')?.addEventListener('input', (e) => {
    state.name = e.target.value;
    applyState();
    queueHistory('Editar nombre');
  });

  $('#edit-bio')?.addEventListener('input', (e) => {
    state.bio = e.target.value.replace(/\n/g, '<br />');
    applyState();
    queueHistory('Editar bio');
  });

  // Swatches de color
  document.querySelectorAll('.accent-swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('.accent-swatch').forEach((s) => s.classList.remove('is-active'));
      sw.classList.add('is-active');
      state.accent = sw.dataset.color;
      morphAccent(sw.dataset.color);
      pushHistory('Cambiar color');
    });
  });

  // Links
  $('#add-link')?.addEventListener('click', addLink);

  // Footer del drawer
  $('#editor-save')?.addEventListener('click', saveAll);
  $('#editor-reset')?.addEventListener('click', resetAll);

  // Toolbar
  $('#btn-undo')?.addEventListener('click', undo);
  $('#btn-redo')?.addEventListener('click', redo);
  $('#btn-export')?.addEventListener('click', exportJSON);
  $('#btn-import')?.addEventListener('change', (e) => {
    if (e.target.files[0]) importJSON(e.target.files[0]);
  });
  $('#btn-drawer-theme')?.addEventListener('click', toggleDrawerTheme);

  // Restaurar tema del drawer
  drawer?.setAttribute('data-editor-theme', localStorage.getItem(EDITOR_THEME) || 'dark');
}

/* ============================================================
   HISTORIAL DEBOUNCED (para inputs)
   ============================================================ */
let historyTimer = null;
function queueHistory(label) {
  clearTimeout(historyTimer);
  historyTimer = setTimeout(() => pushHistory(label), 800);
}

/* ============================================================
   MORPHING DE ACENTO (interpolación RGB)
   ============================================================ */
function morphAccent(newColor, skipHistory = false) {
  const root = document.documentElement;
  const current = getComputedStyle(root).getPropertyValue('--color-lila').trim();
  const from = parseColor(current);
  const to   = hexToRgb(newColor);
  const duration = 600;
  const start = performance.now();

  function step(now) {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    const r = Math.round(from.r + (to.r - from.r) * eased);
    const g = Math.round(from.g + (to.g - from.g) * eased);
    const b = Math.round(from.b + (to.b - from.b) * eased);
    root.style.setProperty('--color-lila', `rgb(${r}, ${g}, ${b})`);
    root.style.setProperty('--color-lila-rgb', `${r}, ${g}, ${b}`);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);

  if (!skipHistory) {
    document.querySelectorAll('.accent-swatch').forEach((s) => {
      s.classList.toggle('is-active', s.dataset.color.toLowerCase() === newColor.toLowerCase());
    });
  }
}

function parseColor(str) {
  if (str.startsWith('#')) return hexToRgb(str);
  const m = str.match(/\d+/g);
  return m ? { r: +m[0], g: +m[1], b: +m[2] } : hexToRgb('#C084FC');
}

function hexToRgb(hex) {
  const m = hex.replace('#', '').match(/.{2}/g);
  return { r: parseInt(m[0], 16), g: parseInt(m[1], 16), b: parseInt(m[2], 16) };
}

/* ============================================================
   RENDERIZAR LISTA DE LINKS (FLIP + drag)
   ============================================================ */
function renderLinksList() {
  const list = $('#editor-links-list');
  if (!list) return;
  list.innerHTML = '';

  state.links.forEach((link, i) => {
    const li = document.createElement('li');
    li.className = 'editor-link-item item-enter';
    li.style.animationDelay = `${i * 0.05}s`;
    li.draggable = true;
    li.dataset.index = i;
    li.innerHTML = `
      <span class="editor-link-item__handle">⠿</span>
      <div class="editor-link-item__content">
        <span class="editor-link-item__title">${escapeHTML(link.title)}</span>
        <span class="editor-link-item__url">${escapeHTML(link.url)}</span>
      </div>
      <div class="editor-link-item__actions">
        <button class="editor-link-item__btn editor-link-item__btn--edit" title="Editar">✎</button>
        <button class="editor-link-item__btn editor-link-item__btn--del" title="Eliminar">🗑</button>
      </div>
    `;
    list.appendChild(li);
  });

  bindDragDrop();
  bindItemActions();
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/* ============================================================
   DRAG & DROP CON FLIP
   ============================================================ */
function bindDragDrop() {
  const list = $('#editor-links-list');
  let dragged = null;

  list.querySelectorAll('.editor-link-item').forEach((item) => {
    item.addEventListener('dragstart', (e) => {
      dragged = item;
      item.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    item.addEventListener('dragend', () => {
      item.classList.remove('is-dragging');
      list.querySelectorAll('.editor-link-item').forEach((i) => i.classList.remove('is-drag-over'));
      dragged = null;
    });

    item.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (item === dragged) return;
      item.classList.add('is-drag-over');
    });

    item.addEventListener('dragleave', () => item.classList.remove('is-drag-over'));

    item.addEventListener('drop', (e) => {
      e.preventDefault();
      if (!dragged || item === dragged) return;
      item.classList.remove('is-drag-over');

      const items = [...list.children];
      const first = new Map();
      items.forEach((el) => first.set(el, el.getBoundingClientRect()));

      const fromIdx = +dragged.dataset.index;
      const toIdx   = +item.dataset.index;
      const [moved] = state.links.splice(fromIdx, 1);
      state.links.splice(toIdx, 0, moved);
      pushHistory('Reordenar link');

      if (fromIdx < toIdx) item.after(dragged);
      else item.before(dragged);

      const newItems = [...list.children];
      newItems.forEach((el, i) => {
        el.dataset.index = i;
        const f = first.get(el);
        if (!f) return;
        const l = el.getBoundingClientRect();
        const dx = f.left - l.left;
        const dy = f.top - l.top;
        if (dx || dy) {
          el.classList.remove('flip-animate');
          el.style.transform = `translate(${dx}px, ${dy}px)`;
          el.offsetHeight;
          el.classList.add('flip-animate');
          el.style.transform = '';
          setTimeout(() => el.classList.remove('flip-animate'), 400);
        }
      });
    });
  });
}

/* ============================================================
   ACCIONES POR ITEM
   ============================================================ */
function bindItemActions() {
  $('#editor-links-list')?.querySelectorAll('.editor-link-item').forEach((item) => {
    const idx = +item.dataset.index;

    item.querySelector('.editor-link-item__btn--del')?.addEventListener('click', () => {
      item.classList.add('item-exit');
      setTimeout(() => {
        state.links.splice(idx, 1);
        pushHistory('Eliminar link');
        renderLinksList();
      }, 400);
    });

    item.querySelector('.editor-link-item__btn--edit')?.addEventListener('click', () => {
      const link = state.links[idx];
      const newTitle = prompt('Nuevo título:', link.title);
      if (newTitle === null) return;
      const newUrl = prompt('Nueva URL:', link.url);
      if (newUrl === null) return;
      state.links[idx] = { ...link, title: newTitle, url: newUrl };
      pushHistory('Editar link');
      renderLinksList();
    });
  });
}

/* ============================================================
   AGREGAR LINK
   ============================================================ */
function addLink() {
  const title = prompt('Título del link (ej: 🎵 Mi Spotify):');
  if (!title) return;
  const url = prompt('URL (https://...):');
  if (!url) return;
  state.links.push({ id: 'custom-' + Date.now(), title, url, icon: 'globe' });
  pushHistory('Agregar link');
  renderLinksList();
  showToast('➕ Link agregado');
}

/* ============================================================
   GUARDAR / RESET
   ============================================================ */
function saveAll() {
  const btn = $('#editor-save');
  btn?.classList.add('is-saving');

  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  applyState();

  setTimeout(() => {
    btn?.classList.remove('is-saving');
    showToast('💾 Cambios guardados');
    launchConfetti();
  }, 700);
}

function resetAll() {
  if (!confirm('¿Seguro? Se perderán tus cambios.')) return;
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem('adonay99-auth');
  isAuthed = false;
  location.reload();
}

/* ============================================================
   EXPORTAR / IMPORTAR JSON
   ============================================================ */
function exportJSON() {
  const dataStr = JSON.stringify(state, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `adonay99-config-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('📥 JSON exportado');
}

function importJSON(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.links || !data.name) throw new Error('Formato inválido');
      state = { ...state, ...data };
      pushHistory('Importar JSON');
      applyState();
      renderLinksList();
      morphAccent(state.accent, true);
      showToast('📤 JSON importado');
    } catch (err) {
      showToast('❌ JSON inválido');
      console.error('[Import]', err);
    }
  };
  reader.readAsText(file);
}

/* ============================================================
   TEMA DEL DRAWER
   ============================================================ */
function toggleDrawerTheme() {
  const drawer = $('#editor-drawer');
  if (!drawer) return;
  const current = drawer.getAttribute('data-editor-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  drawer.setAttribute('data-editor-theme', next);
  localStorage.setItem(EDITOR_THEME, next);
  showToast(`🌓 Editor en modo ${next === 'dark' ? 'oscuro' : 'claro'}`);
}

/* ============================================================
   APLICAR ESTADO AL DOM
   ============================================================ */
function applyState() {
  const nameEl = document.querySelector('.profile-name');
  if (nameEl) {
    nameEl.innerHTML = `${escapeHTML(state.name)} <span class="verified" title="Verificado">✔</span>`;
  }

  const bioEl = document.querySelector('.profile-bio');
  if (bioEl) bioEl.innerHTML = state.bio;

  const nameInput = $('#edit-name');
  const bioInput  = $('#edit-bio');
  if (nameInput && nameInput.value !== state.name) nameInput.value = state.name;
  if (bioInput) {
    const plain = state.bio.replace(/<br \/>/g, '\n');
    if (bioInput.value !== plain) bioInput.value = plain;
  }

  document.querySelectorAll('.accent-swatch').forEach((s) => {
    s.classList.toggle('is-active', s.dataset.color.toLowerCase() === state.accent.toLowerCase());
  });

  updateHistoryUI();
}

/* ============================================================
   ATAJOS DE TECLADO
   ============================================================ */
function bindKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    const drawerOpen = $('#editor-drawer')?.classList.contains('is-open');
    const modalOpen = $('#password-modal')?.classList.contains('is-open');
    const isTyping = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
    const mod = e.ctrlKey || e.metaKey;

    if (mod && e.key === 's') { e.preventDefault(); if (drawerOpen) saveAll(); }
    if (mod && e.key === 'z' && !e.shiftKey) { if (drawerOpen && !isTyping) { e.preventDefault(); undo(); } }
    if ((mod && e.shiftKey && e.key === 'z') || (mod && e.key === 'y')) {
      if (drawerOpen && !isTyping) { e.preventDefault(); redo(); }
    }
    if (mod && e.key === 'e') { if (drawerOpen) { e.preventDefault(); exportJSON(); } }
    if (mod && e.key === 'k') { if (drawerOpen) { e.preventDefault(); addLink(); } }
    if (e.key === 'Escape') {
      if (modalOpen) closePasswordModal();
      else if (drawerOpen) {
        $('#editor-drawer')?.classList.remove('is-open');
        $('#editor-backdrop')?.classList.remove('is-open');
        revokeAccess(); // 🔐 CAMBIO: revocar acceso con ESC también
      }
    }
  });
}

/* ============================================================
   AUTOSAVE
   ============================================================ */
let autosaveTimer = null;
function startAutosave() {
  document.addEventListener('input', (e) => {
    if (!e.target.closest('#editor-drawer')) return;
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const label = $('#history-label');
      if (label) {
        label.textContent = '✓ Guardado automáticamente';
        label.classList.add('is-saved');
        setTimeout(() => label.classList.remove('is-saved'), 1500);
      }
    }, 2000);
  });
}

/* ============================================================
   TOAST
   ============================================================ */
function showToast(msg) {
  const toast = $('#toast');
  if (!toast) return;
  toast.querySelector('.toast__msg').textContent = msg;
  toast.classList.add('is-visible');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('is-visible'), 2500);
}

/* ============================================================
   CONFETTI
   ============================================================ */
function launchConfetti() {
  const canvas = $('#confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width  = innerWidth;
  canvas.height = innerHeight;

  const colors = ['#C084FC', '#F472B6', '#60A5FA', '#34D399', '#FBBF24'];
  const particles = Array.from({ length: 120 }, () => ({
    x: canvas.width / 2,
    y: canvas.height / 2,
    vx: (Math.random() - 0.5) * 20,
    vy: (Math.random() - 0.5) * 20 - 8,
    size: Math.random() * 8 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    rotation: Math.random() * 360,
    rotSpeed: (Math.random() - 0.5) * 20,
    life: 1
  }));

  let frame = 0;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      p.vy += 0.4;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotSpeed;
      p.life -= 0.012;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    });
    frame++;
    if (frame < 120) requestAnimationFrame(animate);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  animate();
}