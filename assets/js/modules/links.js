import { trackClick } from './analytics.js';

// Iconos monocromáticos (un solo color, necesitan ajuste de tema)
const MONO_ICONS = ['x', 'threads', 'tiktok', 'whatsapp'];

const isMono = (icon) => MONO_ICONS.includes(icon);

export function renderLinks(linksData) {
  const sections = {
    'links-listen':    linksData.listen,
    'links-youtube':   linksData.youtube,
    'links-instagram': linksData.instagram
  };

  // Renderizar grids de links
  for (const [containerId, links] of Object.entries(sections)) {
    const container = document.getElementById(containerId);
    if (!container) continue;

    container.innerHTML = links.map(link => `
      <a href="${link.url}" class="link-button" data-link-id="${link.id}" target="_blank" rel="noopener">
        <div class="link-button__content">
          <img 
            src="assets/images/icons/${link.icon}.svg" 
            alt="" 
            class="link-button__icon ${isMono(link.icon) ? 'icon-mono' : ''}" 
            loading="lazy" 
          />
          <span>${link.title}</span>
        </div>
        <span class="link-button__arrow">→</span>
      </a>
    `).join('');
  }

  // Renderizar pills de redes sociales
  const socialContainer = document.getElementById('links-social');
  if (socialContainer && linksData.social) {
    socialContainer.innerHTML = linksData.social.map(link => `
      <a href="${link.url}" class="social-pill" data-link-id="${link.id}" target="_blank" rel="noopener" aria-label="${link.title}">
        <img 
          src="assets/images/icons/${link.icon}.svg" 
          alt="" 
          class="${isMono(link.icon) ? 'icon-mono' : ''}" 
          loading="lazy" 
        />
        <span>${link.title}</span>
      </a>
    `).join('');
  }

  // Adjuntar eventos de analytics
  attachAnalytics();
}

function attachAnalytics() {
  const trackableElements = document.querySelectorAll('[data-link-id]');
  trackableElements.forEach(el => {
    el.addEventListener('click', () => trackClick(el.dataset.linkId));
  });
}