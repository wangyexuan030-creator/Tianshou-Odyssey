import {gameStore} from '../data/gameState.js';
import {active,cards} from '../data/cards.js';
import {cardReason} from '../data/cardPlay.js';
import {feastDefinitions,springSeats,springSeatOpen} from '../data/feasts.js';
import {feastArt} from '../components/feast-art.js';
import {label,pageShell,travelButton} from '../components/travel-ui.js';
import {mountCardPanel} from './card-panel.js';
import './feast.css';

export function mountFeast(container){
  const initial=gameStore.getState(),feastId=initial?.pendingFeast?.id;
  let browsing=initial?.pendingFeast?.village||'康陵村',message='',lastKey='';
  const shell=pageShell(container,'村宴',()=>leave(),'feast-stage');
  function act(fn){message='';try{fn();}catch(error){message=error.message;}render();}
  function leave(){
    const feast=gameStore.getState()?.pendingFeast;
    if(feast){act(()=>{gameStore.leaveFeast(feast.id);location.hash='#/map';});}
    else location.hash='#/map';
  }
  function heading(parent,text){parent.append(label('h2',text,'feast-heading'));}
  function benefit(reward){
    if(!reward)return '入席后查看本次款待';
    const notes=[];
    if(reward.cost)notes.push(`下次独立移动总消耗 ${reward.cleanPlate&&reward.cost>0?'不增加':reward.cost>0?'+4':'−4'}`);
    if(browsing==='上口村')notes.push('接下来两次独立移动，各减 2 总体力消耗');
    if(reward.hint)notes.push('一次后续神道知识提示');
    if(reward.recovery)notes.push('下一张恢复类卡额外恢复 4 体力');
    if(reward.draw)notes.push('额外抽取风云卡；先处理抽卡再返回地图');
    if(reward.postcard)notes.push('收录本村风物明信片');
    return notes.join('\n')||'本次补给已备妥，没有额外移动修正';
  }
  function entry(body,actions,state,feast,definition){
    const player=active(state),option=definition.options.find(o=>o.id===feast.option)||definition.options[0];
    const left=document.createElement('section');left.className='feast-entry-left';
    const scene=document.createElement('div');scene.className='feast-scene';scene.append(feastArt(definition.art));
    const food=document.createElement('div');food.className='feast-food';food.append(feastArt(definition.art,true));
    const copy=document.createElement('div');copy.append(label('h3',definition.meal),label('p',definition.review));food.append(copy);left.append(scene,food);
    const right=document.createElement('section');right.className='feast-scroll';
    heading(right,'村庄风物志');right.append(label('p',definition.intro,'feast-intro'));
    if(definition.id==='V02'){
      const seats=springSeats(state,player);
      right.append(label('p',`今日席位 ${seats.capacity}　已用 ${seats.used}　已预约 ${seats.reserved}　空席 ${seats.free}`,'feast-seats'));
      if(seats.own)right.append(label('p',`你的预约已保留，剩余 ${Math.max(0,player.buffs.reservation-player.turn)} 个后续个人回合。`,'feast-note'));
    }
    heading(right,definition.id==='V04'?'选择完整套餐':definition.id==='V02'?'选择用餐份量':'今日宴席');
    if(definition.options.length>1){
      const row=document.createElement('div');row.className='feast-options';
      for(const choice of definition.options){
        const button=document.createElement('button');button.type='button';button.className=`feast-option ${choice.id===feast.option?'is-selected':''}`;button.setAttribute('aria-pressed',String(choice.id===feast.option));
        button.append(label('strong',choice.name),label('p',`体力 +${choice.hp}\n烟火 +${choice.folk}`),label('small',choice.note));
        button.onclick=()=>act(()=>gameStore.selectFeastOption(feast.id,choice.id));row.append(button);
      }right.append(row);
    }else{
      right.append(label('h3',definition.id==='V03'?'入席自动掷一次宴席骰':`体力 +${option.hp}　烟火 +${option.folk}`,'feast-summary'),label('p',option.note,'feast-buff-copy'));
    }
    right.append(label('p','实际恢复受 80 体力上限限制。结算时可使用光盘行动或风物明信片。','feast-note'));
    body.append(left,right);
    actions.append(travelButton('暂不入席，返回地图',leave));
    const allowed=definition.id!=='V02'||springSeatOpen(state,player);
    if(!allowed){
      right.append(label('p','春饼席位已满，可直接返回；明确尝试将消耗 5 体力。','feast-warning'));
      actions.append(travelButton('满席仍尝试 · 体力 −5',()=>act(()=>gameStore.enterFeast(feast.id,true))));
    }
    const eat=travelButton('入席吃宴',()=>act(()=>gameStore.enterFeast(feast.id)),true);eat.disabled=!allowed;actions.append(eat);
  }
  function result(body,actions,state,feast,definition,history=false){
    const player=active(state),reward=state.choice?.type==='mealReward'?state.choice:feast.reward;
    const scene=document.createElement('section');scene.className='feast-result-scene';
    const image=document.createElement('div');image.className='feast-scene';image.append(feastArt(definition.art));scene.append(image);
    const food=document.createElement('div');food.className='feast-result-food';food.append(feastArt(definition.art,true),label('h3',definition.meal));scene.append(food);
    const totals=document.createElement('section');totals.className='feast-scroll feast-totals';heading(totals,history?'本次实际收益':feast.stage==='claimed'?'奖励已收下':'宴席结算 · 待领取');
    if(feast.stage==='unavailable')totals.append(label('p',feast.message,'feast-warning'));
    else if(reward){
      const before=feast.before||player.stats,actual=feast.actual?.stamina??Math.min(Math.max(0,80-before.stamina),reward.hp);
      const folk=feast.actual?.folk??reward.folk+(reward.cleanPlate?4:0)+(reward.postcard?5:0);
      for(const [name,value,note]of [['体力恢复',actual,`名义恢复 +${reward.hp}；${before.stamina} → ${feast.after?.stamina??before.stamina+actual}`],['烟火分',folk,`宴席 +${reward.folk}${reward.cleanPlate?'，光盘行动 +4':''}${reward.postcard?'，风物明信片 +5':''}`]]){
        const row=document.createElement('div');row.className='feast-reward-row';row.append(label('span',name),label('strong',`+${value}`),label('small',note));totals.append(row);
      }
      if(reward.die)totals.append(label('p',`本次宴席骰：${reward.die} 点（与地图骰点独立）`,'feast-die'));
      if(!history&&feast.stage==='result'){
        for(const id of ['Y09','Y12'])if(player.hand.includes(id)){
          const reason=cardReason(state,id),button=travelButton(`使用${cards[id].name}`,()=>act(()=>gameStore.useCard(id)));
          button.disabled=!!reason;button.title=reason;totals.append(button);
          if(reason)totals.append(label('small',reason,'feast-note'));
        }
      }
    }
    const details=document.createElement('section');details.className='feast-scroll feast-result-details';heading(details,'特殊收获');details.append(label('p',benefit(reward),'feast-buff-copy'));
    heading(details,'饮食文化回顾');details.append(label('p',definition.review,'feast-intro'));
    details.append(label('p',`本局已完成 ${player.meals.length} / 4 种村宴。三种烟火 +10、四种再 +5，可前往任务页领取成就奖励。`,'feast-note'));
    body.append(scene,totals,details);
    if(history)actions.append(travelButton('返回地图',leave,true));
    else if(feast.stage==='unavailable')actions.append(travelButton('返回地图',leave,true));
    else{
      const claim=travelButton(feast.stage==='claimed'?'处理抽卡后继续游历':'收下奖励并返回地图',()=>act(()=>gameStore.claimFeast(feast.id)),true);
      claim.disabled=feast.stage==='claimed';actions.append(claim);
    }
  }
  function render(){
    const state=gameStore.getState(),player=state&&active(state);
    if(!player){location.hash='#/map';return;}
    const feast=state.pendingFeast;
    if(feastId&&feast?.id!==feastId){location.hash='#/map';return;}
    if(feast?.stage==='claimed'&&!state.choice){gameStore.leaveFeast(feast.id);location.hash='#/map';return;}
    if(feast)browsing=feast.village;
    const definition=feastDefinitions[browsing],key=`${browsing}:${feast?.stage||'history'}`,scroll=shell.content.querySelector('.feast-scroll')?.scrollTop||0;
    shell.content.replaceChildren();shell.message.textContent=message;
    shell.stage.querySelector('h1').textContent=feast?.stage==='entry'?`${browsing} · ${definition.meal}`:'村宴结算';
    shell.stage.querySelector('.cards-return').hidden=!!feast&&['result','claimed'].includes(feast.stage);
    const resource=label('p',`体力 ${player.stats.stamina}/80　烟火 ${player.stats.folk}`,'feast-resources');
    const panel=document.createElement('section');panel.className='feast-paper travel-paper';
    const body=document.createElement('div');body.className=`feast-body ${feast?.stage==='entry'?'is-entry':'is-result'}`;
    const actions=document.createElement('nav');actions.className='feast-actions';
    if(feast?.stage==='entry')entry(body,actions,state,feast,definition);
    else if(feast)result(body,actions,state,feast,definition);
    else{
      const records=(state.feastHistory||[]).filter(record=>record.playerId===player.id),record=records.findLast(r=>r.village===browsing);
      const select=document.createElement('nav');select.className='feast-history-nav';
      for(const def of Object.values(feastDefinitions)){const button=document.createElement('button');button.type='button';button.textContent=def.name;button.onclick=()=>{browsing=def.name;render();};select.append(button);}actions.append(select);
      if(record)result(body,actions,state,record,definition,true);
      else{body.className='feast-body is-entry';const picture=document.createElement('div');picture.className='feast-scene';picture.append(feastArt(definition.art));body.append(picture,label('p',`${definition.intro}\n\n${player.meals.includes(browsing)?'已完成本村宴席，旧记录没有详细账单。':'尚未完成本村宴席。沿地图岔口选择入村后，即可入席。'}`,'feast-intro'));actions.append(travelButton('返回地图',leave,true));}
    }
    panel.append(body,actions);shell.content.append(resource,panel);
    if(key===lastKey&&shell.content.querySelector('.feast-scroll'))shell.content.querySelector('.feast-scroll').scrollTop=scroll;lastKey=key;
  }
  const unsubscribe=gameStore.subscribe(render);render();const cleanupCards=mountCardPanel(container);
  return ()=>{unsubscribe();cleanupCards();shell.destroy();};
}
