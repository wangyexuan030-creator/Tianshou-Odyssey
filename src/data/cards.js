const wind = [
  ['神童解缙','知识题前，获得线索或排除一个错误答案。'],
  ['郑和远航','掷骰前，本次移动增加一格。'],
  ['永乐迁都诏','掷骰后，选择增加或减少一步，至少一步。'],
  ['宣德御笔','历史知识题前使用，答对额外获得 10 文脉。'],
  ['土木之变军报','指定另一位玩家，令其支付 5 体力或随机交出一张手牌。'],
  ['成化斗彩鉴赏','行动阶段获得 10 文脉。'],
  ['大礼议廷议','邀请另一位玩家答题。答对者得 10 文脉，答错则由发起者获得。'],
  ['夺门之变','与另一位玩家交换位置，不触发沿途或落格事件。'],
  ['靖难之役','从对方手中随机取得一张牌。'],
  ['思陵绝境求生','体力不超过 8 时，恢复 10 体力。'],
  ['洪熙宽政诏','响应普通负面事件，抵消一项体力或积分损失。'],
  ['弘治中兴政令','掷骰前，本次移动总消耗减少 2。'],
  ['正德出巡令','移动骰重掷一次，选择保留其中一个点数。'],
  ['隆庆开海诏','下一次普通奖励格的体力和积分翻倍。'],
  ['景泰守京令','响应并抵消一次针对自己的主动干扰。'],
  ['乙丑诏狱','失去一张随机手牌，无牌则扣 5 文脉。'],
  ['万历矿税加派','选择扣除 5 文脉或 5 体力。'],
  ['辽东告急','下一次最终移动步数减少一格，至少一步。'],
  ['天启巧作图','另弃一张已有手牌，抽一张风云卡。'],
  ['大明会典','下一次抽卡翻两张选一张，余牌放回牌堆底部。'],
];
const local = [
  ['提前电话预约券','行动准备时预订一席春饼宴，保留至随后第 4 个本人回合结束。'],
  ['干粮补给','移动前恢复 12 体力。'],
  ['赶路马靴','本次完整移动消耗减少 2。'],
  ['商队情报','选择未收录的陵寝，查看一条探索提示。'],
  ['山间茶歇','恢复 6 体力并获得 3 烟火。'],
  ['景区摆渡券','乘车时车费减少 5，最低 1。探索费用单独计算。'],
  ['山路向导','本次移动中每个山坡按普通地形计费。'],
  ['出游天气预报','响应并抵消一次山坡的额外体力消耗。'],
  ['光盘行动','村宴结算前使用，额外获得 4 烟火并免除春饼大份的移动惩罚。'],
  ['陵寝文创雪糕','恢复 4 体力并获得 5 烟火。'],
  ['乡间讲古人','知识题前获得提示，答对额外获得 3 文脉。'],
  ['昌平风物明信片','首次完成一种村宴时额外获得 5 烟火，收录该村明信片。'],
];
export const cards = Object.fromEntries([['F',wind],['Y',local]].flatMap(([deck,rows]) =>
  rows.map(([name,description],i) => {
    const id = deck + String(i+1).padStart(2,'0');
    return [id,{id,deck,name,description}];
  })
));
export const negative = ['F16','F17','F18'];
export function shuffle(values,random){
  for(let i=values.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [values[i],values[j]]=[values[j],values[i]];
  }
  return values;
}
export function collect(p,id){
  if(!p.collection.includes(id)) p.collection.push(id);
}
export function initCards(s,random){
  if(!s.decks){
    s.decks={F:shuffle(Object.keys(cards).filter(id=>id.startsWith('F')),random),
      Y:shuffle(Object.keys(cards).filter(id=>id.startsWith('Y')),random)};
    s.discards={F:[],Y:[]};
    for(const p of s.players){
      p.hand=[]; p.collection=[];
      for(let i=0;i<2;i++){
        const index=s.decks.F.findIndex(id=>!negative.includes(id));
        const [id]=s.decks.F.splice(index,1);
        p.hand.push(id); collect(p,id);
      }
    }
  }
  for(const p of s.players){
    p.stats.culture??=0; p.stats.folk??=0; p.buffs??={};
    p.tombs??=[]; p.meals??=[]; p.postcards??=[]; p.turn??=1;
    p.sacredIds??=[];p.claimedAchievements??={};
    if(p.success||(s.choice?.type==='victory'&&p.id===s.currentPlayerId))p.claimedAchievements.tombs13??={claimed:true,legacy:true};
  }
}
export function discard(s,p,id){
  const index=p.hand.indexOf(id);
  if(index<0) throw Error('手牌已变更');
  p.hand.splice(index,1);
  s.discards[cards[id].deck].push(id);
}
export function beginDraw(s,deck,random){
  if(s.choice) throw Error('请先处理当前选择');
  const p=active(s);
  const reveal=!!p.buffs.doubleDraw;
  const count=reveal?2:deck==='Y'?3:1;
  const offered=[];
  for(let i=0;i<count;i++){
    if(!s.decks[deck].length) s.decks[deck]=shuffle(s.discards[deck].splice(0),random);
    if(!s.decks[deck].length) break;
    offered.push(s.decks[deck].shift());
  }
  if(!offered.length){s.cardMessage='牌堆已空';return;}
  delete p.buffs.doubleDraw;
  s.choice={type:'draw',deck,offered,reveal,player:p.id};
}
export function selectDraw(s,index,random){
  const offer=s.choice;
  if(offer?.type!=='draw'||!Number.isInteger(index)||!offer.offered[index]) throw Error('请选择候选卡');
  const [picked]=offer.offered.splice(index,1);
  s.decks[offer.deck].push(...offer.offered);
  if(!offer.reveal && offer.deck==='Y') shuffle(s.decks.Y,random);
  s.choice={type:'receive',id:picked,player:offer.player};
}
export function active(s){return s.players.find(p=>p.id===s.currentPlayerId);}
export function delta(p,stat,n){
  p.stats[stat]=Math.min(stat==='stamina'?80:Infinity,Math.max(0,p.stats[stat]+n));
}
export function receive(s,decision,random){
  const c=s.choice;
  if(c?.type!=='receive') throw Error('没有待领取卡牌');
  const p=active(s), id=c.id;
  if(decision==='discard'){
    s.discards[cards[id].deck].push(id);
  }else if(negative.includes(id)){
    if(decision!=='keep') throw Error('选择无效');
    collect(p,id); s.discards.F.push(id);
    s.choice={type:'negative',id,player:p.id}; return;
  }else{
    if(p.hand.length>=5){
      if(!p.hand.includes(decision)) throw Error('请先选择弃牌');
      discard(s,p,decision);
    }else if(decision!=='keep') throw Error('选择无效');
    collect(p,id); p.hand.push(id);
  }
  s.choice=null;
}
