import { cards } from '../data/cards.js';
import { cardTile } from '../components/card-art.js';
import { label, pageShell, travelButton } from '../components/travel-ui.js';

export function mountReplaceHand(container, state, choose, close) {
  const player = state.players.find(p => p.id === state.currentPlayerId);
  const incoming = state.choice.id;
  const shell = pageShell(container, '替换手牌', close, 'replacement-stage');
  shell.stage.querySelector('.cards-return button span').textContent = '稍后处理';
  const paper = document.createElement('section');paper.className = 'replacement-paper travel-paper';
  const top = document.createElement('div');top.className = 'replacement-incoming';
  const preview = cardTile(incoming);preview.disabled = true;
  const copy = document.createElement('div');copy.className = 'replacement-copy';
  copy.append(label('h2', `手牌已满（${player.hand.length}/5）`), label('p', '请选择一张手牌替换，或放弃新卡。'), label('h3', cards[incoming].name), label('p', cards[incoming].description));
  top.append(label('span', '新获得', 'replacement-ribbon'), preview, copy);
  const heading = label('h2', '选择一张手牌替换', 'replacement-heading');
  const row = document.createElement('div');row.className = 'replacement-row';
  const controls = [];
  let selected = null;
  const confirm = travelButton('确认替换', () => { if (selected) choose(selected); }, true);
  confirm.disabled = true;
  player.hand.forEach(id => {
    const option = document.createElement('div');option.className = 'replacement-option';
    const tile = cardTile(id);const mark = label('span', '○', 'replacement-mark');
    tile.onclick = () => {
      selected = id;
      for (const control of controls) {
        const checked = control.id === id;
        control.tile.classList.toggle('is-selected', checked);
        control.tile.setAttribute('aria-pressed', String(checked));
        control.mark.textContent = checked ? '✓' : '○';
        control.mark.classList.toggle('is-checked', checked);
      }
      confirm.disabled = false;
    };
    controls.push({ id, tile, mark });option.append(tile, mark);row.append(option);
  });
  const actions = document.createElement('nav');actions.className = 'replacement-actions';
  actions.append(travelButton('放弃新卡', () => choose('discard')), confirm);
  paper.append(top, heading, row, actions);shell.content.append(paper);
  return () => shell.destroy();
}
