import { cards } from '../data/cards.js';

const root = './assets/images/cards/';
const svgNamespace = 'http://www.w3.org/2000/svg';

// Coordinates are measured in grid cells, independently of the source resolution.
export function sheetArt(file, box, className = '') {
  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('viewBox', box.join(' '));
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('card-sheet-art');
  if (className) svg.classList.add(className);
  const image = document.createElementNS(svgNamespace, 'image');
  image.setAttribute('href', root + file);
  image.setAttribute('width', '3');
  image.setAttribute('height', '3');
  svg.append(image);
  return svg;
}

export function illustration(id) {
  const number = Number(id.slice(1)) - 1;
  const sheet = id.startsWith('F') ? Math.floor(number / 9) + 1 : Math.floor(number / 9) + 4;
  const index = number % 9;
  const file = `sheet_0${sheet}_${id.startsWith('F') ? 'fengyun' : 'yanhuo'}.webp`;
  return sheetArt(file, [index % 3, Math.floor(index / 3), 1, 1], 'card-illustration');
}

// Tight windows remove the transparent padding around each UI asset.
const windows = {
  backgroundCatalog: [6, 0.075, 0.3, 0.89, 0.507],
  backgroundHand: [6, 1.06, 0.3, 0.89, 0.507],
  title: [6, 2.025, 0.35, 0.95, 0.39],
  buttonRed: [6, 0.025, 1.31, 0.95, 0.38],
  buttonGold: [6, 1.025, 1.34, 0.95, 0.35],
  frameF: [6, 2.17, 1.03, 0.61, 0.93],
  frameY: [6, 0.17, 2.02, 0.61, 0.93],
  backF: [6, 1.17, 2.02, 0.61, 0.93],
  backY: [6, 2.17, 2.02, 0.61, 0.93],
  empty: [7, 0.21, 0.06, 0.58, 0.88],
  detail: [7, 1.04, 0.31, 0.92, 0.38],
  tabSelected: [7, 2.04, 0.31, 0.92, 0.38],
  tabDefault: [7, 0.04, 1.31, 0.92, 0.38],
  lock: [7, 1.19, 1.17, 0.62, 0.65],
  iconF: [7, 2.05, 1.22, 0.9, 0.57],
  iconY: [7, 0.19, 2.03, 0.62, 0.9],
  back: [7, 1.13, 2.22, 0.74, 0.62],
  progress: [7, 2.04, 2.36, 0.92, 0.27],
};

export function interfaceArt(name) {
  const [sheet, ...box] = windows[name];
  const art = sheetArt(`sheet_0${sheet}_ui.webp`, box);
  art.setAttribute('preserveAspectRatio', 'none');
  return art;
}

export function cardTile(id, { locked = false, selected = false, compact = false } = {}) {
  const card = cards[id];
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = `painted-card ${compact ? 'is-compact' : ''} ${locked ? 'is-locked' : ''} ${selected ? 'is-selected' : ''}`;
  tile.dataset.cardId = id;
  tile.setAttribute('aria-label', card.name + (locked ? '，尚未收集' : ''));
  tile.setAttribute('aria-pressed', String(selected));
  const art = document.createElement('span');
  art.className = 'painted-card-picture';
  art.append(illustration(id));
  const frame = document.createElement('span');
  frame.className = 'painted-card-frame';
  frame.append(interfaceArt(card.deck === 'F' ? 'frameF' : 'frameY'));
  const title = document.createElement('span');
  title.className = 'painted-card-title';
  title.textContent = card.name;
  const type = document.createElement('span');
  type.className = 'painted-card-type';
  type.append(interfaceArt(card.deck === 'F' ? 'iconF' : 'iconY'));
  type.append(card.deck === 'F' ? '大明风云卡' : '昌平烟火卡');
  tile.append(art, frame, title, type);
  if (locked) {
    const lock = document.createElement('span');
    lock.className = 'painted-card-lock';
    lock.append(interfaceArt('lock'));
    tile.append(lock);
  }
  return tile;
}
