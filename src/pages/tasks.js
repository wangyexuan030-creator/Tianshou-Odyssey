import {gameStore} from '../data/gameState.js';
import {active} from '../data/cards.js';
import {taskTombs,sacredTasks,mealTasks,achievements,taskProgress,achievementState,nextTombTarget,taskRankings} from '../data/tasks.js';
import {illustration} from '../components/card-art.js';
import {tombStampArt} from '../components/tomb-stamp.js';
import {sacredMark} from '../components/sacred-art.js';
import {feastArt} from '../components/feast-art.js';
import {feastDefinitions} from '../data/feasts.js';
import {label,pageShell,titledPanel,travelButton} from '../components/travel-ui.js';
import {mountCardPanel} from './card-panel.js';
import './tasks.css';

function progressBar(value,total,name){
  const bar=document.createElement('div');bar.className='task-progress';
  bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',name);
  bar.setAttribute('aria-valuenow',String(Math.min(value,total)));bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(total));
  const fill=document.createElement('span');fill.style.width=`${Math.min(1,value/total)*100}%`;bar.append(fill);return bar;
}

function stamp(tomb,collected,current=false){
  const element=document.createElement('div');element.className=`task-tomb-stamp ${collected?'is-collected':''} ${current?'is-current':''}`;
  element.append(tombStampArt(tomb.id));
  element.append(label('span',tomb.name));element.title=`${tomb.name} · ${collected?'已收录':'未收录'}`;return element;
}

