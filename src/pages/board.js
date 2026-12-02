import { boardCanvas, boardNodes, boardEdges, boardPawns, pawnCrops } from '../data/boardLayout.js';
import { readSelection } from '../data/party.js';
import { characters } from './character-select.js';
import './board.css';
import {boardStatusMarkup,paintBoardStatus} from './board-status.js';
import { mountDiceDialog } from './dice-dialog.js';
import { getNodeFunction } from '../data/nodeFunctions.js';
import { gameStore } from '../data/gameState.js';
import {mountCardPanel} from './card-panel.js';
import {mountRouteDialog} from './route-dialog.js';
import {rememberCardReturn} from './cards-page.js';
import { mountBoardMovement } from './board-movement.js';

const asset = name => `./assets/images/maps/${name}`;
const uiIcon = name => `<img class="board-ui-icon" src="${asset(name)}" alt="">`;
const pawn = (id,cls='') => `<svg class="${cls}" viewBox="${(cls==='player-portrait'?[pawnCrops[id][0],0,pawnCrops[id][2],450]:pawnCrops[id]).join(' ')}" aria-label="${characters.find(c=>c.id===id).name}"><image href="${asset('四个人物棋子.webp')}" width="1942" height="809"/></svg>`;
const lookup = new Map(boardNodes.map(n=>[n.id,n]));
const xy = n => [n.x*14.48,n.y*10.86];

function mapMarkup(id,index) {
  const position=boardPawns.find(p=>p.player===index)||lookup.get('M01');
  const lines = boardEdges.map(e=>{const points=[lookup.get(e.from),...(e.waypoints||[]),lookup.get(e.to)].map(xy);return `<path d="${points.map((p,i)=>`${i?'L':'M'}${p.join(' ')}`).join(' ')}" style="stroke-width:${e.width||5}" class="${e.from.startsWith('S')||e.to.startsWith('S')?'sacred-line':''}"/>`;}).join('');
  return `<section class="journey-view" aria-label="玩家${index+1}地图"><div class="view-caption">P${index+1} · ${characters.find(c=>c.id===id).name}<span>大红门 · 启程</span></div><div class="board-map"><img class="board-landscape" src="${boardCanvas.background}" alt="水墨云中的中式神道园林"><svg class="board-connections" viewBox="0 0 1448 1086" aria-hidden="true"><g>${lines}</g></svg>${boardNodes.map(n=>{
    const file = n.type==='shendao'?'ChatGPT 图像 2026年11月27日 23_20_31-3.webp':n.type==='village-feast'?'村宴节点.webp':n.type==='start'?'普通节点（当前落点）.webp':'普通节点（未经过）.webp';
    const feature=getNodeFunction(n.id);
    const art=feature?`<svg class="node-function-art" viewBox="240 250 780 720" preserveAspectRatio="none" aria-hidden="true"><image href="${asset(feature.image)}" width="1254" height="1254"/></svg>`:'';
    return `<button class="board-node type-${n.type}" style="left:${n.x}%;top:${n.y}%;transform:translate(-50%,-50%) scale(${n.scale||1})" data-location="${n.id}" data-function="${feature?.kind||''}" aria-label="${feature?.name||n.name}" title="${feature?.name||n.name}"><img src="${asset(file)}" alt="">${art}<span>${feature||n.type==='main'?'':n.type==='shendao'?n.id:n.name}</span></button>`;
  }).join('')}<div class="board-pawn" style="left:${position.x}%;top:${position.y}%">${pawn(id)}</div></div></section>`;
}

