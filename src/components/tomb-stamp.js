import { tombKnowledge } from '../data/tombKnowledge.js';

const namespace = 'http://www.w3.org/2000/svg';
const coreCells = { M12: 0, M23: 1, M22: 2 };
let sequence = 0;

export function tombStampArt(nodeId) {
  const knowledge = tombKnowledge[nodeId];
  const cell = knowledge ? knowledge.artIndex % 9 : coreCells[nodeId];
  const file = knowledge
    ? `sheet_tombs_0${knowledge.artIndex < 9 ? 5 : 6}_stamps.webp`
    : 'sheet_core_stamps_3x1.webp';
  const row = knowledge ? Math.floor(cell / 3) : 0;
  const column = cell % 3;
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('viewBox', '0 0 1 1');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.overflow = 'hidden';
  const clipId = `task-stamp-${++sequence}`;
  const definitions = document.createElementNS(namespace, 'defs');
  const clip = document.createElementNS(namespace, 'clipPath');
  clip.setAttribute('id', clipId);
  clip.setAttribute('clipPathUnits', 'userSpaceOnUse');
  const rectangle = document.createElementNS(namespace, 'rect');
  rectangle.setAttribute('width', '1');
  rectangle.setAttribute('height', '1');
  clip.append(rectangle);definitions.append(clip);
  const window = document.createElementNS(namespace, 'g');
  window.setAttribute('clip-path', `url(#${clipId})`);
  const image = document.createElementNS(namespace, 'image');
  image.setAttribute('href', `./assets/images/tombs/${file}`);
  image.setAttribute('x', String(-column));
  image.setAttribute('y', String(-row));
  image.setAttribute('width', '3');
  image.setAttribute('height', knowledge ? '3' : '1');
  image.setAttribute('preserveAspectRatio', 'none');
  window.append(image);svg.append(definitions, window);
  return svg;
}