export function mountTasks(container){
  document.title='游历任务册 · 天寿山行记';
  const shell=pageShell(container,'任务',()=>{location.hash='#/map';},'tasks-stage');
  let tab='main',detail=null,message='';
  const modal=document.createElement('dialog');modal.className='cards-detail-dialog task-detail-dialog';container.append(modal);

  function showDetail(type){detail=type;renderDetail();if(!modal.open)modal.showModal();}
  function renderDetail(){
    const state=gameStore.getState(),player=state&&active(state);
    if(!player)return;
    const progress=taskProgress(state,player);
    modal.replaceChildren();
    if(detail==='sacred'){
      modal.append(label('h2','神道寻踪 · 五印探秘'),label('p','在大红门回合起点选择神道，沿 S01—S05 前往长陵。'));
      const list=document.createElement('div');list.className='task-detail-list';
      for(const [index,node] of sacredTasks.entries()){
        const acquired=progress.sacredIds.includes(node.id);
        const row=document.createElement('p');row.style.cssText='display:flex;align-items:center;gap:12px';
        row.append(sacredMark(index,node.mark,acquired),label('span',`${node.name}（${node.id}）　${acquired?'已获印记 · 文脉 +3':'尚未获得印记'}`));list.append(row);
      }
      modal.append(list,label('p','三印阶段额外 +3 文脉，五印阶段再 +6，五印合计 24 文脉。完整印记与摆渡券仅发放一次。'));
      modal.append(label('p',`当前已记录 ${progress.sacred}/5 枚印记。`));
      modal.append(travelButton('查看神道图鉴',()=>{modal.close();location.hash='#/sacred';},true));
    }else{
      modal.append(label('h2','昌平寻味 · 四村宴席'),label('p','沿途进入四个村落，完成宴席后回到原岔口继续行进。'));
      for(const meal of mealTasks){
        const row=document.createElement('section');row.className='task-detail-meal';
        row.append(feastArt(feastDefinitions[meal.name].art,true),label('h3',`${meal.name} · ${meal.meal}`),label('p',`${progress.mealNames.includes(meal.name)?'已完成':'尚未完成'} · 村口 ${meal.node}`));modal.append(row);
      }
      modal.append(label('p','完成三种村宴可获烟火 +10，完成全部四种再获烟火 +5，可在旅途成就中领取。'));
      modal.append(travelButton('查看村宴账单',()=>{modal.close();location.hash='#/feast';},true));
    }
    modal.append(travelButton('返回任务册',()=>modal.close()));
  }

  function achievementRow(task,state,player,progress,compact=false){
    const row=document.createElement('article');row.className=`task-achievement ${compact?'is-compact':''}`;
    const icon=document.createElement('div');icon.className='task-achievement-icon';icon.append(illustration(task.art));
    const copy=document.createElement('div');copy.className='task-achievement-copy';
    const status=achievementState(task,progress,player);
    copy.append(label('h3',task.name),label('p',task.description));
    const number=Math.min(task.target,progress[task.metric]);
    copy.append(progressBar(number,task.target,task.name));
    const meta=document.createElement('div');meta.className='task-achievement-meta';meta.append(label('strong',`${number}/${task.target}`),label('span',task.reward));
    const control=document.createElement('div');control.className='task-achievement-control';
    if(status==='已完成'){
      const claim=travelButton('领取奖励',()=>{
        message='';try{gameStore.claimAchievement(task.id);message=`${task.name} · 奖励已获得`;}catch(error){message=error.message;}render();
      },true);
      claim.disabled=!!state.choice||!!state.pendingRoute||!!state.ended;
      claim.title=claim.disabled?'请先完成当前事件':'';control.append(claim);
    }else control.append(label('span',status,`task-state ${status==='奖励已获得'?'is-rewarded':''}`));
    row.append(icon,copy,meta,control);return row;
  }

  function sideCard(type,progress){
    const sacred=type==='sacred',count=sacred?progress.sacred:progress.meals,total=sacred?5:4;
    const card=document.createElement('button');card.type='button';card.className='task-side-card travel-paper';
    const icon=document.createElement('div');icon.className='task-side-art';icon.append(illustration(sacred?'Y07':'Y02'));
    const copy=document.createElement('div');copy.className='task-side-copy';
    copy.append(label('h3',sacred?'神道五印':'昌平村宴'),label('p',sacred?'五处神道文化挑战':'四种特色村宴体验'),label('strong',`${count}/${total}`),progressBar(count,total,sacred?'神道五印':'昌平村宴'));
    const marks=document.createElement('div');marks.className='task-side-marks';
    for(const [index,entry]of(sacred?sacredTasks:mealTasks).entries()){
      const done=sacred?progress.sacredIds.includes(entry.id):progress.mealNames.includes(entry.name);
      if(sacred)marks.append(sacredMark(index,entry.mark,done));
      else marks.append(label('span',entry.meal.replace('宴',''),done?'is-collected':''));
    }
    card.append(icon,copy,marks,label('small',sacred?'奖励 · 文脉、完整印记、摆渡券':'三宴烟火 +10，四宴额外 +5'));
    card.onclick=()=>showDetail(type);return card;
  }

  function mainPanel(state,player,progress){
    const panel=titledPanel('主线任务','task-main-panel');
    const heading=label('h2','十三陵寻踪','task-main-heading');
    panel.append(heading,label('p',state.players.length===1?'集齐十三枚陵寝印章，完成天寿山文化游历。':'探访十三陵，积累文脉与烟火分。','task-main-description'));
    const body=document.createElement('div');body.className='task-main-body';
    const vignette=document.createElement('div');vignette.className='task-main-vignette';vignette.append(illustration('Y04'));
    const score=document.createElement('div');score.className='task-main-count';score.append(label('strong',String(progress.tombs)),label('span','/ 13'),label('p','陵寝印章收集进度'));
    const stamps=document.createElement('div');stamps.className='task-stamps';
    for(const tomb of taskTombs)stamps.append(stamp(tomb,progress.tombIds.includes(tomb.id),player.position===tomb.id&&!progress.tombIds.includes(tomb.id)));
    body.append(vignette,score,stamps);panel.append(body);
    const target=nextTombTarget(player);
    const next=label('p',target?`建议目标 · 探访${target.name}　｜　首次成功收录可获印章 ×1、文脉 +5`:'十三陵印章已集齐，可继续探索支线与刷分，或返回主棋盘结算。','task-current-goal');
    panel.append(next);
    if(state.players.length>1){
      const rankings=document.createElement('div');rankings.className='task-rankings';
      rankings.append(label('h3','本局积分排名'));
      for(const entry of taskRankings(state)) rankings.append(label('p',`第 ${entry.rank} 名 ${entry.player.id} · ${entry.player.stats.culture+entry.player.stats.folk} 分　文脉 ${entry.player.stats.culture} · 烟火 ${entry.player.stats.folk}`));
      rankings.append(label('small','同分依次比较陵寝印章、神道印记、剩余体力，全部相同则并列。'));panel.append(rankings);
    }
    return panel;
  }

  function render(){
    shell.content.replaceChildren();shell.message.textContent=message;
    const state=gameStore.getState(),player=state&&active(state);
    const nav=document.createElement('nav');nav.className='task-navigation';
    for(const [id,name] of [['main','主线任务'],['side','支线任务'],['achievements','旅途成就']]){
      const button=travelButton(name,()=>{tab=id;render();},tab===id);button.setAttribute('aria-pressed',String(tab===id));nav.append(button);
    }
    const pages=document.createElement('div');pages.className=`task-pages task-tab-${tab}`;
    shell.content.append(nav,pages);
    if(!player){pages.append(label('p','开始游历后，可在这里查看任务和收集进度。'),travelButton('开始游历',()=>{location.hash='#/character-select';}));return;}
    const progress=taskProgress(state,player);
    if(tab==='main'){
      pages.append(mainPanel(state,player,progress));
      const bottom=document.createElement('div');bottom.className='task-overview-bottom';
      const side=titledPanel('支线任务','task-overview-side');side.append(sideCard('sacred',progress),sideCard('meals',progress));
      const overview=titledPanel('旅途成就','task-overview-achievements');
      for(const achievement of achievements.slice(0,4))overview.append(achievementRow(achievement,state,player,progress,true));
      overview.append(travelButton('查看全部成就',()=>{tab='achievements';render();}));bottom.append(side,overview);pages.append(bottom);
    }else if(tab==='side'){
      const side=titledPanel('支线探索','task-side-page');side.append(sideCard('sacred',progress),sideCard('meals',progress));pages.append(side);
      pages.append(label('p','点击任务卡查看路线、节点与已完成记录。','task-section-note'));
    }else{
      const list=titledPanel('旅途成就','task-all-achievements');
      for(const achievement of achievements)list.append(achievementRow(achievement,state,player,progress));pages.append(list);
    }
    if(modal.open)renderDetail();
  }
  const unsubscribe=gameStore.subscribe(render);render();
  const cleanupEvents=mountCardPanel(container);
  return ()=>{unsubscribe();cleanupEvents();modal.close();modal.remove();shell.destroy();};
}
