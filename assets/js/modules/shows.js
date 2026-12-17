import { trackClick } from './analytics.js';

export function renderShows(shows) {
  const container = document.getElementById('shows-list');
  if (!container) return;

  if (shows.length === 0) {
    container.innerHTML = '<p style="text-align:center; color:var(--text-secondary); padding:var(--sp-5);">Sin shows programados por ahora 🎤</p>';
    return;
  }

  container.innerHTML = shows.map(show => `
    <article class="show-card">
      <div class="show-card__date">
        <span class="show-card__day">${show.day}</span>
        <span class="show-card__month">${show.month}</span>
      </div>
      <div class="show-card__info">
        <h3 class="show-card__name">${show.name}</h3>
        <p class="show-card__place">${show.place}</p>
      </div>
      <a href="${show.ticketUrl}" class="show-card__cta" target="_blank" rel="noopener" data-link-id="${show.id}">
        Boletos
      </a>
    </article>
  `).join('');

  // Analytics para los botones de boletos
  container.querySelectorAll('.show-card__cta').forEach(btn => {
    btn.addEventListener('click', () => trackClick(btn.dataset.linkId));
  });
}