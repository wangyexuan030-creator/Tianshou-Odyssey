import { gameStore } from '../data/gameState.js';
import { active, cards } from '../data/cards.js';
import { getNodeFunction } from '../data/nodeFunctions.js';
import { cardTile, interfaceArt } from '../components/card-art.js';
import { label, pageShell, titledPanel, travelButton } from '../components/travel-ui.js';
import { mountReplaceHand } from './replace-hand.js';

function broadcastArt(box, className) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', box.join(' '));svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('aria-hidden', 'true');svg.classList.add(className);
  const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
  image.setAttribute('href', './assets/images/broadcast/sheet_broadcast_01.webp');image.setAttribute('width', '2');image.setAttribute('height', '2');
  svg.append(image);return svg;
}

export function mountBroadcast(container) {
  document.title = '村口大喇叭 · 天寿山行记';
  const shell = pageShell(container, '村口大喇叭', () => { location.hash = '#/map'; }, 'broadcast-stage');
  const replacementHost = document.createElement('div');replacementHost.className = 'broadcast-replacement';replacementHost.hidden = true;
  container.append(replacementHost);
  let cleanupReplacement = () => {};
  let selected = null, selectionKey = '', message = '', dismissed = false;
  function act(action) {
    message = '';
    try { action(); } catch (error) { message = error.message; }
    render();
  }
  function choose(value) { act(() => gameStore.chooseCardAction(value)); }
  function render() {
    cleanupReplacement();cleanupReplacement = () => {};replacementHost.hidden = true;
    shell.content.replaceChildren();shell.message.textContent = message;
    const state = gameStore.getState(), player = state && active(state), event = state?.pendingNodeEvent, choice = state?.choice;
    const valid = player && getNodeFunction(event?.nodeId)?.kind === 'loudspeaker' && event.playerId === player.id;
    const scene = document.createElement('section');scene.className = 'broadcast-scene';
    scene.append(broadcastArt([.06, .25, .88, .5], 'broadcast-scenery'), broadcastArt([1, 0, 1, 1], 'broadcast-post'), broadcastArt([0, 1, 1, 1], 'broadcast-villager'));
    scene.append(label('div', '最新消息！\n村里有新鲜事，\n旅途有新补给。\n听听播报再出发！', 'broadcast-speech'));
    const news = titledPanel('今日播报', 'broadcast-news');
    if (player) {
      const taken = state.players.filter(p => p.meals.includes('康陵村')).length;
      const reserved = state.players.filter(p => !p.meals.includes('康陵村') && p.buffs.reservation >= p.turn).length;
      const capacity = state.players.length > 2 ? 2 : 1;
      news.append(label('p', `【春饼席位】余 ${Math.max(0, capacity - taken - reserved)} 席，已预约 ${reserved} 席。`), label('p', '【出行补给】烟火卡可获得干粮、茶歇与摆渡券。'), label('p', '【山路提醒】山坡每格消耗 2 体力，留意行囊补给。'));
      const status = label('p', `体力 ${player.stats.stamina}/80　烟火分 ${player.stats.folk}`, 'broadcast-resource');shell.content.append(status);
    }
    const draw = titledPanel('抽取补给卡', 'broadcast-draw');
    if (!valid) {
      draw.append(label('p', '合法落在村口大喇叭节点时，可以抽取一张烟火卡。'), travelButton('返回地图', () => { location.hash = '#/map'; }));
    } else if (choice?.type === 'draw') {
      const key = `${event.id}:${choice.offered.join(',')}`;
      if (selectionKey !== key) { selectionKey = key; selected = null; }
      const row = document.createElement('div');row.className = 'broadcast-card-row';
      const confirm = travelButton('抽取一张手牌', () => { if (selected !== null) choose(String(selected)); }, true);
      confirm.disabled = selected === null;
      choice.offered.forEach((id, i) => {
        const tile = choice.reveal ? cardTile(id) : document.createElement('button');
        tile.type = 'button';
        if (!choice.reveal) { tile.className = 'broadcast-card-back';tile.append(interfaceArt('backY'));tile.setAttribute('aria-label', `第 ${i + 1} 张烟火卡`); }
        tile.classList.toggle('is-selected', selected === i);tile.setAttribute('aria-pressed', String(selected === i));
        tile.onclick = () => { selected = i; render(); };row.append(tile);
      });
      draw.append(row, confirm);
    } else if (choice?.type === 'receive') {
      const preview = cardTile(choice.id);preview.disabled = true;
      const box = document.createElement('div');box.className = 'broadcast-received';box.append(preview, label('p', cards[choice.id].description));draw.append(box);
      if (player.hand.length >= 5) {
        draw.append(travelButton('选择替换手牌', () => { dismissed = false; render(); }, true));
        if (!dismissed) {
          replacementHost.hidden = false;
          cleanupReplacement = mountReplaceHand(replacementHost, state, choose, () => { dismissed = true;render(); });
        }
      } else draw.append(travelButton('收入手牌', () => choose('keep'), true));
      draw.append(travelButton('放弃新卡', () => choose('discard')));
    } else if (choice) {
      draw.append(label('p', '请返回地图完成当前事件。'), travelButton('返回地图', () => { location.hash = '#/map'; }));
    } else if (event.drawn) {
      draw.append(label('p', '本次抽卡已处理，祝你游历顺利。'), travelButton('继续游历', () => act(() => { gameStore.resolveNodeEvent(event.id);location.hash = '#/map'; }), true));
    } else {
      const row = document.createElement('div');row.className = 'broadcast-card-row';
      const available = state.decks.Y.length + state.discards.Y.length;
      for (let i = 0; i < Math.min(3, available); i++) { const back = document.createElement('div');back.className = 'broadcast-card-back';back.append(interfaceArt('backY'));row.append(back); }
      draw.append(row, travelButton(available ? '开始抽取' : '查看牌堆', () => act(() => gameStore.drawAtNode(event.id)), true));
      if (!available) draw.append(label('p', '烟火牌堆已空，可继续本次游历。'));
      draw.append(travelButton('暂不抽卡', () => act(() => { gameStore.resolveNodeEvent(event.id);location.hash = '#/map'; })));
    }
    const possible = titledPanel('可能获得', 'broadcast-possible');
    const previews = document.createElement('div');previews.className = 'broadcast-possibilities';
    for (const id of ['Y01', 'Y02', 'Y03', 'Y04']) { const tile = cardTile(id, { compact: true });tile.onclick = () => { shell.message.textContent = `${cards[id].name} · ${cards[id].description}`; };previews.append(tile); }
    possible.append(previews, label('p', '烟火牌池示例，每次抽取一张，与风云卡共享五个手牌槽。'));
    shell.content.append(scene, news, draw, possible);
  }
  const unsubscribe = gameStore.subscribe(render);render();
  return () => { unsubscribe();cleanupReplacement();replacementHost.remove();shell.destroy(); };
}
