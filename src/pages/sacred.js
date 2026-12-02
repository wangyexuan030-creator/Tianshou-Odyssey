import {gameStore} from '../data/gameState.js';
import {active,cards} from '../data/cards.js';
import {cardReason,playOptions} from '../data/cardPlay.js';
import {sacredNodes,sacredAnswer} from '../data/sacredChallenges.js';
import {sacredArt,sacredMark} from '../components/sacred-art.js';
import {label,pageShell,travelButton} from '../components/travel-ui.js';
import {mountCardPanel} from './card-panel.js';
import './sacred.css';

export function mountSacred(container){
  const initial=gameStore.getState(),event=initial?.pendingNodeEvent?.sacred?initial.pendingNodeEvent:null;
  let catalog=!event,browsing=event?.nodeId||'S01',message='',lastRenderKey='';
  const shell=pageShell(container,'神道五印',()=>back(),'sacred-stage');
  function act(fn){message='';try{fn();}catch(error){message=error.message;}render();}
  function back(){
    const current=gameStore.getState()?.pendingNodeEvent;
    if(catalog&&event){catalog=false;browsing=event.nodeId;render();return;}
    if(event&&current?.id===event.id){
      if(current.sacred.stage==='question'){act(()=>gameStore.submitSacred(event.id,{skip:true}));return;}
      act(()=>{gameStore.resolveNodeEvent(event.id,{choice:'complete'});location.hash='#/map';});
    }else location.hash='#/map';
  }
  function heading(parent,text){parent.append(label('h2',text,'sacred-section-heading'));}
  function record(parent,player){
    const section=document.createElement('section');section.className='sacred-record';
    const count=Object.keys(sacredNodes).filter(id=>player?.sacredIds.includes(id)).length;
    heading(section,`神道探索记录　${count} / 5`);
    const row=document.createElement('div');row.className='sacred-record-row';
    Object.values(sacredNodes).forEach((node,i)=>{
      const acquired=!!player?.sacredIds.includes(node.id),button=document.createElement('button');
      button.type='button';button.className='sacred-record-item';
      button.append(sacredMark(i,node.mark,acquired),label('span',node.name),label('small',acquired?'已收录':'未收录'));
      button.onclick=()=>{catalog=true;browsing=node.id;render();};row.append(button);
    });
    section.append(row);
    if(count===5){const complete=document.createElement('div');complete.className='sacred-complete';complete.append(sacredArt(22),label('p','五印已集齐 · 神道通览\n完整印记与摆渡券仅发放一次'));section.append(complete);}
    parent.append(section);
  }
  function options(parent,node,visit,choice){
    const grid=document.createElement('div');grid.className=`sacred-options sacred-options-${node.type} sacred-node-${node.id}`;
    const answers=sacredAnswer(node.id,visit);
    const removed=choice?.hint==='remove'?node.options.find(o=>!answers.includes(o.id))?.id:null;
    if(node.type==='find'){
      grid.append(sacredArt(6));grid.setAttribute('aria-label','教学字面，选择指定的字');
    }
    visit.options.filter(id=>id!==removed).forEach(id=>{
      const option=node.options.find(o=>o.id===id),button=document.createElement('button');button.type='button';
      const selected=visit.selected.includes(id),position=visit.selected.indexOf(id);
      button.className=`sacred-option ${selected?'is-selected':''}`;button.setAttribute('aria-pressed',String(selected));
      if(option.art)button.append(sacredArt(option.art));
      button.append(label('span',option.text));
      if(node.type==='order'&&selected)button.append(label('b',String(position+1),'sacred-order-number'));
      if(node.type==='multiple')button.append(label('small',selected?'✓ 已选':'○ 选择'));
      button.onclick=()=>act(()=>gameStore.selectSacredAnswer(event.id,id));grid.append(button);
    });parent.append(grid);
    if(node.type==='order'){
      parent.append(label('p',visit.selected.length?visit.selected.map(id=>sacredNodes[id].name).join(' → '):'依次选择四站；再次点击可取消该项。','sacred-order-copy'));
      const reset=document.createElement('button');reset.type='button';reset.className='sacred-reset';reset.textContent='重新排列';reset.onclick=()=>act(()=>gameStore.resetSacredAnswer(event.id));parent.append(reset);
    }
  }
  function tools(parent,state,node){
    const player=active(state),choice=state.choice,area=document.createElement('div');area.className='sacred-tools';
    for(const id of ['F01','F04','Y11']){
      if(!player.hand.includes(id))continue;
      const reason=cardReason(state,id);
      for(const [argument,name]of playOptions(state,id)){
        const button=document.createElement('button');button.type='button';button.textContent=`${cards[id].name} · ${name}`;
        button.disabled=!!reason;button.title=reason;button.onclick=()=>act(()=>gameStore.useCard(id,argument));area.append(button);
      }
    }
    if(choice?.hint==='hint')area.append(label('p',node.hint));
    if(choice?.bonus)area.append(label('p',`本题答对，额外文脉 +${choice.bonus}`));
    parent.append(area);
  }
  function render(){
    const state=gameStore.getState(),player=state&&active(state),current=state?.pendingNodeEvent;
    if(event&&current?.id!==event.id){location.hash='#/map';return;}
    const node=sacredNodes[browsing],visit=current?.sacred,answering=!catalog&&visit?.stage==='question';
    const renderKey=`${browsing}:${catalog}:${visit?.stage}`;
    const scrollTop=renderKey===lastRenderKey?shell.content.querySelector('.sacred-scroll')?.scrollTop||0:0;
    lastRenderKey=renderKey;
    shell.content.replaceChildren();shell.message.textContent=message;
    shell.stage.querySelector('h1').textContent=catalog?`神道图鉴 · ${node.name}`:`神道 · ${node.id} ${node.name}`;
    shell.stage.querySelector('.cards-return span').textContent=catalog&&event?'返回探索':answering?'跳过本次探索':'返回地图';
    const panel=document.createElement('section');panel.className=`sacred-paper travel-paper ${catalog?'is-catalog':''}`;
    const left=document.createElement('div');left.className='sacred-left';
    const scene=document.createElement('div');scene.className='sacred-scene';scene.append(sacredArt(node.scene));left.append(scene);
    const reward=document.createElement('section');reward.className='sacred-reward travel-paper';heading(reward,'首次探索奖励');
    const acquired=!!player?.sacredIds.includes(node.id);
    reward.append(label('strong','文脉 +3'),sacredMark(Number(node.id.slice(1))-1,node.mark,acquired||!catalog),label('p',`${node.name}印记\n${acquired?'已收录':'答对后收录'}`));
    left.append(reward);
    const right=document.createElement('div');right.className='sacred-right';
    const scroll=document.createElement('div');scroll.className='sacred-scroll';
    heading(scroll,'节点介绍');scroll.append(label('p',node.intro,'sacred-intro'));
    const actions=document.createElement('nav');actions.className='sacred-actions';
    if(answering){
      const clock=label('p','','sacred-clock');clock.setAttribute('role','timer');scroll.append(clock);
      heading(scroll,'探索任务');
      scroll.append(label('h3',node.type==='find'?`观察字格，找到“${visit.target}”字。`:node.prompt,'sacred-prompt'));
      if(node.type==='find')scroll.append(label('small','字形教学示意 · 非实物碑文','sacred-caption'));
      options(scroll,node,visit,state.choice);tools(scroll,state,node);
      actions.append(travelButton('跳过探索',()=>act(()=>gameStore.submitSacred(event.id,{skip:true}))));
      const submit=travelButton('提交探索',()=>act(()=>gameStore.submitSacred(event.id)),true);
      submit.disabled=!visit.selected.length;actions.append(submit);
    }else if(!catalog&&visit){
      heading(scroll,visit.correct?'探索成功':'本次探索结束');
      const status={correct:'回答正确，已收录本处印记！',wrong:'回答未通过，本次未收录印记。',timeout:'探索时间已到，本次未收录印记。',skipped:'已跳过本次探索，本次未收录印记。'};
      scroll.append(label('h3',status[visit.outcome],'sacred-result'),label('p',node.explanation,'sacred-explanation'));
      if(node.type==='find')scroll.append(label('p',`本次目标字：${visit.target}`));
      if(visit.reward)scroll.append(label('p',`本次文脉 +${visit.reward}${visit.milestone?`（含阶段奖励 +${visit.milestone}）`:''}`,'sacred-result-reward'));
      if(!visit.correct)scroll.append(label('p','读一读解析，下次合法进入神道时可以再次挑战。'));
      if(node.id==='S05')record(scroll,player);
      actions.append(travelButton('查看神道图鉴',()=>{catalog=true;render();}));
      const resume=travelButton(state.pendingMove?'继续前进 · 返回地图':'完成探索 · 返回地图',back,true);resume.disabled=!!state.choice;actions.append(resume);
    }else{
      scroll.append(label('p',node.explanation,'sacred-explanation'));record(scroll,player);
      const nav=document.createElement('nav');nav.className='sacred-catalog-nav';
      for(const entry of Object.values(sacredNodes)){const b=document.createElement('button');b.type='button';b.textContent=`${entry.id} ${entry.name}`;b.classList.toggle('is-current',entry.id===browsing);b.onclick=()=>{browsing=entry.id;render();};nav.append(b);}
      scroll.append(nav,label('p','三印额外 +3，五印再 +6；五印基础总收益为 24 文脉。','sacred-caption'));
      if(event)actions.append(travelButton('返回本次探索',()=>{catalog=false;browsing=event.nodeId;render();},true));
      else actions.append(travelButton('返回地图',back,true));
    }
    right.append(scroll,actions);panel.append(left,right);shell.content.append(panel);scroll.scrollTop=scrollTop;updateClock();
  }
  function updateClock(){
    const visit=gameStore.getState()?.pendingNodeEvent?.sacred,clock=shell.content.querySelector('.sacred-clock');
    if(clock&&visit?.stage==='question'){const seconds=Math.max(0,Math.ceil((visit.deadline-Date.now())/1000));clock.textContent=`剩余 ${seconds} 秒`;clock.classList.toggle('is-urgent',seconds<=5);}
  }
  const unsubscribe=gameStore.subscribe(render);render();
  const cleanupCards=mountCardPanel(container);
  const timer=setInterval(()=>{
    const state=gameStore.getState(),current=state?.pendingNodeEvent;
    if(event&&current?.id===event.id&&current.sacred?.stage==='question'&&Date.now()>=current.sacred.deadline)act(()=>gameStore.submitSacred(event.id));
    else updateClock();
  },250);
  return ()=>{clearInterval(timer);unsubscribe();cleanupCards();shell.destroy();};
}
