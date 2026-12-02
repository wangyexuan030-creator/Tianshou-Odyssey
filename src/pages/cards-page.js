import { cards, active } from '../data/cards.js';
import { cardReason, playOptions } from '../data/cardPlay.js';
import { gameStore } from '../data/gameState.js';
import { cardTile, illustration, interfaceArt } from '../components/card-art.js';
import { mountCardPanel } from './card-panel.js';
import './cards-page.css';

export function rememberCardReturn() {
  try { sessionStorage.setItem('tianshou-card-return', location.hash === '#/minigame' ? '#/minigame' : '#/map'); }
  catch { /* The map remains available when storage is disabled. */ }
}

function returnRoute() {
  try {
    if (sessionStorage.getItem('tianshou-card-return') === '#/minigame' && gameStore.getState()?.pendingNodeEvent?.explorationStarted) return '#/minigame';
  } catch { /* Fall back to the main map. */ }
  return gameStore.getState() ? '#/map' : '#/';
}

function text(tag, value, className = '') {
  const element = document.createElement(tag);
  element.textContent = value;
  element.className = className;
  return element;
}

function artButton(label, action, primary = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cards-art-button';
  button.append(interfaceArt(primary ? 'buttonRed' : 'buttonGold'), text('span', label));
  if (label === '返回地图') {
    const icon = document.createElement('span');
    icon.className = 'cards-back-icon';
    icon.append(interfaceArt('back'));
    button.prepend(icon);
  }
  if (primary) button.classList.add('is-primary');
  button.onclick = action;
  return button;
}

