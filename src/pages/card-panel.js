import {active,cards,negative} from '../data/cards.js';
import {cardReason,playOptions,emperors,tombs} from '../data/cardPlay.js';
import {gameStore} from '../data/gameState.js';
import './card-panel.css';
import {cardTile,interfaceArt} from '../components/card-art.js';
import {mountReplaceHand} from './replace-hand.js';
import {getNodeFunction} from '../data/nodeFunctions.js';

function button(label,fn,disabled=false){
  const el=document.createElement('button');el.type='button';el.textContent=label;
  el.disabled=disabled;el.onclick=fn;return el;
}
function line(parent,tag,text){
  const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
}
export function mountCardPanel(container){
  const dialog=document.createElement('dialog');dialog.className='travel-cards';container.append(dialog);
  dialog.setAttribute('aria-label','游历卡牌与事件');
  let browsing=false,mode='卡牌',catalog=false,error='';
  let cleanupReplacement=()=>{},deferredReceipt=null;
  const resume=button('继续处理新卡',()=>{deferredReceipt=null;paint();});
  resume.className='pending-card-resume';resume.hidden=true;container.append(resume);
  function run(action){
    error='';
    try{action();}catch(e){error=e.message;paint();}
  }
  function paint(){
    cleanupReplacement();cleanupReplacement=()=>{};
    dialog.classList.remove('replacement-dialog');resume.hidden=true;
    const s=gameStore.getState();
    if(!s)return;
    if(s.players.length===1&&(s.ended||s.journeyPhase==='main-complete')){
      dialog.close();location.hash=s.ended?'#/settlement':'#/journey-complete';return;
    }
    if(s.pendingRoute&&!s.choice){browsing=false;dialog.close();return;}
    const c=s.choice,p=active(s);
    if(['meal','mealReward'].includes(c?.type)||s.pendingFeast&&!c){
      dialog.close();if(location.hash!=='#/feast')location.hash='#/feast';return;
    }
    if(c?.type==='sacred'){
      dialog.close();if(location.hash!=='#/sacred')location.hash='#/sacred';return;
    }
    if(c?.type==='quiz'&&c.questionId){
      dialog.close();if(location.hash!=='#/tomb-visit')location.hash='#/tomb-visit';return;
    }
    if(c?.type==='draw'&&c.deck==='Y'&&getBroadcastEvent(s)&&!s.pendingFeast){
      dialog.close();location.hash='#/broadcast';return;
    }
    if(c?.type==='receive'&&p.hand.length>=5&&!negative.includes(c.id)){
      const key=`${s.pendingNodeEvent?.id||s.id}:${s.round}:${c.id}`;
      if(deferredReceipt===key){dialog.close();resume.hidden=false;return;}
      dialog.classList.add('replacement-dialog');
      cleanupReplacement=mountReplaceHand(dialog,s,value=>{
        try{gameStore.chooseCardAction(value);}catch(failure){error=failure.message;dialog.querySelector('.travel-message').textContent=error;}
      },()=>{deferredReceipt=key;paint();});
      if(!dialog.open)dialog.showModal();return;
    }
    deferredReceipt=null;
    if(!c&&!s.ended&&!browsing){dialog.close();return;}
    dialog.replaceChildren();
    const choose=v=>run(()=>gameStore.chooseCardAction(v));
    const option=(v,label)=>dialog.append(button(label,()=>choose(v)));
    const text=t=>line(dialog,'p',t);
    function handCard(id,owner=p){
      const section=document.createElement('section');dialog.append(section);
      const preview=cardTile(id);preview.disabled=true;section.append(preview);
      line(section,'b',cards[id].name);
      line(section,'p',cards[id].description);
      const reason=cardReason(s,id);
      if(reason)line(section,'small',reason);
      else{
        const opts=playOptions(s,id);
        if(!opts.length)line(section,'small','当前没有可用目标');
        for(const [arg,label] of opts)section.append(button(label,()=>run(()=>gameStore.useCard(id,arg))));
      }
      if(!c&&owner===p)section.append(button('丢弃',()=>run(()=>gameStore.discardCard(id))));
    }
    const cardWindow=ids=>{for(const id of ids)if(p.hand.includes(id))handCard(id);};
    if(s.ended){
      line(dialog,'h2','游历结算');text('已集齐十三陵 · 总分 '+(p.stats.culture+p.stats.folk));
      text('文脉 '+p.stats.culture+'　烟火 '+p.stats.folk+'　剩余体力 '+p.stats.stamina);
      dialog.append(button('重新选角',()=>{location.hash='#/character-select';}));
    }else if(c){
      const titles={draw:'抽取卡牌',receive:'本次抽卡',negative:'风云事件',attack:'玩家互动',reroll:'选择移动骰点',quiz:'陵寝知识题',slope:'慢行山坡',meal:'入村赴宴',mealReward:'村宴结算',victory:'十三陵寻踪成功'};
      line(dialog,'h2',titles[c.type]);if(c.type!=='attack')text(p.id+' · 当前行动');
      switch(c.type){
        case 'draw':
          text(c.reveal?'大明会典 · 选一张，余牌置于牌堆底部。':c.deck==='Y'?'从村口大喇叭选一张烟火牌。':'翻开本次风云卡。');
          {
            const grid=document.createElement('div');grid.className='card-choice-grid';
            c.offered.forEach((id,i)=>{
              if(c.reveal){
                const tile=cardTile(id);tile.onclick=()=>choose(String(i));grid.append(tile);
              }else{
                const back=button('翻开第 '+(i+1)+' 张',()=>choose(String(i)));
                back.className='card-back-choice';back.replaceChildren(interfaceArt(c.deck==='F'?'backF':'backY'));
                back.setAttribute('aria-label','翻开第 '+(i+1)+' 张');
                const label=document.createElement('span');label.textContent='翻开';back.append(label);grid.append(back);
              }
            });
            dialog.append(grid);
          }
          break;
        case 'receive':
          {const preview=cardTile(c.id);preview.disabled=true;dialog.append(preview);}
          line(dialog,'h3',cards[c.id].name);text(cards[c.id].description);
          if(p.hand.length<5||negative.includes(c.id))option('keep',negative.includes(c.id)?'接受事件':'收入手牌');
          else{ text('手牌已满，选择替换一张或丢弃新卡。');p.hand.forEach(id=>option(id,'替换 '+cards[id].name));}
          option('discard','丢弃新卡');break;
        case 'negative':
          {const preview=cardTile(c.id);preview.disabled=true;dialog.append(preview);}
          text(cards[c.id].name+' · '+cards[c.id].description);
          if(c.id==='F17'){option('culture','扣 5 文脉');option('stamina','扣 5 体力');}
          else option('apply','处理事件');
          if(!cardReason(s,'F11'))cardWindow(['F11']);break;
        case 'slope':
          text('本格山坡额外消耗 1 体力。');option('apply','支付 1 体力');cardWindow(['Y08']);break;
        case 'reroll':c.values.forEach((v,i)=>option(String(i),(i?'新骰点 ':'原骰点 ')+v));break;
        case 'attack':{
          const target=s.players.find(q=>q.id===c.target);
          text(target.id+' 请响应 '+cards[c.id].name);
          if(target.hand.includes('F15'))handCard('F15',target);
          if(c.id==='F05'){option('hp','支付 5 体力');if(target.hand.length)option('card','随机交出一张牌');}
          else if(c.id==='F07'){text('长陵对应哪位皇帝？');['明成祖','明神宗','明穆宗'].forEach(v=>option(v,v));}
          else option('accept','接受效果');break;
        }
        case 'quiz':{
          text(tombs.find(t=>t.id===c.node).name+'对应哪位皇帝？');
          if(c.hint==='hint')text('提示：庙号末字为“'+emperors[c.node].at(-1)+'”。');
          const remove=c.hint==='remove'?c.options.find(v=>v!==c.correct):null;
          c.options.filter(v=>v!==remove).forEach(v=>option(v,v));cardWindow(['F01','F04','Y11']);break;
        }
        case 'meal':
          text(c.village+' · 参加后返回原路继续前进。');
          if(c.village==='康陵村'){
            if(s.players.some(q=>q.meals.includes('康陵村')||(q.id!==p.id&&q.buffs.reservation)))option('try','已满席，仍尝试（−5 体力）');
            else [['small','小份'],['regular','标准份'],['large','大份']].forEach(([v,l])=>option(v,l));
          }else if(c.village==='上口村'){
            text('驴打滚制作 · 第 '+((c.step||0)+1)+' 步'+(c.mistake?'，请按制作顺序选择':''));
            ['豆沙','黄豆面','糯米团'].forEach(v=>option(v,v));
          }else if(c.village==='仙人洞村'){
            text('选择一道由三种食材组成的素食。');const foods=['豆腐','面筋','香菇','时蔬','根茎菜'];
            for(let a=0;a<3;a++)for(let b=a+1;b<4;b++)for(let d=b+1;d<5;d++)option(''+a+b+d,[foods[a],foods[b],foods[d]].join('、'));
          }else option('roll','烙糕宴 · 开席掷骰');
          option('skip','继续赶路');break;
        case 'mealReward':
          text(c.village+(c.die?' · 骰点 '+c.die:'')+' · 恢复 '+Math.min(80-p.stats.stamina,c.hp)+' 体力，烟火 +'+(c.folk+(c.cleanPlate?4:0)+(c.postcard?5:0)));
          cardWindow(['Y09','Y12']);option('settle','领取并继续');break;
        case 'victory':
          text('十三座陵寝已全部收录。继续游历后，可随时在行囊中结算。');option('end','结束并结算');option('continue','继续刷分');break;
      }
    }else{
      line(dialog,'h2',p.id+' · '+mode);text('手牌 '+p.hand.length+'/5　陵寝 '+p.tombs.length+'/13　文脉 '+p.stats.culture+'　烟火 '+p.stats.folk);
      if(s.cardMessage)text(s.cardMessage);
      if(mode==='行囊'){
        text('已收录：'+(p.tombs.map(id=>tombs.find(t=>t.id===id)?.name).join('、')||'暂无陵寝印章'));
        text('已赴宴：'+(p.meals.join('、')||'暂无')+'　明信片：'+(p.postcards.join('、')||'暂无'));
        if(p.buffs.reservation)text('春饼席位已预约，剩余 '+(p.buffs.reservation-p.turn+1)+' 个本人回合');
        if(p.success)dialog.append(button('结束并结算',()=>run(()=>gameStore.finishJourney())));
      }else{
        dialog.append(button(catalog?'返回手牌':'查看全部 32 种卡',()=>{catalog=!catalog;paint();}));
        if(catalog)for(const card of Object.values(cards)){line(dialog,'h3',card.name+(p.collection.includes(card.id)?' · 已获得':''));text(card.description);}
        else if(p.hand.length)p.hand.forEach(id=>handCard(id));else text('当前没有手牌，可在风云格和村口大喇叭抽卡。');
      }
      dialog.append(button('返回棋盘',()=>{browsing=false;dialog.close();}));
    }
    if(error)text(error);
    if(!dialog.open)dialog.showModal();
  }
  function open(event){mode=event.currentTarget.dataset.panel;catalog=false;browsing=true;error='';paint();}
  const triggers=[];
  triggers.forEach(b=>b.addEventListener('click',open));
  dialog.addEventListener('cancel',e=>{
    const state=gameStore.getState();
    if(dialog.classList.contains('replacement-dialog')){
      e.preventDefault();deferredReceipt=`${state.pendingNodeEvent?.id||state.id}:${state.round}:${state.choice.id}`;paint();
    }else if(state?.choice||state?.ended)e.preventDefault();else browsing=false;
  });
  const unsubscribe=gameStore.subscribe(paint);paint();
  return ()=>{unsubscribe();cleanupReplacement();resume.remove();triggers.forEach(b=>b.removeEventListener('click',open));dialog.remove();};
}

function getBroadcastEvent(state){
  return getNodeFunction(state.pendingNodeEvent?.nodeId)?.kind==='loudspeaker';
}
