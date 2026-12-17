import { loadJSON } from './utils/fetch.js';
import { initTheme } from './modules/theme.js';
import { initParticles } from './modules/particles.js';   // 🆕
import { renderLinks } from './modules/links.js';
import { renderAlbums } from './modules/albums.js';
import { renderShows } from './modules/shows.js';
import { initImageFade } from './utils/dom.js';
import { initEditor } from './modules/editor.js';
import { SITE } from './config/site.js';

document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  initParticles();   // 🆕 Arranca el fondo de partículas

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const [links, albums, shows] = await Promise.all([
    loadJSON(SITE.data.links),
    loadJSON(SITE.data.albums),
    loadJSON(SITE.data.shows)
  ]);

  renderAlbums(albums);
  renderShows(shows);
  renderLinks(links);

  initImageFade('.profile-avatar');
  initEditor(links);

  console.log('✅ App inicializada.');
});