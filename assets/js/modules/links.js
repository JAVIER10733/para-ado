import { trackClick } from './analytics.js';

const MONO_ICONS = ['x', 'threads', 'tiktok', 'whatsapp'];
const isMono = (icon) => MONO_ICONS.includes(icon);

export function renderLinks(linksData) {
  // Leer del editor si existe
  const saved = localStorage.getItem('adonay99-custom-data');
  let customState = null;
  if (saved) {
    try { customState = JSON.parse(saved); }
    catch (e) { console.warn('[Links] Datos corruptos'); }
  }

  const sections = {
    'links-listen':    customState?.listenLinks || linksData.listen,
    'links-youtube':   customState?.youtubeLinks || linksData.youtube,
    'links-instagram': customState?.instagramLinks || linksData.instagram
  };

  for (const [containerId, links] of Object.entries(sections)) {
    const container = document.getElementById(containerId);
    if (!container) continue;

    container.innerHTML = links.map(link => `
      <a href="${link.url}" class="link-button" data-link-id="${link.id}" target="_blank" rel="noopener">
        <div class="link-button__content">
          <img src="assets/images/icons/${link.icon}.svg" alt=""
               class="link-button__icon ${isMono(link.icon) ? 'icon-mono' : ''}"
               loading="lazy" />
          <span>${link.title}</span>
        </div>
        <span class="link-button__arrow">→</span>
      </a>
    `).join('');
  }

  const socialContainer = document.getElementById('links-social');
  if (socialContainer) {
    const socialLinks = customState?.socialLinks || linksData.social;
    socialContainer.innerHTML = socialLinks.map(link => `
      <a href="${link.url}" class="social-pill" data-link-id="${link.id}" target="_blank" rel="noopener" aria-label="${link.title}">
        <img src="assets/images/icons/${link.icon}.svg" alt=""
             class="${isMono(link.icon) ? 'icon-mono' : ''}" loading="lazy" />
        <span>${link.title}</span>
      </a>
    `).join('');
  }

  attachAnalytics();
}

function attachAnalytics() {
  document.querySelectorAll('[data-link-id]').forEach(el => {
    el.addEventListener('click', () => trackClick(el.dataset.linkId));
  });
}

// Escuchar cambios del editor
window.addEventListener('editor-updated', (e) => {
  console.log('🔄 Editor actualizado, re-renderizando links...');
  const state = e.detail;
  
  const sections = {
    'links-listen': state.listenLinks,
    'links-youtube': state.youtubeLinks,
    'links-instagram': state.instagramLinks
  };

  for (const [containerId, links] of Object.entries(sections)) {
    const container = document.getElementById(containerId);
    if (!container || !links) continue;

    container.innerHTML = links.map(link => `
      <a href="${link.url}" class="link-button" data-link-id="${link.id}" target="_blank" rel="noopener">
        <div class="link-button__content">
          <img src="assets/images/icons/${link.icon}.svg" alt=""
               class="link-button__icon ${isMono(link.icon) ? 'icon-mono' : ''}"
               loading="lazy" />
          <span>${link.title}</span>
        </div>
        <span class="link-button__arrow">→</span>
      </a>
    `).join('');
  }

  const socialContainer = document.getElementById('links-social');
  if (socialContainer && state.socialLinks) {
    socialContainer.innerHTML = state.socialLinks.map(link => `
      <a href="${link.url}" class="social-pill" data-link-id="${link.id}" target="_blank" rel="noopener" aria-label="${link.title}">
        <img src="assets/images/icons/${link.icon}.svg" alt=""
             class="${isMono(link.icon) ? 'icon-mono' : ''}" loading="lazy" />
        <span>${link.title}</span>
      </a>
    `).join('');
  }

  attachAnalytics();
});