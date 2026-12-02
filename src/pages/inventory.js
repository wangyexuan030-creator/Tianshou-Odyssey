import { gameStore } from '../data/gameState.js';
import { active } from '../data/cards.js';
import { tombs } from '../data/cardPlay.js';
import { cardTile } from '../components/card-art.js';
import { pageShell, label, travelButton, titledPanel } from '../components/travel-ui.js';
import { mountCardPanel } from './card-panel.js';

function effects(player) {
  const b = player.buffs;
  const entries = [];
  if (b.stepPlus) entries.push(['Y03', '下次移动步数 +1', '剩余 1 次']);
  if (b.shortStep) entries.push(['F18', '下次移动步数 −1', '剩余 1 次']);
  if (b.discount) entries.push(['Y03', `下次移动总消耗 −${b.discount}`, '剩余 1 次']);
  if (b.guide) entries.push(['Y07', '下次移动山坡按普通地形计费', '剩余 1 次移动']);
  if (b.mealSteps) entries.push(['Y02', '移动总消耗 −2', `剩余 ${b.mealSteps} 次移动`]);
  if (b.mealCost) entries.push(['Y02', `下次移动总消耗 ${b.mealCost > 0 ? '+' : '−'}${Math.abs(b.mealCost)}`, '剩余 1 次']);
  if (b.recovery) entries.push(['Y05', `下一张恢复卡额外恢复 ${b.recovery}`, '剩余 1 次']);
  if (b.sacredHint) entries.push(['Y11', '神道知识提示', '剩余 1 次']);
  if (b.doubleDraw) entries.push(['F20', '下次抽卡翻两张选一张', '剩余 1 次']);
  if (b.reservation) entries.push(['Y01', '春饼宴席位已预约', `剩余 ${Math.max(0, b.reservation - player.turn + 1)} 个本人回合`]);
  return entries;
}

export function mountInventory(container) {
  document.title = '行囊 · 天寿山行记';
  const shell = pageShell(container, '行囊', () => { location.hash = '#/map'; }, 'inventory-stage');
  let tab = '行囊';
  function render() {
    shell.content.replaceChildren();
    const state = gameStore.getState();
    const player = state && active(state);
    const navigation = document.createElement('nav');
    navigation.className = 'inventory-navigation';
    for (const name of ['行囊', '图鉴', '探索记录']) {
      const button = travelButton(name, () => {
        if (name === '图鉴') location.hash = '#/cards-catalog';
        else { tab = name; render(); }
      }, tab === name);
      navigation.append(button);
    }
    const paper = document.createElement('div');
    paper.className = 'inventory-main travel-paper';
    shell.content.append(navigation, paper);
    if (!player) {
      paper.append(label('p', '开始游历后，可在这里查看旅途状态与本局手牌。'), travelButton('开始游历', () => { location.hash = '#/character-select'; }));
      return;
    }
    if (tab === '探索记录') {
      const record = titledPanel('探索记录', 'inventory-records');
      record.append(label('h3', `陵寝印章 ${player.tombs.length}/13`), label('p', player.tombs.map(id => tombs.find(t => t.id === id)?.name).join('、') || '尚未收录陵寝'));
      record.append(label('h3', '村宴足迹'), label('p', player.meals.join('、') || '尚未完成村宴'));
      record.append(travelButton('查看村宴账单',()=>{location.hash='#/feast';}));
      if(state.journeyHistory?.length)record.append(travelButton('查看上局成绩',()=>{location.hash='#/settlement';}));
      const list = document.createElement('ol');
      for (const event of state.nodeEventHistory.filter(e => e.playerId === player.id).slice(-16).reverse()) {
        const name = tombs.find(t => t.id === event.nodeId)?.name || event.nodeId;
        list.append(label('li', `${name} · ${event.choice === 'travel' ? '乘坐摆渡' : event.explorationStarted ? '完成探索' : event.choice === 'skip' ? '继续赶路' : '完成事件'}`));
      }
      record.append(list); paper.append(record); return;
    }
    const status = titledPanel('旅途状态', 'inventory-status');
    for (const [name, value, image] of [
      ['体力', `${player.stats.stamina} / 80`, '15_10_40-7'],
      ['文脉分', player.stats.culture, '15_11_35'],
      ['烟火分', player.stats.folk, '15_11_49'],
    ]) {
      const cell = document.createElement('div');cell.className = 'inventory-stat';
      const icon = document.createElement('img');icon.src = `./assets/images/maps/ChatGPT 图像 2026年11月27日 ${image}.webp`;icon.alt = '';
      const heading = label('h3', name);heading.prepend(icon);
      cell.append(heading, label('strong', value));
      if (name === '体力') {
        const bar = document.createElement('meter');bar.min = 0;bar.max = 80;bar.value = player.stats.stamina;bar.setAttribute('aria-label', '当前体力');cell.append(bar);
      }
      status.append(cell);
    }
    const hand = titledPanel(`本局手牌（${player.hand.length}/5）`, 'inventory-hand');
    const fan = document.createElement('div');fan.className = 'inventory-card-fan';
    player.hand.forEach((id, i) => {
      const tile = cardTile(id);tile.style.setProperty('--fan-angle', `${(i - (player.hand.length - 1) / 2) * 9}deg`);
      tile.style.setProperty('--fan-offset', `${Math.abs(i - (player.hand.length - 1) / 2) * 9}px`);
      tile.onclick = () => { location.hash = '#/hand'; };fan.append(tile);
    });
    if (!player.hand.length) fan.append(label('p', '当前没有手牌'));
    hand.append(fan, label('p', '点击卡牌查看详情或使用', 'inventory-hand-note'));
    const current = titledPanel('当前效果', 'inventory-effects');
    const entries = effects(player);
    if (!entries.length) current.append(label('p', '当前没有持续效果', 'inventory-empty'));
    for (const [id, description, remaining] of entries) {
      const row = document.createElement('div');row.className = 'inventory-effect';
      const tile = cardTile(id, { compact: true });tile.disabled = true;
      row.append(tile, label('p', description), label('small', remaining));current.append(row);
    }
    if (player.success) current.append(travelButton('结束并结算', () => {
      try { gameStore.finishJourney(); } catch (error) { shell.message.textContent = error.message; }
    }));
    paper.append(status, hand, current);
  }
  const unsubscribe = gameStore.subscribe(render);
  render();
  const cleanupEvents = mountCardPanel(container);
  return () => { unsubscribe(); cleanupEvents(); shell.destroy(); };
}
