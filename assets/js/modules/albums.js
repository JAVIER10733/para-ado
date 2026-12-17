import { initImageFade } from '../utils/dom.js';

export function renderAlbums(albums) {
  const container = document.getElementById('albums-grid');
  if (!container) return;

  // Limpiar skeletons
  container.innerHTML = '';

  container.innerHTML = albums.map(album => `
    <article class="album-card">
      <div class="album-cover">
        <img 
          src="${album.cover}" 
          alt="Portada de ${album.title}" 
          class="img-fade"
          loading="lazy" 
          width="640" 
          height="640" 
        />
        <span class="album-badge">♫ ${album.badge}</span>
      </div>
      <div class="album-info">
        <h3 class="album-title">${album.title}</h3>
        <p class="album-feat">${album.feat}</p>
      </div>
    </article>
  `).join('');

  // Activar efecto blur-up en las portadas
  initImageFade('.album-cover img');
}