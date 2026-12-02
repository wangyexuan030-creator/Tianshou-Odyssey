import {gameStore} from '../data/gameState.js';
import {taskProgress,taskTombs,sacredTasks} from '../data/tasks.js';
import {boardNodes} from '../data/boardLayout.js';
import {cards} from '../data/cards.js';
import {illustration} from '../components/card-art.js';
import {tombStampArt} from '../components/tomb-stamp.js';
import {label,pageShell,titledPanel,travelButton} from '../components/travel-ui.js';
import './journey-end.css';

export function mountJourneyEnd(container,{completion=false}={}){
 let records=false,message='';
 const shell=pageShell(container,completion?'主线探索完成':'游历结算',()=>{location.hash='#/';},'journey-end-stage');
 shell.stage.querySelector('.cards-return').hidden=completion;
 function act(fn){message='';try{fn();}catch(error){message=error.message;}render();}
 function decide(value){act(()=>{gameStore.decideMainCompletion(value);location.hash=value==='end'?'#/settlement':'#/map';});}
 function render(){
  const state=gameStore.getState(),result=state?.journeyResult||state?.journeyHistory?.at(-1);
  if(completion&&state?.journeyPhase!=='main-complete'){location.hash=state?.ended?'#/settlement':'#/map';return;}
  const player=completion?state.players[0]:result?.player;
  shell.content.replaceChildren();shell.message.textContent=message;
  if(!player){shell.content.append(label('p','还没有本局结算记录。'),travelButton('返回地图',()=>{location.hash='#/map';}));return;}
  const progress=completion?taskProgress(state,player):result.progress;
  const exhausted=result?.reason==='exhausted';
  shell.stage.querySelector('h1').textContent=completion?'恭喜完成主线探索':exhausted?'体力耗尽':'游历结算';
  document.title=`${completion?'主线探索完成':exhausted?'体力耗尽':'游历结算'} · 天寿山行记`;
  const paper=document.createElement('section');paper.className='journey-ending-paper travel-paper';
  const headline=label('header','','journey-ending-headline');
  headline.append(label('h2',completion?'十三陵寻踪 · 主线已完成':exhausted?'旅途至此，暂且歇息':'本次游历圆满结束'));
  headline.append(label('p',completion?'十三枚陵墓印章已集齐！你可以结束本局，或继续探索神道、体验村宴、积累分数。':result.mainCompleted?'已完成十三陵主线探索，成果与本次积分均已保留。':'本次行程已经结束，足迹与收获都记录在册。'));paper.append(headline);
  const body=label('div','','journey-ending-body');
  const scene=label('section','','journey-ending-picture');scene.append(illustration('Y04'),label('p',completion?'十三陵印章集齐':'山水有相逢，下一程再出发'));body.append(scene);
  const stats=titledPanel(completion?'本局收获':'本局成绩','journey-ending-stats');
  for(const[name,value]of[['文脉分',player.stats.culture],['烟火分',player.stats.folk],['总分',completion?player.stats.culture+player.stats.folk:result.total],['陵墓印章',`${progress.tombs} / 13`],['神道印记',`${progress.sacred} / 5`],['村宴体验',`${progress.meals} / 4`],['剩余体力',`${player.stats.stamina} / 80`]]){
   const row=label('div','','journey-ending-stat');row.append(label('span',name),label('strong',String(value)));stats.append(row);
  }body.append(stats);
  const collection=titledPanel(completion?'十三陵印章':'本次称号','journey-ending-collection');
  if(!completion)collection.append(label('h3',result.title,'journey-ending-title'),label('p',`第 ${result.round} 回合结束\n${result.mainCompleted?'主线已完成':'主线尚未完成'}`,'journey-ending-note'));
  const stamps=label('div','','journey-ending-stamps');
  for(const tomb of taskTombs){const done=progress.tombIds.includes(tomb.id),stamp=label('div','',`journey-ending-stamp ${done?'is-collected':''}`);stamp.title=`${tomb.name} · ${done?'已收录':'未收录'}`;stamp.append(tombStampArt(tomb.id),label('span',tomb.name));stamps.append(stamp);}collection.append(stamps);body.append(collection);paper.append(body);
  const actions=label('nav','','journey-ending-actions');
  if(completion){
   actions.append(travelButton('结束本局并结算',()=>decide('end')),travelButton('继续探索至体力耗尽',()=>decide('continue'),true));
   paper.append(label('p','选择继续后保留本局全部进度；主线祝贺不会重复弹出。','journey-ending-footnote'));
  }else{
   actions.append(travelButton(records?'收起本局记录':'查看本局记录',()=>{records=!records;render();}));
   if(state?.ended)actions.append(travelButton('新开一局',()=>{location.hash='#/character-select';},true));
   else actions.append(travelButton('返回当前游历',()=>{location.hash='#/map';},true));
   actions.append(travelButton('返回首页',()=>{location.hash='#/';}));
  }
  paper.append(actions);shell.content.append(paper);
  if(records&&!completion){
   const modal=document.createElement('dialog');modal.className='journey-record-dialog';modal.setAttribute('aria-label','本局游历记录');
   const scroll=label('div','','journey-record-content');scroll.append(label('h2','本局游历记录'));
   const tombNames=taskTombs.filter(t=>progress.tombIds.includes(t.id)).map(t=>t.name);
   for(const [name,text]of[['收录陵墓',tombNames.join('、')||'暂无'],['神道印记',sacredTasks.filter(t=>progress.sacredIds.includes(t.id)).map(t=>t.name).join('、')||'暂无'],['村宴足迹',player.meals.join('、')||'暂无'],['曾获得卡牌',[...new Set(player.collection)].map(id=>cards[id]?.name).filter(Boolean).join('、')||'暂无']])scroll.append(label('h3',name),label('p',text));
   scroll.append(label('h3','探索与事件'));
   const list=document.createElement('ol');for(const entry of result.records){const name=boardNodes.find(n=>n.id===entry.nodeId)?.name||entry.nodeId;list.append(label('li',`${name} · ${entry.explorationStarted?'探索结束':entry.choice==='travel'?'乘坐摆渡':entry.choice==='exhausted'?'体力耗尽结束':entry.choice==='skip'?'继续赶路':'完成事件'}`));}scroll.append(list);
   for(const feast of result.feasts||[])scroll.append(label('p',`${feast.village} · 体力实际 +${feast.actual?.stamina||0}、烟火 +${feast.actual?.folk||0}`));
   modal.append(scroll,travelButton('返回成绩',()=>{records=false;modal.close();render();}));modal.addEventListener('cancel',e=>{e.preventDefault();records=false;modal.close();render();});shell.content.append(modal);modal.showModal();
  }
 }
 const unsubscribe=gameStore.subscribe(render);render();return()=>{unsubscribe();shell.content.querySelector('dialog')?.close();shell.destroy();};
}
