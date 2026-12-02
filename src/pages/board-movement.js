import {paintBoardStatus} from './board-status.js';
import { gameStore } from '../data/gameState.js';
import { boardNodes } from '../data/boardLayout.js';
import { nextTravelStep } from '../data/mainMovement.js';
import { getNodeFunction } from '../data/nodeFunctions.js';
import { mountNodeEventDialog } from './node-event-dialog.js';

export function mountBoardMovement(container){
  const maps=[...container.querySelectorAll('.board-map')];
  const nodes=new Map(boardNodes.map(n=>[n.id,n]));
  let stopped=false,running=false,animation=null;
  const paint=()=>{
    const state=gameStore.getState();if(!state)return;
    state.players.forEach((player,i)=>{
      const card=container.querySelectorAll('.board-player')[i];
      if(card){const active=player.id===state.currentPlayerId;card.classList.toggle('is-active-player',active);card.setAttribute('aria-current',active?'true':'false');card.dataset.turn=active?'当前行动':'等待行动';}
      const map=maps[i],node=nodes.get(player.position);if(!map||!node)return;
      const pawn=map.querySelector('.board-pawn');
      pawn.style.left=`${node.x}%`;pawn.style.top=`${node.y}%`;pawn.dataset.position=node.id;
      map.querySelectorAll('[data-location]').forEach(el=>{
        const n=nodes.get(el.dataset.location),current=n.id===node.id;
        el.classList.toggle('is-current',current);
        const file=current?'普通节点（当前落点）.webp':n.type==='shendao'?'ChatGPT 图像 2026年11月27日 23_20_31-3.webp':n.type==='village-feast'?'村宴节点.webp':'普通节点（未经过）.webp';
        el.querySelector(':scope > img').src=`./assets/images/maps/${file}`;
      });
      const label=getNodeFunction(node.id)?.name||node.name;
      const info=container.querySelectorAll('.board-player p')[i];if(info)info.textContent=`当前位置 · ${label}`;
      const caption=map.closest('.journey-view').querySelector('.view-caption span');if(caption)caption.textContent=label;
      const cells=container.querySelectorAll('.board-player')[i]?.querySelectorAll('dd');
      ['stamina','culture','folk'].forEach((key,j)=>{if(cells?.[j])cells[j].textContent=player.stats?.[key]??'—';});
    });
    paintBoardStatus(container,state);
  };
  const run=async()=>{
    if(running||stopped)return;
    const initial=gameStore.getState(),pending=initial?.pendingMove;
    if(initial.pendingFeast||initial.pendingRoute||initial.choice||initial.pendingNodeEvent||!pending||initial.diceRollHistory.find(r=>r.id===pending.rollId)?.status!=='moving')return;
    running=true;
    try{
      while(!stopped){
        const state=gameStore.getState(),move=state.pendingMove;
        if(state.pendingFeast||state.pendingRoute||state.choice||state.pendingNodeEvent||!move||move.rollId!==pending.rollId)break;
        const index=state.players.findIndex(p=>p.id===move.playerId),player=state.players[index];
        const step=nextTravelStep(player.position,state.diceRollHistory.find(r=>r.id===move.rollId)?.route),map=maps[index],pawn=map.querySelector('.board-pawn');
        pawn.classList.remove('is-shuttle-travel');
        const destination=map.querySelector(`[data-location="${step.node.id}"]`);destination.classList.add('is-next-step');
        animation=pawn.animate(step.points.map(p=>({left:`${p.x}%`,top:`${p.y}%`})),{duration:480,easing:'ease-in-out',fill:'forwards'});
        try{await animation.finished;}catch{break;}
        destination.classList.remove('is-next-step');
        if(stopped)break;
        // Commit only after arrival; reload resumes from the last completed step.
        const latest=gameStore.getState();
        if(latest.pendingMove?.rollId!==move.rollId||latest.players[index].position!==player.position)break;
        gameStore.reportMovementStep(move.rollId,step.node.id,{openNodeEvent:move.remainingSteps===1,visitVillage:true});
        animation.cancel();animation=null;
      }
    }finally{animation?.cancel();animation=null;running=false;if(!stopped)paint();}
  };
  const cleanupDialog=mountNodeEventDialog(container);
  const unsubscribe=gameStore.subscribe(()=>{paint();queueMicrotask(()=>{if(!stopped)void run();});});
  const start=()=>void run();
  container.addEventListener('movement-start',start);
  paint();void run();
  return ()=>{stopped=true;animation?.cancel();unsubscribe();cleanupDialog();container.removeEventListener('movement-start',start);};
}

