import { boardNodes } from './boardLayout.js';
import { cards, collect, delta } from './cards.js';
import { nextTravelStep } from './mainMovement.js';

const order = ['长陵','献陵','景陵','裕陵','茂陵','泰陵','康陵','永陵','昭陵','定陵','庆陵','德陵','思陵'];
export const taskTombs = order.map(name => boardNodes.find(node => node.name === name));
export const sacredTasks = [
  {id:'S01',mark:'神',name:'大红门'}, {id:'S02',mark:'碑',name:'石碑亭'},
  {id:'S03',mark:'石',name:'石像生'}, {id:'S04',mark:'纹',name:'龙凤门'},
  {id:'S05',mark:'道',name:'长陵入口'},
];
export const mealTasks = [
  {name:'悼陵监村',meal:'烙糕宴',node:'M21',art:'Y02'},
  {name:'康陵村',meal:'春饼宴',node:'M20',art:'Y01'},
  {name:'上口村',meal:'驴打滚宴',node:'M15',art:'Y09'},
  {name:'仙人洞村',meal:'素食宴',node:'M04',art:'Y05'},
];
export const achievements = [
  {id:'tombs13',name:'十三陵寻踪',description:'收集十三枚陵寝印章',metric:'tombs',target:13,stat:'culture',value:10,reward:'文脉 +10',art:'F20'},
  {id:'sacred5',name:'神道通览',description:'收集五枚神道印记',metric:'sacred',target:5,reward:'完整印记、摆渡券',art:'Y07'},
  {id:'meals3',name:'昌平寻味',description:'完成三种不同村宴',metric:'meals',target:3,stat:'folk',value:10,reward:'烟火 +10',art:'Y05'},
  {id:'meals4',name:'四方烟火',description:'完成全部四种村宴',metric:'meals',target:4,stat:'folk',value:5,reward:'额外烟火 +5',art:'Y09'},
  {id:'wind8',name:'文脉博览',description:'本局获得八种不同风云卡',metric:'wind',target:8,stat:'culture',value:5,reward:'文脉 +5',art:'F06'},
  {id:'local5',name:'乡野拾趣',description:'本局获得五种不同烟火卡',metric:'local',target:5,stat:'folk',value:5,reward:'烟火 +5',art:'Y12'},
  {id:'games3',name:'古建研习者',description:'参加长陵、定陵、昭陵三座小游戏',metric:'games',target:3,stat:'culture',value:5,reward:'文脉 +5',art:'F19'},
];

export function taskProgress(state, player) {
  const tombs = taskTombs.filter(t => player.tombs.includes(t.id)).map(t => t.id);
  const sacred = sacredTasks.filter(t => player.sacredIds?.includes(t.id)).map(t => t.id);
  const meals = mealTasks.filter(t => player.meals.includes(t.name)).map(t => t.name);
  const collection = [...new Set(player.collection)].filter(id => cards[id]);
  const events = [...state.nodeEventHistory, state.pendingNodeEvent].filter(Boolean);
  const games = ['M12','M22','M23'].filter(node => events.some(event => {
    if(event.nodeId!==node)return false;
    if(event.changlingSession?.players?.[player.id])return true;
    if(event.coreSession?.players?.[player.id])return true;
    if(event.minigameResult?.players?.some(p=>p.id===player.id))return true;
    return !!event.minigameResult && event.playerId===player.id;
  }));
  return {tombs:tombs.length,sacred:sacred.length,meals:meals.length,
    wind:collection.filter(id=>id.startsWith('F')).length,
    local:collection.filter(id=>id.startsWith('Y')).length,games:games.length,
    tombIds:tombs,sacredIds:sacred,mealNames:meals,gameIds:games};
}

export function achievementState(achievement, progress, player) {
  if(player.claimedAchievements?.[achievement.id])return '奖励已获得';
  if(progress[achievement.metric]>=achievement.target)return '已完成';
  return progress[achievement.metric]>0?'进行中':'未完成';
}

export function awardAchievement(state, player, id) {
  const task=achievements.find(entry=>entry.id===id);
  if(!task)throw Error('成就不存在');
  player.claimedAchievements??={};
  if(player.claimedAchievements[id])return false;
  if(taskProgress(state,player)[task.metric]<task.target)throw Error('尚未满足成就条件');
  if(task.stat)delta(player,task.stat,task.value);
  else{
    player.completeSacred=true;
    if(player.hand.length<5){player.hand.push('Y06');collect(player,'Y06');}
    else state.choice={type:'receive',id:'Y06',player:player.id};
  }
  player.claimedAchievements[id]={claimed:true};
  return true;
}

export function nextTombTarget(player) {
  const available=taskTombs.filter(tomb=>!player.tombs.includes(tomb.id));
  if(!available.length)return null;
  let node=player.position;
  for(let i=0;i<34;i++){
    const target=available.find(tomb=>tomb.id===node);
    if(target)return target;
    node=nextTravelStep(node).node.id;
  }
  return available[0];
}

export function taskRankings(state) {
  return state.players.map(player=>({player,progress:taskProgress(state,player)}))
    .sort((a,b)=>(b.player.stats.culture+b.player.stats.folk)-(a.player.stats.culture+a.player.stats.folk)
      || b.progress.tombs-a.progress.tombs || b.progress.sacred-a.progress.sacred || b.player.stats.stamina-a.player.stats.stamina)
    .map((entry,index,array)=>{
      const previous=array[index-1];
      const tied=previous&&entry.player.stats.culture+entry.player.stats.folk===previous.player.stats.culture+previous.player.stats.folk
        &&entry.progress.tombs===previous.progress.tombs&&entry.progress.sacred===previous.progress.sacred&&entry.player.stats.stamina===previous.player.stats.stamina;
      entry.rank=tied?previous.rank:index+1;return entry;
    });
}
