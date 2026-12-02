import {active,beginDraw,cards,collect,delta,discard,negative,receive,selectDraw} from './cards.js';
import {boardNodes} from './boardLayout.js';
import {getNodeFunction} from './nodeFunctions.js';
import {shuttleDestinations} from './shuttle.js';
import {feastDefinitions,springSeatOpen} from './feasts.js';

export const tombs=boardNodes.filter(n=>n.type==='tomb');
export const emperors={M08:'明熹宗',M10:'明世宗',M11:'明宣宗',M12:'明成祖',M13:'明仁宗',M14:'明光宗',M16:'明英宗',M17:'明宪宗',M19:'明孝宗',M20:'明武宗',M22:'明神宗',M23:'明穆宗',M24:'明思宗'};
export const villages={M15:'上口村',M20:'康陵村',M21:'悼陵监村',M04:'仙人洞村'};
export function fare(from,to){const d=Math.abs(Number(from.slice(1))-Number(to.slice(1)));return Math.min(d,25-d)<=5?2:4;}
const enemies=['F05','F07','F08','F09'];
const response=['F11','F15','Y08'];
const waiting=s=>s.pendingMove && s.diceRollHistory.find(r=>r.id===s.pendingMove.rollId)?.status==='waiting_move';
const ready=s=>!s.pendingMove&&!s.pendingNodeEvent&&!s.pendingFeast;
const seatOpen=springSeatOpen;
export function cardReason(s,id){
  const c=s.choice,p=active(s);
  if(s.ended) return '本局已结束';
  if(s.exhaustionPending&&!response.includes(id))return '体力已耗尽，请完成当前结算';
  if(s.journeyPhase==='main-complete')return '请先选择结束本局或继续探索';
  if(response.includes(id)){
    if(id==='F15'&&c?.type==='attack') return '';
    if(id==='Y08'&&c?.type==='slope') return '';
    if(id==='F11'&&c?.type==='negative'&&['F16','F17'].includes(c.id)&&!(c.id==='F16'&&p.hand.length)) return '';
    return '仅在对应事件发生时响应';
  }
  if(p.usedCard) return '本回合已使用主动卡';
  if(id==='F14') return '当前地图没有普通奖励格';
  if(negative.includes(id)) return '抽取时处理';
  if(enemies.includes(id)&&s.players.length<2) return '单人游历没有对手';
  if(['F01','F04','Y11'].includes(id)) return ['quiz','sacred'].includes(c?.type)?'':'请在知识题作答前使用';
  if(['Y09','Y12'].includes(id)) return c?.type==='mealReward'?'':'请在首次村宴结算前使用';
  if(c) return '请先完成当前选择';
  if(id==='Y06') return getNodeFunction(s.pendingNodeEvent?.nodeId)?.kind==='shuttle'?'':'请在摆渡站选车时使用';
  if(id==='F20' && ['mingEvent','loudspeaker'].includes(getNodeFunction(s.pendingNodeEvent?.nodeId)?.kind) && !s.pendingNodeEvent.drawn) return '';
  if(id==='F03'||id==='F13') return waiting(s)?'':'请在掷骰后、移动前使用';
  if(!ready(s)&&!(waiting(s)&&['F10','Y02','Y03','Y07'].includes(id))) return '请在相应行动阶段使用';
  if(id==='F10'&&p.stats.stamina>8) return '体力须不超过 8';
  if(id==='F19'&&p.hand.length<2) return '需另弃一张已有手牌';
  if(id==='Y01'&&(p.meals.includes('康陵村')||p.buffs.reservation||!seatOpen(s,p))) return '没有可预约的春饼席位';
  if(id==='Y04'&&p.tombs.length===13) return '陵寝已全部收录';
  if(id==='F09'&&!s.players.some(q=>q.id!==p.id&&q.hand.length)) return '对手没有手牌';
  return '';
}
export function playOptions(s,id){
  const p=active(s);
  if(enemies.includes(id)) return s.players.filter(q=>q.id!==p.id&&(id!=='F09'||q.hand.length)).map(q=>[q.id,q.id]);
  if(id==='F19') return p.hand.filter(other=>other!==id).map(other=>[other,'弃 '+cards[other].name]);
  if(id==='Y04') return tombs.filter(t=>!p.tombs.includes(t.id)).map(t=>[t.id,t.name]);
  if(id==='F03') return [['1','增加一步'],['-1','减少一步']];
  if(id==='F01') return s.choice?.type==='sacred'&&['S02','S05'].includes(s.choice.node)?[['hint','查看线索']]:[['hint','查看线索'],['remove','排除错误选项']];
  if(id==='Y06') return shuttleDestinations.filter(t=>p.stats.stamina>=1+(p.tombs.includes(t.id)?0:2)).map(t=>[t.id,t.name+' · 车费 1']);
  return [['use','使用']];
}
export function setSteps(s,face){
  const r=s.diceRollHistory.find(r=>r.id===s.pendingMove.rollId);
  r.finalSteps=Math.max(1,face+(r.stepModifier||0));
  s.pendingMove.remainingSteps=r.finalSteps;
}
function recover(p,n){delta(p,'stamina',n+(p.buffs.recovery||0));delete p.buffs.recovery;}
export function play(s,id,arg,random){
  const c=s.choice,p=active(s);
  const owner=id==='F15'?s.players.find(q=>q.id===c?.target):p;
  if(!owner?.hand.includes(id)) throw Error('未持有该卡');
  const reason=cardReason(s,id);
  if(reason) throw Error(reason);
  if(!playOptions(s,id).some(([v])=>v===arg)) throw Error('请选择合法目标');
  discard(s,owner,id);
  if(!response.includes(id)) p.usedCard=true;
  const r=s.diceRollHistory.find(r=>r.id===s.pendingMove?.rollId);
  s.cardMessage=owner.id+' 使用了'+cards[id].name;
  if(enemies.includes(id)){s.choice={type:'attack',id,target:arg,player:p.id};return;}
  switch(id){
    case 'F01': c.hint=arg;break;
    case 'F02': p.buffs.stepPlus=1;break;
    case 'F03': r.stepModifier=(r.stepModifier||0)+Number(arg);setSteps(s,r.value);break;
    case 'F04': c.bonus=10;break;
    case 'F06': delta(p,'culture',10);break;
    case 'F10': recover(p,10);break;
    case 'F11': case 'F15': case 'Y08': s.choice=null;break;
    case 'F12': case 'Y03': p.buffs.discount=(p.buffs.discount||0)+2;break;
    case 'F13': s.choice={type:'reroll',values:[r.value,1+Math.floor(random()*6)]};break;
    case 'F19': discard(s,p,arg);beginDraw(s,'F',random);break;
    case 'F20': p.buffs.doubleDraw=true;break;
    case 'Y01': p.buffs.reservation=p.turn+4;break;
    case 'Y02': recover(p,12);break;
    case 'Y04': s.cardMessage=tombs.find(t=>t.id===arg).name+'对应'+emperors[arg]+'。精准落格或乘摆渡可进入探索。';break;
    case 'Y05': recover(p,6);delta(p,'folk',3);break;
    case 'Y06': return {shuttle:arg};
    case 'Y07': p.buffs.guide=true;break;
    case 'Y09': c.cleanPlate=true;break;
    case 'Y10': recover(p,4);delta(p,'folk',5);break;
    case 'Y11': c.hint='hint';c.bonus=3;break;
    case 'Y12': c.postcard=true;break;
  }
}
function transfer(s,from,to,random){
  if(!from.hand.length) throw Error('没有手牌可以转交');
  const [id]=from.hand.splice(Math.floor(random()*from.hand.length),1);
  to.hand.push(id);collect(to,id);
}
export function quiz(s,node){
  const correct=emperors[node];
  const options=[...new Set([correct,'明成祖','明神宗','明穆宗'])].slice(0,3).sort();
  s.choice={type:'quiz',node,correct,options};
}
export function settleChoice(s,value,random){
  const c=s.choice,p=active(s);
  if(!c) throw Error('选择已处理');
  if(c.type==='draw'){selectDraw(s,Number(value),random);return;}
  if(c.type==='receive'){receive(s,value,random);return;}
  if(c.type==='reroll'){
    if(!['0','1'].includes(value)) throw Error('请选择骰点');
    const r=s.diceRollHistory.find(r=>r.id===s.pendingMove.rollId);
    r.value=c.values[Number(value)];setSteps(s,r.value);
  }else if(c.type==='attack'){
    const target=s.players.find(q=>q.id===c.target);
    if(c.id==='F05'){
      if(value==='card') transfer(s,target,p,random);
      else if(value==='hp') delta(target,'stamina',-5);
      else throw Error('请选择应对方式');
    }else if(c.id==='F07'){
      if(!['明成祖','明神宗','明穆宗'].includes(value)) throw Error('请选择答案');
      delta(value==='明成祖'?target:p,'culture',10);
    }else if(c.id==='F08'){[target.position,p.position]=[p.position,target.position];}
    else transfer(s,target,p,random);
  }else if(c.type==='negative'){
    if(c.id==='F16'){
      if(p.hand.length) discard(s,p,p.hand[Math.floor(random()*p.hand.length)]);
      else delta(p,'culture',-5);
    }else if(c.id==='F17'){
      if(!['stamina','culture'].includes(value)) throw Error('请选择支付资源');
      delta(p,value,-5);
    }else p.buffs.shortStep=1;
  }else if(c.type==='slope'){delta(p,'stamina',-1);}
  else if(c.type==='quiz'){
    if(!c.options.includes(value)) throw Error('请选择答案');
    const correct=value===c.correct;
    if(c.questionId){
      const event=s.pendingNodeEvent;
      if(!event||event.nodeId!==c.node||event.tombQuiz?.questionId!==c.questionId||event.tombQuiz.stage!=='question')throw Error('本次题目已失效');
      Object.assign(event.tombQuiz,{stage:'result',selected:value,correct,bonus:c.bonus||0});
    }else if(correct) delta(p,'culture',c.bonus||0);
    s.cardMessage=(correct?'回答正确。':'正确答案为'+c.correct+'。')+(correct&&c.bonus?'文脉 +'+c.bonus:'');
  }else if(c.type==='meal'){
    if(value==='skip'){s.choice=null;return;}
    if(!feastDefinitions[c.village]||p.meals.includes(c.village))throw Error('本村宴席已完成或不存在');
    if(c.village==='康陵村'&&!seatOpen(s,p)){
      if(value!=='try')throw Error('春饼席位已满，可返回或明确选择尝试');
      delta(p,'stamina',-5);s.choice=null;return;
    }
    const reward={type:'mealReward',village:c.village};
    if(c.village==='康陵村'){
      const i=['small','regular','large'].indexOf(value);
      if(i<0) throw Error('请选择份量');
      Object.assign(reward,{hp:[10,20,30][i],folk:[6,10,15][i],cost:[-4,0,4][i]});
    }else if(c.village==='悼陵监村'){
      if(value!=='roll')throw Error('请选择入席吃宴');
      const die=1+Math.floor(random()*6),i=Math.floor((die-1)/2);
      Object.assign(reward,{die,hp:[8,16,22][i],folk:[5,10,15][i],draw:i===2});
    }else if(c.village==='上口村'){
      if(value!=='eat')throw Error('请选择入席吃宴');
      Object.assign(reward,{hp:16,folk:10});
    }else{
      if(!feastDefinitions[c.village].options.some(option=>option.id===value))throw Error('请选择完整套餐');
      const soy=value.includes('0')&&value.includes('1'),hint=value.includes('2')&&value.includes('3');
      Object.assign(reward,{hp:soy?19:14,folk:12,hint,recovery:!soy&&!hint});
    }
    s.choice=reward;return;
  }else if(c.type==='mealReward'){
    if(value!=='settle'||p.meals.includes(c.village))throw Error('本次宴席已结算或操作无效');
    p.meals.push(c.village);delta(p,'stamina',c.hp);delta(p,'folk',c.folk+(c.cleanPlate?4:0)+(c.postcard?5:0));
    if(c.postcard)p.postcards.push(c.village);
    if(c.village==='康陵村'){delete p.buffs.reservation;p.buffs.mealCost=c.cleanPlate&&c.cost>0?0:c.cost;}
    if(c.village==='上口村')p.buffs.mealSteps=2;
    if(c.recovery)p.buffs.recovery=4;
    if(c.hint)p.buffs.sacredHint=true;
    if(c.draw){s.choice=null;beginDraw(s,'F',random);return;}
  }else if(c.type==='victory'){
    if(!['end','continue'].includes(value)) throw Error('请选择结束或继续');
    s.ended=value==='end';p.success=true;
  }else throw Error('未知事件');
  s.choice=null;
}
