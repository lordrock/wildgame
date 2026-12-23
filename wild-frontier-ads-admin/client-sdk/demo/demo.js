import { createWildFrontierAds } from '../dist/index.js';

const ads = createWildFrontierAds({
  apiUrl: 'http://localhost:4000',
  slots: {
    'position-01': document.getElementById('ad-1'),
    'position-02': document.getElementById('ad-2'),
  },
});

for (const button of document.querySelectorAll('[data-screen]')) {
  button.addEventListener('click', () => ads.setScreen(button.dataset.screen));
}
ads.setScreen('menu');
