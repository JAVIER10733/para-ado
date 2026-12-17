export function renderHighlights(highlights) {
  const container = document.getElementById('highlights');
  if (!container) return;

  container.innerHTML = highlights.map(h => `
    <button class="highlight" data-id="${h.id}" aria-label="${h.label}">
      <span class="highlight-ring">
        <img src="${h.img}" alt="${h.label}" loading="lazy" />
      </span>
      <span class="highlight-label">${h.label}</span>
    </button>
  `).join('');

  // Disparar animación de entrada escalonada
  setTimeout(() => {
    container.querySelectorAll('.highlight').forEach((el, i) => {
      el.style.animationDelay = `${i * 0.1}s`;
    });
  }, 50);
}