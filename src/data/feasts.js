export const feastDefinitions={
  '康陵村':{id:'V02',node:'M20',name:'康陵村',meal:'正德春饼宴',art:0,
    intro:'薄薄的春饼卷入配菜，一桌春味也是村庄待客的心意。关于正德与春饼宴的故事属于地方传说，在游戏中作为乡土文化记忆呈现。',
    review:'春饼讲究薄饼与配菜搭配。小份、标准份和大份带来不同的补给与赶路取舍。',default:'regular',
    options:[{id:'small',name:'小份',hp:10,folk:6,note:'下次移动总消耗 −4'},{id:'regular',name:'标准份',hp:20,folk:10,note:'均衡补给'},{id:'large',name:'大份',hp:30,folk:15,note:'下次移动总消耗 +4'}]},
  '上口村':{id:'V01',node:'M15',name:'上口村',meal:'驴打滚宴',art:1,
    intro:'糯米团包入豆沙，再裹上黄豆面，切开便露出层层卷纹。来到村中，坐下尝一盘软糯香甜的驴打滚。',
    review:'黄豆面的香气、糯米的软糯与豆沙的甜味，共同构成这道点心的特色。制作过程作为饮食知识展示，无需逐步点击。',default:'eat',
    options:[{id:'eat',name:'驴打滚宴',hp:16,folk:10,note:'接下来两次独立移动，各减 2 总体力消耗'}]},
  '悼陵监村':{id:'V03',node:'M21',name:'悼陵监村',meal:'烙糕宴',art:2,
    intro:'金黄烙糕盛上桌，杂粮香气伴着村院里的热闹。入席时自动掷一次宴席骰，看看今天能尝到怎样的丰盛款待。',
    review:'烙糕以杂粮饮食为主题，酥香的外皮与柔软的内里相互映衬。宴席骰是游戏化设计，与地图骰点相互独立。',default:'roll',
    options:[{id:'roll',name:'开席随缘',hp:8,folk:5,note:'1—2：体力 +8、烟火 +5；3—4：+16、+10；5—6：+22、+15，并抽风云卡'}]},
  '仙人洞村':{id:'V04',node:'M04',name:'仙人洞村',meal:'素食宴',art:3,
    intro:'豆腐、面筋、菌菇与时蔬汇成一桌清爽素宴。选择一份完整套餐即可入席，不必逐个挑选三种食材。',
    review:'不同食材组成不同口味的素食套餐。提示与恢复加成均是游戏效果，不代表现实营养功效。',default:'013',
    options:[{id:'013',name:'清香豆蔬',hp:19,folk:12,note:'豆腐、面筋、时蔬 · 本次多恢复 5 体力'},
      {id:'234',name:'山野菌蔬',hp:14,folk:12,note:'香菇、时蔬、根茎菜 · 一次后续神道提示'},
      {id:'024',name:'田园素味',hp:14,folk:12,note:'豆腐、香菇、根茎菜 · 下一张恢复类卡额外恢复 4'}]},
};
export function springSeats(state,player){
  const capacity=state.players.length>=3?2:1;
  const used=state.players.filter(p=>p.meals.includes('康陵村')).length;
  const reserved=state.players.filter(p=>!p.meals.includes('康陵村')&&p.buffs.reservation>=p.turn).length;
  const own=!!(player.buffs.reservation>=player.turn&&!player.meals.includes('康陵村'));
  const pending=state.pendingFeast;
  const locked=pending?.village==='康陵村'&&pending.stage==='result'&&!state.players.find(p=>p.id===pending.playerId)?.buffs.reservation?1:0;
  return {capacity,used,reserved,own,free:Math.max(0,capacity-used-reserved-locked)};
}
export function springSeatOpen(state,player){const seats=springSeats(state,player);return !player.meals.includes('康陵村')&&(seats.own||seats.free>0);}
