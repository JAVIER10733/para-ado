/**
 * Helpers para manipulación del DOM
 */
export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => document.querySelectorAll(selector);

export const createEl = (tag, className, html = '') => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.innerHTML = html;
  return el;
};

/**
 * Activa el blur-up cuando la imagen termina de cargar
 */
export function initImageFade(selector = '.img-fade') {
  document.querySelectorAll(selector).forEach((img) => {
    if (img.complete) {
      img.classList.add('is-loaded');
    } else {
      img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
      img.addEventListener('error', () => img.classList.add('is-loaded'), { once: true });
    }
  });
}