export function mountBoard(container,{minigame=null}={}) {
  document.title='山水棋盘 · 天寿山行记';
  const savedGame=gameStore.getState();
  const selection=savedGame?{playerCount:savedGame.players.length,characterIds:savedGame.players.map(p=>p.characterId)}:readSelection();
  const ids=selection.characterIds.slice(0,selection.playerCount);
  for(const c of characters) { if(ids.length>=selection.playerCount) break; if(!ids.includes(c.id)) ids.push(c.id); }
  container.innerHTML=`<main class="game-board ${ids.length===2?'is-duo':''}">
    <header class="board-header"><a class="board-brand" href="#/journey"><svg viewBox="30 280 1400 500" role="img" aria-label="天寿山行记，十三陵寻踪"><image href="${asset('ChatGPT 图像 2026年11月27日 15_08_33-1.webp')}" width="1448" height="1086"/></svg></a><span class="board-mode">${ids.length===2?'双人成行':'独行山水'}</span>${boardStatusMarkup(ids.length)}<button data-panel="设置">⚙ 设置</button></header>
    <div class="board-body"><aside class="board-players"><h2>玩家信息</h2>${ids.map((id,i)=>`<article class="board-player"><h3><b>P${i+1}</b> ${characters.find(c=>c.id===id).name}</h3>${pawn(id,'player-portrait')}<dl><div><dt>${uiIcon('ChatGPT 图像 2026年11月27日 15_10_40-7.webp')} 体力</dt><dd>—</dd></div><div><dt>${uiIcon('ChatGPT 图像 2026年11月27日 15_11_35.webp')} 文脉分</dt><dd>—</dd></div><div><dt>${uiIcon('ChatGPT 图像 2026年11月27日 15_11_49.webp')} 烟火分</dt><dd>—</dd></div></dl><p>当前位置 · 大红门</p></article>`).join('')}<a href="#/character-select">更换角色 / 人数</a></aside>
    <div class="board-worlds">${minigame?'':ids.map(mapMarkup).join('')}</div></div>
    <footer class="board-footer"><nav>${['行囊','卡牌','图鉴','任务'].map(t=>`<button data-panel="${t}">${t}</button>`).join('')}</nav><button class="board-roll" aria-haspopup="dialog" title="打开骰子弹窗">${uiIcon('骰子.webp')}<span>掷骰前进</span></button></footer>
    <dialog class="board-dialog"><button class="dialog-close" aria-label="关闭">×</button><h2></h2><div class="dialog-content"></div></dialog></main>`;
  const stage=container.querySelector('.game-board');
  const screen=document.createElement('section');
  screen.className='board-screen';
  stage.before(screen);
  screen.append(stage);
  const fitStage=()=>stage.style.setProperty('--board-scale',String(Math.min(screen.clientWidth/1280,screen.clientHeight/720)));
  fitStage();
  const stageObserver=new ResizeObserver(fitStage);
  stageObserver.observe(screen);
  container.querySelectorAll('.board-connections').forEach(svg=>svg.setAttribute('preserveAspectRatio','none'));
  const dialog=container.querySelector('dialog');
  const open=(title,content)=>{dialog.querySelector('h2').textContent=title;dialog.querySelector('.dialog-content').innerHTML=content;dialog.showModal();};
  container.querySelectorAll('[data-location]').forEach(b=>b.addEventListener('click',()=>{
    const n=lookup.get(b.dataset.location);
    container.querySelectorAll('[data-location]').forEach(el=>el.classList.toggle('is-inspected',el.dataset.location===n.id));
  }));
  container.querySelectorAll('[data-panel]:not([data-panel="卡牌"]):not([data-panel="行囊"]):not([data-panel="图鉴"]):not([data-panel="任务"])').forEach(b=>b.addEventListener('click',()=>open(b.dataset.panel,b.dataset.panel==='设置'?'<p>地图按照角色选择自动切换单人或双人分屏。</p><p><a href="#/character-select">返回角色选择</a>　<a href="#/journey">返回启程</a></p><p><a href="#/map">查看正式地图</a></p>':`<p>${b.dataset.panel}内容尚待添加。</p>`)));
  for(const name of ['卡牌','图鉴','行囊','任务']){
    container.querySelector(`[data-panel="${name}"]`).onclick=()=>{
      rememberCardReturn();
      location.hash=name==='任务'?'#/tasks':name==='行囊'?'#/inventory':name==='卡牌'?'#/hand':'#/cards-catalog';
    };
  }
  dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog) dialog.close();});
  const resize = new ResizeObserver(entries=>entries.forEach(({target,contentRect})=>{
    const map=target.querySelector('.board-map');
    map.style.width=`${contentRect.width}px`;
    map.style.height=`${contentRect.height}px`;
  }));
  container.querySelectorAll('.journey-view').forEach(view=>resize.observe(view));
  const cleanupDice=minigame?()=>{}:mountDiceDialog(container);
  const cleanupMovement=minigame?()=>{}:mountBoardMovement(container);
  const cleanupCards=mountCardPanel(container);
  const cleanupRoutes=minigame?()=>{}:mountRouteDialog(container);
  let cleanupGame=()=>{},unsubscribe=()=>{};
  if(minigame){
    stage.classList.add('has-minigame');
    const trigger=container.querySelector('.board-roll');trigger.disabled=true;trigger.title='请先结束小游戏';
    const paint=()=>{
      const s=gameStore.getState(),current=s.players.find(p=>p.id===s.currentPlayerId);
      paintBoardStatus(container,s);
      s.players.forEach((p,i)=>{const card=container.querySelectorAll('.board-player')[i];card.classList.toggle('is-active-player',p.id===s.currentPlayerId);const cells=card.querySelectorAll('dd');['stamina','culture','folk'].forEach((key,j)=>cells[j].textContent=p.stats[key]??'—');card.querySelector('p').textContent=`当前位置 · ${lookup.get(p.position)?.name||p.position}`;});
    };
    unsubscribe=gameStore.subscribe(paint);paint();
    cleanupGame=minigame(container.querySelector('.board-worlds'))||(()=>{});
  }
  return ()=>{cleanupRoutes();cleanupCards();cleanupGame();unsubscribe();cleanupMovement();cleanupDice();resize.disconnect();stageObserver.disconnect();dialog.close();};
}