export function mountCardsPage(container, { catalog = false } = {}) {
  document.title = `${catalog ? '卡牌图鉴' : '本局手牌'} · 天寿山行记`;
  container.innerHTML = `<main class="cards-screen"><section class="cards-stage ${catalog ? 'is-catalog' : 'is-hand'}">
    <div class="cards-landscape"></div>
    <header class="cards-page-header">
      <a class="cards-brand" href="#/" aria-label="天寿山行记首页"><svg viewBox="30 280 1400 500" aria-hidden="true"><image href="./assets/images/maps/ChatGPT 图像 2026年11月27日 15_08_33-1.webp" width="1448" height="1086"/></svg></a>
      <div class="cards-page-title"><h1></h1></div><div class="cards-return"></div>
    </header>
    <div class="cards-content"></div><p class="cards-feedback" role="status" aria-live="polite"></p>
  </section></main>`;
  const stage = container.querySelector('.cards-stage');
  const content = container.querySelector('.cards-content');
  const feedback = container.querySelector('.cards-feedback');
  stage.querySelector('.cards-landscape').append(interfaceArt(catalog ? 'backgroundCatalog' : 'backgroundHand'));
  stage.querySelector('.cards-page-title').prepend(interfaceArt('title'));
  stage.querySelector('h1').textContent = catalog ? '卡牌图鉴' : '本局手牌';
  stage.querySelector('.cards-return').append(artButton('返回地图', () => { location.hash = returnRoute(); }));
  const modal = document.createElement('dialog');
  modal.className = 'cards-detail-dialog';
  modal.setAttribute('aria-label', '卡牌详情');
  container.append(modal);
  let deck = 'F';
  let selected = null;
  let organizing = false;
  let message = '';

  function perform(action) {
    message = '';
    try { action(); }
    catch (error) { message = error.message; }
    render();
  }

  function detail(id, locked = false) {
    modal.replaceChildren();
    const preview = cardTile(id, { locked });
    preview.disabled = true;
    modal.append(preview, text('h2', cards[id].name), text('p', cards[id].deck === 'F' ? '大明风云卡' : '昌平烟火卡', 'cards-detail-kind'), text('p', cards[id].description));
    if (catalog) modal.append(text('p', locked ? '本局尚未收集' : '本局已获得', 'cards-detail-status'));
    modal.append(artButton('关闭', () => modal.close()));
    modal.showModal();
  }

  function useSelected() {
    const state = gameStore.getState();
    if (!selected || !state) return;
    const reason = state.pendingRoute ? '请先完成路线选择' : cardReason(state, selected);
    if (reason) { message = reason; render(); return; }
    const options = playOptions(state, selected);
    if (!options.length) { message = '当前没有可用目标'; render(); return; }
    const id = selected;
    function apply(argument) {
      modal.close();
      perform(() => {
        const previousPosition = active(gameStore.getState()).position;
        gameStore.useCard(id, argument);
        const updated = gameStore.getState();
        message = updated.cardMessage || `${cards[id].name}已使用`;
        if (active(updated).position !== previousPosition) location.hash = returnRoute();
      });
    }
    if (options.length === 1 && options[0][0] === 'use') { apply('use'); return; }
    modal.replaceChildren(text('h2', cards[id].name), text('p', cards[id].description));
    const choices = document.createElement('div');
    choices.className = 'cards-target-options';
    for (const [argument, label] of options) choices.append(artButton(label, () => apply(argument)));
    modal.append(choices, artButton('取消', () => modal.close()));
    modal.showModal();
  }

  function discardSelected() {
    if (!selected) return;
    const id = selected;
    modal.replaceChildren(text('h2', `丢弃${cards[id].name}？`), text('p', '该卡将进入所属弃牌堆，本局收集记录保留。'));
    modal.append(artButton('确认丢弃', () => {
      modal.close();
      perform(() => { gameStore.discardCard(id); message = `已丢弃${cards[id].name}`; });
    }, true), artButton('取消', () => modal.close()));
    modal.showModal();
  }

  function renderCatalog(player) {
    const sidebar = document.createElement('aside');
    sidebar.className = 'catalog-sidebar';
    for (const [id, label] of [['F', '大明风云卡'], ['Y', '昌平烟火卡']]) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = `catalog-tab ${deck === id ? 'is-current' : ''}`;
      tab.setAttribute('aria-pressed', String(deck === id));
      tab.append(interfaceArt(deck === id ? 'tabSelected' : 'tabDefault'), interfaceArt(id === 'F' ? 'iconF' : 'iconY'), text('span', label));
      tab.onclick = () => { deck = id; render(); };
      sidebar.append(tab);
    }
    sidebar.append(artButton('我的手牌', () => { location.hash = '#/hand'; }));
    const entries = Object.values(cards).filter(card => card.deck === deck);
    const count = entries.filter(card => player?.collection.includes(card.id)).length;
    const progress = document.createElement('section');
    progress.className = 'catalog-progress';
    progress.append(text('h2', '收集进度'), text('p', `${count} / ${entries.length}`));
    const track = document.createElement('div');
    track.className = 'catalog-progress-track';
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', '卡牌收集进度');
    track.setAttribute('aria-valuenow', String(count));
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', String(entries.length));
    const fill = document.createElement('span');
    fill.style.width = `${count / entries.length * 100}%`;
    track.append(fill, interfaceArt('progress'));
    progress.append(track);
    sidebar.append(progress);
    if (!player) sidebar.append(text('p', '开始游历后，获得的卡牌会在这里点亮。', 'catalog-hint'));
    const grid = document.createElement('div');
    grid.className = 'catalog-grid';
    grid.setAttribute('aria-label', deck === 'F' ? '风云卡图鉴' : '烟火卡图鉴');
    for (const card of entries) {
      const locked = !player?.collection.includes(card.id);
      const tile = cardTile(card.id, { locked, compact: true });
      tile.onclick = () => detail(card.id, locked);
      grid.append(tile);
    }
    content.append(sidebar, grid);
  }

  function renderHand(state, player) {
    const hand = player?.hand || [];
    if (!hand.includes(selected)) selected = hand[0] || null;
    const summary = document.createElement('div');
    summary.className = 'hand-summary';
    summary.append(text('p', `当前手牌 ${hand.length} / 5`), text('p', player ? `${player.id} · ${player.usedCard ? '本回合主动卡已使用' : '本回合可使用一张主动卡'}` : '开始游历后获得初始手牌'));
    const rack = document.createElement('div');
    rack.className = 'hand-rack';
    rack.setAttribute('aria-label', '本局五个手牌槽');
    for (let i = 0; i < Math.max(5, hand.length); i++) {
      const id = hand[i];
      if (id) {
        const tile = cardTile(id, { selected: selected === id });
        tile.onclick = () => { selected = id; message = ''; render(); };
        rack.append(tile);
      } else {
        const empty = document.createElement('div');
        empty.className = 'hand-empty-slot';
        empty.append(interfaceArt('empty'), text('span', '空卡槽'));
        rack.append(empty);
      }
    }
    const panel = document.createElement('section');
    panel.className = 'hand-detail';
    panel.append(interfaceArt('detail'));
    let reason = '';
    if (selected) {
      const thumbnail = document.createElement('div');
      thumbnail.className = 'hand-detail-picture';
      thumbnail.append(illustration(selected));
      const description = document.createElement('div');
      description.className = 'hand-detail-copy';
      description.append(text('h2', cards[selected].name), text('p', cards[selected].deck === 'F' ? '大明风云卡' : '昌平烟火卡', 'hand-kind'), text('p', cards[selected].description));
      reason = state.pendingRoute ? '请先完成路线选择' : cardReason(state, selected);
      if (!reason && !playOptions(state, selected).length) reason = '当前没有可用目标';
      const status = text('p', reason || '可使用', `hand-card-status ${reason ? 'is-unavailable' : ''}`);
      panel.append(thumbnail, description, status);
    } else panel.append(text('p', '暂无手牌，可在大明风云格与村口大喇叭获取卡牌。', 'hand-no-cards'));
    const actions = document.createElement('nav');
    actions.className = 'hand-actions';
    const use = artButton('使用卡牌', useSelected, true);
    use.disabled = !selected || !!reason;
    use.title = reason;
    const organize = artButton(organizing ? '完成整理' : '整理手牌', () => { organizing = !organizing; render(); });
    organize.disabled = !hand.length || !!state?.pendingRoute || !!state?.choice || !!state?.ended;
    actions.append(use, organize);
    if (organizing) {
      const discard = artButton('丢弃所选卡', discardSelected);
      discard.disabled = !selected;
      actions.append(discard);
    }
    actions.append(artButton('查看图鉴', () => { location.hash = '#/cards-catalog'; }), artButton(player ? '返回地图' : '开始游历', () => { location.hash = player ? returnRoute() : '#/character-select'; }));
    content.append(summary, rack, panel, actions);
  }

  function render() {
    const state = gameStore.getState();
    const player = state ? active(state) : null;
    content.replaceChildren();
    if (catalog) renderCatalog(player);
    else renderHand(state, player);
    feedback.textContent = message;
  }
  const resize = () => stage.style.setProperty('--cards-scale', String(Math.min(container.clientWidth / 1280, window.innerHeight / 720)));
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  window.addEventListener('resize', resize);
  const unsubscribe = gameStore.subscribe(render);
  render(); resize();
  const cleanupEvents = mountCardPanel(container);
  return () => { unsubscribe(); observer.disconnect(); window.removeEventListener('resize', resize); cleanupEvents(); modal.close(); modal.remove(); };
}
