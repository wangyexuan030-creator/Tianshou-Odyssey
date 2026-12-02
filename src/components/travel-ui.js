import { interfaceArt } from './card-art.js';
import '../pages/cards-page.css';
import '../pages/travel-pages.css';

export function label(tag, value, className = '') {
  const element = document.createElement(tag);
  element.textContent = value;
  element.className = className;
  return element;
}

export function travelButton(value, action, primary = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `cards-art-button ${primary ? 'is-primary' : ''}`;
  button.append(interfaceArt(primary ? 'buttonRed' : 'buttonGold'), label('span', value));
  button.onclick = action;
  return button;
}

export function pageShell(container, title, back, className = '') {
  container.innerHTML = `<main class="cards-screen"><section class="cards-stage travel-stage ${className}">
    <div class="cards-landscape"></div><header class="cards-page-header">
    <a class="cards-brand" href="#/" aria-label="天寿山行记首页"><svg viewBox="30 280 1400 500" aria-hidden="true"><image href="./assets/images/maps/ChatGPT 图像 2026年11月27日 15_08_33-1.webp" width="1448" height="1086"/></svg></a>
    <div class="cards-page-title"><h1></h1></div><div class="cards-return"></div></header>
    <div class="travel-content"></div><p class="travel-message" role="status" aria-live="polite"></p></section></main>`;
  const stage = container.querySelector('.cards-stage');
  stage.querySelector('.cards-landscape').append(interfaceArt('backgroundCatalog'));
  stage.querySelector('.cards-page-title').prepend(interfaceArt('title'));
  stage.querySelector('h1').textContent = title;
  stage.querySelector('.cards-return').append(travelButton('返回地图', back));
  const resize = () => stage.style.setProperty('--cards-scale', String(Math.min(container.clientWidth / 1280, window.innerHeight / 720)));
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  window.addEventListener('resize', resize);
  resize();
  return {
    stage,
    content: stage.querySelector('.travel-content'),
    message: stage.querySelector('.travel-message'),
    destroy() { observer.disconnect(); window.removeEventListener('resize', resize); },
  };
}

export function titledPanel(title, className = '') {
  const panel = document.createElement('section');
  panel.className = `travel-paper ${className}`;
  const heading = label('h2', title, 'travel-panel-title');
  heading.prepend(interfaceArt('title'));
  panel.append(heading);
  return panel;
}
