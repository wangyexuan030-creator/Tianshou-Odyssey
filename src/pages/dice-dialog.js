import { gameStore, startMovement } from '../data/gameState.js';
import { readSelection } from '../data/party.js';
import { mountDice3d } from '../components/dice3d.js';
import './dice-dialog.css';
import {mountMapDialog} from './map-dialog.js';

export function mountDiceDialog(container) {
  if(!gameStore.getState())gameStore.newGame(readSelection());
  const dialog=document.createElement('dialog');
  dialog.className='dice-dialog dice-dialog-compact';
  dialog.setAttribute('aria-labelledby','dice-dialog-title');
  dialog.innerHTML=`<button class="dice-dialog-close" aria-label="关闭骰子弹窗">×</button>
    <h2 id="dice-dialog-title">掷骰前进</h2>
    <div class="dice-dialog-stage" data-dice-stage></div>
    <p class="dice-result" aria-live="polite">本次点数：<strong data-dice-result>—</strong></p>
    <button class="dice-again">掷骰</button>`;
  const mapDialog=mountMapDialog(container,dialog);
  const visual=mountDice3d(dialog.querySelector('[data-dice-stage]'));
  const button=dialog.querySelector('.dice-again');
  let disposed=false,activeRoll=null;
  const render=()=>{
    const state=gameStore.getState();
    const record=state.pendingMove&&state.diceRollHistory.find(r=>r.id===state.pendingMove.rollId);
    const status=record?.status||'idle';
    dialog.dataset.state=status;
    dialog.querySelector('[data-dice-result]').textContent=record&&status!=='rolling'?(record.finalSteps!==record.value&&record.finalSteps?record.value+'（移动 '+record.finalSteps+' 步）':record.value):'—';
    if(record&&status!=='rolling')visual.show(record.value);
    if(!record)visual.show(1);
    button.textContent=status==='rolling'?'掷骰中…':status==='waiting_move'?'继续前进':status==='moving'?'前进中…':'掷骰';
    button.disabled=!!state.choice||!!state.ended||status==='rolling'||status==='moving'||(!record&&!gameStore.canRoll());
    button.title=gameStore.getPersistenceError();
    const round=container.querySelector('.board-status b');if(round)round.textContent=state.round;
    const trigger=container.querySelector('.board-roll');
    if(state.pendingRoute){
      trigger.disabled=!!state.choice||!state.pendingRoute.dismissed;
      trigger.title='继续选择路线';
      trigger.querySelector('span').textContent='继续前进';
    }else{
      trigger.disabled=!!state.choice||!!state.ended||!!state.pendingNodeEvent||status==='rolling'||status==='moving';
      trigger.title=state.pendingNodeEvent?'请先处理落点事件':'打开骰子弹窗';
      trigger.querySelector('span').textContent='掷骰前进';
    }
    if(state.pendingRoute)dialog.close();
  };
  const unsubscribe=gameStore.subscribe(render);
  const roll=async()=>{
    if(!gameStore.canRoll())return;
    const record=gameStore.roll();activeRoll=record.id;
    await visual.roll(record.value);
    if(!disposed&&gameStore.getState().pendingMove?.rollId===record.id)gameStore.finishAnimation(record.id);
    activeRoll=null;
  };
  const trigger=container.querySelector('.board-roll');
  const fit=()=>dialog.style.setProperty('--dice-scale',String(dialog.clientWidth/720));
  const observer=new ResizeObserver(fit);observer.observe(dialog);
  const open=()=>{
    render();if(trigger.disabled)return;
    if(gameStore.getState().pendingRoute){gameStore.reopenRoute();return;}
    if(gameStore.requestGateRoute())return;
    mapDialog.show();fit();
  };
  trigger.addEventListener('click',open);
  button.onclick=()=>{
    const state=gameStore.getState();
    const record=state.pendingMove&&state.diceRollHistory.find(r=>r.id===state.pendingMove.rollId);
    if(record?.status==='waiting_move'){
      const movement=startMovement(record.id);
      dialog.close();
      container.dispatchEvent(new CustomEvent('movement-start',{detail:movement,bubbles:true}));
    }else if(!record)void roll();
  };
  dialog.querySelector('.dice-dialog-close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  render();
  return ()=>{disposed=true;unsubscribe();observer.disconnect();if(activeRoll&&gameStore.getState().pendingMove?.rollId===activeRoll)gameStore.finishAnimation(activeRoll);visual.destroy();trigger.removeEventListener('click',open);mapDialog.destroy();};
}
