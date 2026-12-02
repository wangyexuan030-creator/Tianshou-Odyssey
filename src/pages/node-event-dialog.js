import {gameStore} from '../data/gameState.js';
import {nodeEvents} from '../data/nodeEvents.js';
import './node-event-dialog.css';
import {mountMapDialog} from './map-dialog.js';
import {fare} from '../data/cardPlay.js';
import {getNodeFunction} from '../data/nodeFunctions.js';
import {shuttleAssets as bus,shuttleDestinations} from '../data/shuttle.js';
import {sacredNodes} from '../data/sacredChallenges.js';
export function mountNodeEventDialog(container){
  const dialog=document.createElement('dialog');dialog.className='node-event-dialog';dialog.setAttribute('aria-labelledby','node-event-title');
  dialog.innerHTML='<h2 id="node-event-title"></h2><p class="node-event-content"></p><p class="node-event-effects"></p><p class="node-event-error" role="alert"></p><div><button data-event-complete>完成并继续</button><button data-event-skip>跳过</button></div>';
  const mapDialog=mountMapDialog(container,dialog);
  const artWindow=(src,box,w,h)=>`<svg viewBox="${box}" preserveAspectRatio="none" aria-hidden="true"><image href="${src}" width="${w}" height="${h}"/></svg>`;
  dialog.insertAdjacentHTML('beforeend',`<section class="shuttle-ui"><div class="shuttle-paper">${artWindow(bus.paper,'20 20 1410 1030',1448,1086)}</div><h3>${artWindow(bus.title,'0 90 2172 500',2172,724)}<span>摆渡车</span></h3><button class="shuttle-close" aria-label="关闭摆渡车">${artWindow(bus.close,'80 80 1090 1090',1254,1254)}<span>×</span></button><img class="shuttle-bus" src="${bus.bus}" alt="摆渡车"><p class="shuttle-speech">${artWindow(bus.speech,'0 130 2172 400',2172,724)}<span>请选择前往的陵寝，乘坐摆渡车快速抵达！</span></p><div class="shuttle-cards">${shuttleDestinations.map(d=>`<article><div class="shuttle-card-bg">${artWindow(bus.card,'10 0 1060 1400',1086,1448)}</div><h4>${d.name}</h4><div class="shuttle-tomb-art" role="img" aria-label="${d.name}">${artWindow(d.image,'0 120 1448 820',1448,1086)}</div><p>${d.description}</p><button data-travel="${d.id}">${artWindow(bus.button,'0 130 2172 420',2172,724)}<span>前往游玩</span></button></article>`).join('')}</div></section>`);
  const asset=(file,box,w,h)=>`<svg viewBox="${box}" preserveAspectRatio="none" aria-hidden="true"><image href="./assets/images/key point/${file}" width="${w}" height="${h}"/></svg>`;
  dialog.insertAdjacentHTML('afterbegin',`<section class="tomb-art">${asset('1.webp','25 25 1400 985',1448,1086)}</section><section class="tomb-heading">${asset('2.webp','0 140 2172 440',2172,724)}</section><button class="tomb-close" aria-label="暂不探索，关闭弹窗">${asset('3.webp','130 110 1000 1000',1254,1254)}</button><section class="tomb-arrival">你到达了 <span class="tomb-name">${asset('8.webp','65 190 1640 490',1774,887)}<b></b></span>！</section><section class="tomb-picture"></section>`);
  for(const [selector,file,box] of [['[data-event-complete]','9.webp','80 170 2020 400'],['[data-event-skip]','10.webp','90 185 2010 350']]){
    const button=dialog.querySelector(selector);button.innerHTML=asset(file,box,2172,724)+'<span></span>';
  }
  const art='./assets/images/maps/「慢行上坡」地图弹窗设计.webp';
  const crop=(cls,box)=>`<svg class="${cls}" viewBox="${box}" preserveAspectRatio="none" aria-hidden="true"><image href="${art}" width="1536" height="1024"/></svg>`;
  dialog.insertAdjacentHTML('afterbegin',`<section class="uphill-paper">${asset('1.webp','25 25 1400 985',1448,1086)}</section>`+crop('uphill-path','42 587 320 192')+'<img class="uphill-stamina" src="./assets/images/maps/ChatGPT 图像 2026年11月27日 15_10_40-7.webp" alt="">');
  const clearHighlight=()=>container.querySelectorAll('.is-uphill-landing').forEach(node=>node.classList.remove('is-uphill-landing'));
  const positionUphill=()=>{
    const state=gameStore.getState(),event=state?.pendingNodeEvent;
    if(!dialog.open||nodeEvents[event?.nodeId]?.variant!=='uphill')return;
    const index=state.players.findIndex(player=>player.id===event.playerId);
    const node=container.querySelectorAll('.board-map')[index]?.querySelector(`[data-location="${event.nodeId}"]`);
    if(!node)return;
    clearHighlight();node.classList.add('is-uphill-landing');
    const rect=node.getBoundingClientRect(),region=mapDialog.layer.getBoundingClientRect(),scale=region.width/mapDialog.layer.clientWidth,width=dialog.offsetWidth,height=dialog.offsetHeight;
    const center=(rect.left+rect.width/2-region.left)/scale;
    const left=Math.max(8,Math.min(mapDialog.layer.clientWidth-width-8,center-width/2));
    dialog.style.left=`${left}px`;
    dialog.style.top=`${Math.max(8,Math.min(mapDialog.layer.clientHeight-height-24,(rect.top-region.top)/scale-height-22))}px`;
    dialog.style.setProperty('--tail-x',`${Math.max(25,Math.min(width-25,center-left))}px`);
  };
  window.addEventListener('resize',positionUphill);
  const resizeObserver=new ResizeObserver(positionUphill);resizeObserver.observe(container);
  let activeId=null;
  const render=()=>{const state=gameStore.getState();const event=state?.pendingNodeEvent;
    if(state?.pendingFeast){dialog.close();clearHighlight();location.hash='#/feast';return;}
    if(event?.sacred){dialog.close();clearHighlight();location.hash='#/sacred';return;}
    if(event&&sacredNodes[event.nodeId]&&!state.choice){dialog.close();gameStore.resolveNodeEvent(event.id);return;}
    if(!event||state.pendingRoute||state.choice){activeId=null;dialog.close();clearHighlight();return;}const config=nodeEvents[event.nodeId];if(activeId!==event.id){activeId=event.id;dialog.querySelector('.node-event-error').textContent='';}
    // Unconfigured tombs have no popup yet; settle the landing so turns remain playable.
    const ordinary=config?.variant==='unconfigured-tomb';
    const kind=getNodeFunction(event.nodeId)?.kind;
    if(kind==='loudspeaker'&&!event.broadcastVisited){
      dialog.close();gameStore.visitBroadcast(event.id);location.hash='#/broadcast';return;
    }
    const drawSite=['mingEvent','loudspeaker'].includes(kind);
    const player=gameStore.getState().players.find(p=>p.id===event.playerId);
    const known=player.tombs.includes(event.nodeId);
    if(kind==='shuttle')dialog.querySelectorAll('[data-travel]').forEach(b=>b.querySelector('span').textContent='乘车 · '+fare(event.nodeId,b.dataset.travel)+' 体力');
    const uphill=config?.variant==='uphill',tomb=config?.variant==='tomb',shuttle=getNodeFunction(event.nodeId)?.kind==='shuttle';dialog.classList.toggle('is-uphill',uphill);dialog.classList.toggle('is-tomb',tomb);dialog.classList.toggle('is-shuttle',shuttle);mapDialog.layer.classList.toggle('is-bubble',uphill);
    if(!uphill){dialog.style.removeProperty('left');dialog.style.removeProperty('top');clearHighlight();}
    dialog.querySelector('[data-event-skip]').hidden=uphill;
    dialog.querySelector('[data-event-complete] span').textContent=tomb?(event.explorationStarted?'返回探索':'进入探索（消耗体力 −2）'):uphill?'继续前进':'完成并继续';
    dialog.querySelector('[data-event-skip] span').textContent=tomb?'暂不探索，继续前进':'跳过';
    dialog.querySelector('h2').textContent=tomb?'落格事件':config?.title||event.nodeId;
    dialog.querySelector('.tomb-name b').textContent=config?.title||event.nodeId;
    dialog.querySelector('.tomb-picture').innerHTML=config?.illustration?asset(...config.illustration):'';
    dialog.querySelector('.tomb-picture svg')?.setAttribute('preserveAspectRatio','xMidYMid meet');
    dialog.querySelector('.node-event-content').textContent=uphill?'山路费力，缓步前行。':config?.description||'此处的故事与玩法即将开启。';
    const labels={stamina:'体力',culture:'文脉分',folk:'烟火分'};
    dialog.querySelector('.node-event-effects').textContent=uphill?'体力 −2':Object.entries(config?.effects||{}).filter(([,v])=>v!==null).map(([k,v])=>`${labels[k]} ${v>=0?'+':''}${v}`).join('　');
    if(ordinary||tomb){
      if(ordinary)dialog.querySelector('.node-event-content').textContent=event.explorationStarted?(gameStore.getState().cardMessage||'印章已收录。'):'探索这座陵寝可收录印章并参加知识问答。';
      if(known&&!event.explorationStarted)dialog.querySelector('[data-event-complete] span').textContent='阅毕，继续前进';
      if(ordinary)dialog.querySelector('[data-event-complete] span').textContent=known?'返回棋盘':'探索（−2 体力，+5 文脉）';
    }
    if(drawSite){
      dialog.querySelector('.node-event-content').textContent=event.drawn?'本次抽卡已处理。':kind==='mingEvent'?'可抽一张风云卡。':'从最多三张烟火牌中选一张。';
      dialog.querySelector('[data-event-complete] span').textContent=event.drawn?'继续前进':'抽卡';
    }
    if(uphill)dialog.querySelector('.node-event-effects').textContent='本格体力变化 '+event.effects.stamina;
    mapDialog.show();
    if(uphill)positionUphill();
  };
  const resolve=choice=>{const event=gameStore.getState()?.pendingNodeEvent;if(!event)return;try{
    if(choice==='complete'){
      const kind=getNodeFunction(event.nodeId)?.kind;
      if(kind==='loudspeaker'&&!event.drawn){location.hash='#/broadcast';return;}
      if(['mingEvent','loudspeaker'].includes(kind)&&!event.drawn){gameStore.drawAtNode(event.id);return;}
      const variant=nodeEvents[event.nodeId]?.variant;
      if(variant==='unconfigured-tomb'){
        gameStore.startTombVisit(event.id);location.hash='#/tomb-visit';return;
      }
      if(['unconfigured-tomb','tomb'].includes(variant)){
        const p=gameStore.getState().players.find(p=>p.id===event.playerId);
        if(!p.tombs.includes(event.nodeId))gameStore.exploreNode(event.id);
        else if(!event.explorationStarted){gameStore.resolveNodeEvent(event.id);return;}
        if(variant==='tomb'){location.hash='#/minigame';return;}
        if(gameStore.getState().choice)return;
      }
    }gameStore.resolveNodeEvent(event.id,{choice,effects:nodeEvents[event.nodeId]?.effects||{}});}catch(e){dialog.querySelector('.node-event-error').textContent=e.message;}};
  dialog.querySelector('[data-event-complete]').onclick=()=>resolve('complete');dialog.querySelector('[data-event-skip]').onclick=()=>resolve('skip');
  dialog.querySelector('.tomb-close').onclick=()=>resolve('skip');
  dialog.querySelector('.shuttle-close').onclick=()=>resolve('skip');
  dialog.querySelectorAll('[data-travel]').forEach(button=>button.onclick=()=>{const e=gameStore.getState()?.pendingNodeEvent;if(!e)return;try{container.querySelectorAll('.board-pawn').forEach(p=>p.classList.add('is-shuttle-travel'));gameStore.travelByShuttle(e.id,button.dataset.travel);}catch(error){dialog.querySelector('.node-event-error').textContent=error.message;}});
  dialog.addEventListener('cancel',e=>{e.preventDefault();resolve('skip');});
  const unsubscribe=gameStore.subscribe(render);render();
  return ()=>{unsubscribe();resizeObserver.disconnect();window.removeEventListener('resize',positionUphill);clearHighlight();mapDialog.destroy();};
}

