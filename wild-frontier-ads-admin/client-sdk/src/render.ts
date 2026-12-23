import type { Ad, Screen } from './types';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) => {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text; // campaign text is never parsed as HTML
  return node;
};

const hidden = (name: string, value: string) => {
  const input = document.createElement('input');
  input.type = 'hidden';
  input.name = name;
  input.value = value;
  return input;
};

export function renderAd(ad: Ad, image: HTMLImageElement, apiUrl: string, visitor: string, screen: () => Screen | null) {
  const card = el('aside', 'wf-ad');
  card.setAttribute('aria-label', 'Advertisement');

  image.className = 'wf-ad__image';
  image.alt = '';

  const form = el('form', 'wf-ad__form');
  form.method = 'post';
  form.action = `${apiUrl}/api/ads/click`;
  form.target = '_blank';
  form.setAttribute('rel', 'noopener');

  const link = el('button', 'wf-ad__link', 'Click Here');
  link.type = 'submit';
  form.append(hidden('token', ad.token), hidden('visitorId', visitor), link);

  const inGame = () => screen() === 'gameplay';
  if (inGame()) link.tabIndex = -1;
  // Space and Enter are game controls, so they must not activate a focused ad.
  link.addEventListener('keydown', (e) => inGame() && e.preventDefault());
  link.addEventListener('keyup', (e) => inGame() && e.preventDefault());
  link.addEventListener('mousedown', (e) => inGame() && e.preventDefault());

  let lastSubmit = 0;
  form.addEventListener('submit', (e) => {
    // Script-generated clicks, clicks while aiming (pointer lock) and double clicks are dropped.
    if (!e.isTrusted || document.pointerLockElement || Date.now() - lastSubmit < 1000) e.preventDefault();
    else lastSubmit = Date.now();
    link.blur();
  });

  const body = el('div', 'wf-ad__body');
  body.append(el('span', 'wf-ad__label', 'Advertisement'), el('strong', 'wf-ad__title', ad.title), el('p', 'wf-ad__text', ad.description), form);
  card.append(image, body);

  // Keep ad presses from reaching the game's global input handlers (no accidental shots).
  for (const type of ['pointerdown', 'mousedown', 'touchstart', 'click']) {
    card.addEventListener(type, (e) => e.stopPropagation());
  }
  return card;
}
