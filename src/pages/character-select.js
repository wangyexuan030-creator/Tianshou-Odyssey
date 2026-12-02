import './character-select.css';
import { readSelection, saveSelection, toggleCharacter, changePlayerCount } from '../data/party.js';
import { gameStore } from '../data/gameState.js';

const asset = (name) => `./assets/images/character-select/${name}`;
const generated = (suffix) => asset(`ChatGPT 图像 2026年11月27日 ${suffix}.webp`);
export const characters = [
  { id: 'blue', name: '蓝衣书生', image: generated('14_01_54-4') },
  { id: 'orange', name: '橙衣少女', image: generated('14_03_02-5') },
  { id: 'green', name: '青衣旅人', image: generated('14_03_19-6') },
  { id: 'purple', name: '紫衣游者', image: generated('14_03_42-7') },
];
const banner = asset('深红鎏金华丽横幅牌__end__.webp');
const panel = generated('14_04_31-8');
const title = (text, cls, id = '') => `<h2 class="selection-banner ${cls}" ${id ? `id="${id}"` : ''}><img src="${banner}" alt=""><span>${text}</span></h2>`;

export function mountCharacterSelect(container) {
  document.title = '选择角色 · 天寿山行记';
  let selection = readSelection();
  container.innerHTML = `
    <section class="character-screen" aria-label="选择角色">
      <div class="selection-stage">
        <div class="selection-paper" aria-hidden="true"><img src="${panel}" alt=""></div>
        ${title('选择游玩人数', 'player-title', 'player-title')}
        ${title('选择角色', 'role-title', 'role-title')}
        <div class="player-options" role="group" aria-labelledby="player-title">
          ${[1, 2].map(count => `<button class="player-option" data-count="${count}" type="button" aria-pressed="false">
            <span class="player-icon player-icon-${count}" aria-hidden="true"><img src="${generated(count === 1 ? '11_58_44-2' : '11_59_21-3')}" alt=""></span>
            <span>${count}人</span></button>`).join('')}
        </div>
        <div class="selection-divider" aria-hidden="true"></div>
        <div class="role-options" role="group" aria-labelledby="role-title">
          ${characters.map(character => `<button class="role-card" type="button" data-character="${character.id}" aria-label="${character.name}" aria-pressed="false">
            <img class="role-portrait" src="${character.image}" alt="" draggable="false">
            <span class="role-check" aria-hidden="true"></span>
          </button>`).join('')}
        </div>
        <p class="selection-status" role="status" aria-live="polite"></p>
        <button class="depart-button" type="button"><img src="${asset('古风红金标题装饰底.webp')}" alt=""><span>启程</span></button>
        <a class="selection-back" href="#/">返回</a>
      </div>
    </section>`;
  const status = container.querySelector('.selection-status');
  const update = (message) => {
    container.querySelectorAll('[data-count]').forEach(button => {
      button.setAttribute('aria-pressed', Number(button.dataset.count) === selection.playerCount);
    });
    container.querySelectorAll('[data-character]').forEach(button => {
      const index = selection.characterIds.indexOf(button.dataset.character);
      button.setAttribute('aria-pressed', index !== -1);
      button.querySelector('.role-check').textContent = index === -1 ? '' : selection.playerCount === 1 ? '✓' : String(index + 1);
    });
    status.textContent = message || (selection.characterIds.length === selection.playerCount
      ? `已选择 ${selection.characterIds.length} 位角色，可以启程`
      : `请选择 ${selection.playerCount} 位角色（已选 ${selection.characterIds.length} 位）`);
    saveSelection(selection);
  };
  container.querySelectorAll('[data-count]').forEach(button => button.addEventListener('click', () => {
    selection = changePlayerCount(selection, Number(button.dataset.count));
    update();
  }));
  container.querySelectorAll('[data-character]').forEach(button => button.addEventListener('click', () => {
    const result = toggleCharacter(selection, button.dataset.character);
    selection = result.selection;
    update(result.message);
  }));
  container.querySelector('.depart-button').addEventListener('click', () => {
    if (selection.characterIds.length !== selection.playerCount) {
      update(`还需选择 ${selection.playerCount - selection.characterIds.length} 位角色才能启程`);
      return;
    }
    saveSelection(selection);
    gameStore.newGame(selection);
    location.hash = '#/journey';
  });
  update();
}
