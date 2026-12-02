import {gameStore} from '../data/gameState.js';
import {active} from '../data/cards.js';
import {coreGames,coreCount} from '../data/coreGames.js';
import {coreArt,changlingSceneArt} from '../components/core-game-art.js';
import {coreGameReviews} from '../data/coreGameReviews.js';
import {tombStampArt} from '../components/tomb-stamp.js';
import {pageShell,label,travelButton} from '../components/travel-ui.js';
import './core-games.css';
export function mountCoreGamePage(container,event){
 const definition=coreGames[event.nodeId];if(!definition){location.hash='#/map';return;}
 let message='',selected=null,browsing=null,participant=event.playerId,drag=null,rendering=false,sceneObserver=null;
 try{gameStore.startCoreGame(event.id);}catch(error){message=error.message;}
 const shell=pageShell(container,`${definition.name} · ${definition.title}`,()=>finish(),'core-stage');
 function art(piece){if(piece.art)return coreArt(piece.art);const img=document.createElement('img');img.src=piece.image;img.alt='';img.draggable=false;return img;}
 function act(action,payload={}){message='';try{if(!gameStore.actCoreGame(event.id,participant,action,payload))message=action==='inspect'?'先把灯光移到文物附近。':action==='submit'&&event.nodeId==='M12'?'还有构件未装对，已标出需要调整的位置。当前组装已保留。':action==='place'?'请选择安装槽与有效构件。':'当前操作未生效，请检查完成条件。';}catch(error){message=error.message;}render();}
 function finish(){try{gameStore.resolveNodeEvent(event.id,{choice:'complete'});location.hash='#/map';}catch(error){message=error.message;render();}}
 function section(parent,title,text){parent.append(label('h2',title,'core-heading'),label('p',text,'core-copy'));}
 function button(text,fn,primary=false){return travelButton(text,fn,primary);}
 function render(){
  if(rendering)return;rendering=true;
  try{
   const state=gameStore.getState(),current=state?.pendingNodeEvent;if(current?.id!==event.id){location.hash='#/map';return;}
   const session=current.coreSession;if(!session){shell.message.textContent=message;return;}
   const progress=session.players[participant]||session.players[event.playerId],player=active(state),view=coreGames[browsing||event.nodeId];
   sceneObserver?.disconnect();shell.content.replaceChildren();shell.message.textContent=message;shell.stage.querySelector('h1').textContent=`${view.name} · ${browsing?'陵寝回顾':view.title}`;
   shell.stage.querySelector('.cards-return').hidden=!current.minigameResult||progress.status==='playing';
   const layout=document.createElement('div');layout.className='core-layout';
   const nav=document.createElement('nav');nav.className='core-navigation';
   for(const[id,entry]of Object.entries(coreGames)){
    const known=player.tombs.includes(id),control=button(entry.name,()=>{browsing=id===event.nodeId?null:id;render();},id===(browsing||event.nodeId));control.classList.add('core-nav-button');control.disabled=id!==event.nodeId&&!known;
    if(known){const stamp=label('span','','core-nav-stamp');stamp.append(tombStampArt(id));control.append(stamp);}else control.append(label('small',id===event.nodeId?'探索中':'未收录'));nav.append(control);
   }
   nav.append(label('p',`当前行动 ${player.id}\n体力 ${player.stats.stamina}/80\n文脉 ${player.stats.culture}\n烟火 ${player.stats.folk}`,'core-resource'));
   if(session.practice)nav.append(label('p','补收录挑战\n不重复发名次奖励','core-caption'));
   const main=document.createElement('section');main.className='core-main';const scene=document.createElement('div');scene.className='core-scene';
   const freeAssembly=event.nodeId==='M12',longView=view.id==='changling';let canvas=scene;
   if(longView){canvas=label('div','','core-changling-canvas');scene.append(canvas);canvas.append(changlingSceneArt(!browsing&&progress.status==='success'));}
   else scene.append(coreArt(view.scene));
   if(!browsing&&definition.targets)for(const target of definition.targets){
    if(freeAssembly&&progress.status==='success')continue;
    const piece=definition.pieces.find(p=>p.id===target.piece),placed=progress.placements[target.id],installed=definition.pieces.find(p=>p.id===placed),control=document.createElement('button');control.type='button';control.dataset.target=target.id;
    control.className=`core-slot ${placed?'is-placed':''} ${progress.hintTarget===target.id?'is-hint':''} ${progress.invalidTargets?.includes(target.id)?'is-invalid':''} ${piece.image?'has-shape':''}`;
    control.style.cssText=`left:${target.x/10}%;top:${target.y/6}%;width:${target.w/10}%;height:${target.h/6}%`;
    control.setAttribute('aria-label',`目标 ${target.id}${placed?'，已完成':''}`);
    if(piece.image)control.style.setProperty('--piece-mask',`url("${piece.image}")`);
    control.append(installed?art(installed):label('span',progress.hintTarget===target.id?piece.name:'?'));control.disabled=progress.status!=='playing'||!!placed&&!freeAssembly;
    if(freeAssembly&&installed){control.dataset.piece=installed.id;control.dataset.sourceTarget=target.id;control.classList.toggle('is-selected',selected===installed.id);}
    control.onclick=()=>{if(selected){const chosen=selected;selected=null;act('place',{target:target.id,piece:chosen});}else if(freeAssembly&&installed){selected=installed.id;render();}else{message='请先选择下方构件，再点目标。';render();}};canvas.append(control);
   }
   if(!browsing&&definition.relics){
    for(const relic of definition.relics){const control=document.createElement('button');control.type='button';control.className=`core-relic ${progress.relics[relic.id]?.protected?'is-recorded':''} ${progress.hintTarget===relic.id?'is-hint':''}`;control.style.left=`${relic.x/10}%`;control.style.top=`${relic.y/6}%`;control.append(coreArt(relic.art));control.setAttribute('aria-label','观察文物');control.disabled=progress.status!=='playing';control.onclick=()=>act('inspect',{id:relic.id});scene.append(control);}
    const light=document.createElementNS('http://www.w3.org/2000/svg','svg'),radius=participant===session.hostId?225:180,maskId=`core-light-${participant}`;
    light.setAttribute('class','core-darkness');light.setAttribute('viewBox','0 0 1000 600');light.setAttribute('preserveAspectRatio','none');light.setAttribute('aria-hidden','true');
    light.innerHTML=`<defs><radialGradient id="${maskId}-edge"><stop offset="80%" stop-color="black"/><stop offset="100%" stop-color="white"/></radialGradient><mask id="${maskId}"><rect width="1000" height="600" fill="white"/><circle cx="${progress.light.x}" cy="${progress.light.y}" r="${radius}" fill="url(#${maskId}-edge)"/></mask></defs><rect width="1000" height="600" fill="#080707" opacity=".91" mask="url(#${maskId})"/>`;scene.append(light);
    const pad=document.createElement('nav');pad.className='core-direction-pad';for(const[name,x,y]of[['↑',0,-55],['←',-55,0],['↓',0,55],['→',55,0]]){const b=document.createElement('button');b.type='button';b.textContent=name;b.disabled=progress.status!=='playing';b.onclick=()=>act('move',{x,y});pad.append(b);}scene.append(pad);
   }
   main.append(scene);const tray=label('div','','core-tray');tray.setAttribute('aria-label','候选构件区，可将已安装构件拖回此处');
   if(!browsing)for(const piece of definition.pieces||definition.relics){
    const control=document.createElement('button');control.type='button';control.className='core-piece';const done=definition.pieces?Object.values(progress.placements).includes(piece.id):!!progress.relics[piece.id]?.protected;
    control.classList.toggle('is-used',done);control.classList.toggle('is-selected',selected===piece.id);control.append(art(piece),label('span',definition.pieces?piece.name:done?piece.name:'待记录'));control.disabled=progress.status!=='playing'||done&&!freeAssembly;
    if(definition.pieces){control.dataset.piece=piece.id;control.onclick=()=>{selected=piece.id;render();};}else control.onclick=()=>act('inspect',{id:piece.id});tray.append(control);
   }else tray.append(label('p','教学示意。返回本次挑战后，原进度与截止时间保持不变。','core-copy'));main.append(tray);
   const info=document.createElement('aside');info.className='core-info travel-paper';const clock=label('p','','core-clock');clock.setAttribute('role','timer');info.append(clock,label('strong',`${participant} · ${participant===session.hostId?'东道主':'共同挑战'}\n局内分 ${progress.score}　${freeAssembly&&progress.status==='playing'?'已安装':'完成'} ${coreCount(session,progress)}/${definition.targets?.length||3}`,'core-progress'));
   if(Object.keys(session.players).length>1){const tabs=label('nav','','core-player-tabs');for(const id of Object.keys(session.players))tabs.append(button(`${id} ${session.players[id].status==='playing'?'操作中':'已结束'}`,()=>{participant=id;selected=null;render();}));info.append(tabs);}
   section(info,'游戏说明',view.instruction);section(info,`${view.name}简介`,view.intro);info.append(label('small','教学插画与简化布局，不作为考古实物影像或工程图。','core-caption'));
   const actions=label('nav','','core-actions');
   if(browsing)actions.append(button('返回本次挑战',()=>{browsing=null;render();},true));
   else if(progress.status==='playing'){
    if(definition.targets)actions.append(button(freeAssembly?'重新组装':'重置未锁定项',()=>{selected=null;act('reset');}));
    if(freeAssembly){const remove=button('取下所选',()=>{const target=Object.keys(progress.placements).find(id=>progress.placements[id]===selected);selected=null;act('remove',{target});});remove.disabled=!Object.values(progress.placements).includes(selected);actions.append(remove);}
    const hint=button(`提示（${progress.hints}）`,()=>act('hint'));hint.disabled=!progress.hints;actions.append(hint,button('放弃挑战',()=>act('abandon')));
    const submit=button(freeAssembly?'提交拼接':definition.targets?'提交完成':'结束观察并结算',()=>act('submit'),true);submit.disabled=freeAssembly?!coreCount(session,progress):definition.targets?coreCount(session,progress)!==definition.targets.length:!definition.relics.every(r=>progress.relics[r.id]?.protectionDone);actions.append(submit);
   }
   layout.append(nav,main,info,actions);shell.content.append(layout);
   if(longView){const fit=()=>{const width=Math.min(scene.clientWidth,scene.clientHeight*1420/805);canvas.style.width=`${width}px`;canvas.style.height=`${width*805/1420}px`;};sceneObserver=new ResizeObserver(fit);sceneObserver.observe(scene);fit();}
   if(!browsing&&progress.status!=='playing')result(layout,state,current,session,progress);
   if(!browsing&&progress.observing&&progress.status==='playing')relicDialog(layout,progress);updateClock();
  }finally{rendering=false;}
 }
 function modal(parent){const overlay=label('section','','core-overlay'),box=label('section','','core-dialog travel-paper');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');overlay.append(box);parent.append(overlay);return box;}
 function relicDialog(parent,progress){
  const relic=definition.relics.find(r=>r.id===progress.observing),record=progress.relics[relic.id],box=modal(parent),preview=label('div','','core-relic-preview');preview.append(coreArt(relic.art));box.append(preview);
  if(!record?.identified){box.append(label('h2','这件文物的名称是？'));for(const item of definition.relics)box.append(button(item.name,()=>act('identify',{answer:item.id})));}
  else if(!record.protectionDone){box.append(label('h2',relic.name),label('p','观察到文物后，应该怎样处理？'));for(const[id,text]of[['record','记录位置，请专业人员保护'],['touch','用手擦拭后继续观察'],['take','带走文物作为收藏']])box.append(button(text,()=>act('protect',{answer:id})));}
  else box.append(label('h2',record.protected?'记录与保护完成':'本次保护选择未通过'),label('p','先观察、记录，由专业人员采取措施。避免触碰、擦洗或带走；每件保护选择只结算一次。'));
  if(message)box.append(label('p',message,'core-warning'));box.append(button('返回地宫',()=>act('close')));
 }
 function result(parent,state,current,session,progress){
  const box=modal(parent),data=current.minigameResult;box.classList.add('core-result');box.append(label('h2',data?'本次探索结算':'本次挑战已结束 · 等待同伴'));
  review(box,progress);
  if(data){
   for(const row of data.players)box.append(label('p',`${row.id}　第 ${row.rank} 名　局内 ${row.score} 分\n文脉 +${row.cultureReward??0}（名次 ${row.rankReward??0}、东道主 ${row.hostReward??0}、探索 ${row.exploreReward??0}）`));
   const host=state.players.find(p=>p.id===event.playerId),success=session.players[event.playerId]?.status==='success',collected=host.tombs.includes(event.nodeId);
   if(collected){const stamp=label('div','','core-result-stamp');stamp.append(tombStampArt(event.nodeId));box.append(stamp,label('p',`${definition.name}印章已收录`));}
   else if(success)box.append(button('收录本陵印章',()=>{try{gameStore.claimCoreStamp(event.id);}catch(error){message=error.message;}render();},true));
   else box.append(label('p','本次未达成印章收集条件。以后合法到访可补收录，不重复发正式名次奖。'));
   const back=button('返回地图',finish,true);back.disabled=success&&!collected;box.append(back);
  }else{for(const p of Object.values(session.players))box.append(label('p',`${p.id}：${coreCount(session,p)} 项，${p.score} 分，${p.status==='playing'?'操作中':'已结束'}`));for(const p of Object.values(session.players).filter(p=>p.status==='playing'))box.append(button(`切换到 ${p.id}`,()=>{participant=p.id;render();}));}
  if(message)box.append(label('p',message,'core-warning'));
 }
 function review(box,progress){
  if(event.nodeId==='M12'){
   box.classList.add('core-result-with-art');box.append(label('h3',progress.status==='success'?'拼接完成 · 修复成果':'完整拼接参考'));
   const image=label('div','','core-completed-picture');image.append(changlingSceneArt(true));box.append(image);
  }else if(event.nodeId==='M22'){
   const row=label('div','','core-review-relics');for(const relic of definition.relics){const entry=label('div','','core-review-relic');entry.append(coreArt(relic.art),label('span',relic.name));row.append(entry);}box.append(row);
  }else{
   box.classList.add('core-result-with-art');const picture=label('div','','core-correct-layout');picture.append(coreArt(definition.scene));
   for(const target of definition.targets){const building=label('div','','core-review-building');building.style.cssText=`left:${target.x/10}%;top:${target.y/6}%;width:${target.w/10}%;height:${target.h/6}%`;building.append(art(definition.pieces.find(p=>p.id===target.piece)));picture.append(building);}box.append(label('h3','正确布局回顾'),picture);
  }
  section(box,'游历知识',definition.intro);const reading=label('section','','core-review-reading');
  for(const [title,text]of coreGameReviews[event.nodeId])reading.append(label('h3',title),label('p',text));box.append(reading);
 }
 function updateClock(){const s=gameStore.getState()?.pendingNodeEvent?.coreSession;if(!s)return;const seconds=Math.max(0,Math.ceil((s.deadline-Date.now())/1000)),clock=shell.content.querySelector('.core-clock');if(clock)clock.textContent=`倒计时 ${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}
 function keydown(e){if(browsing||definition.targets||shell.content.querySelector('.core-overlay'))return;const dirs={w:[0,-55],ArrowUp:[0,-55],s:[0,55],ArrowDown:[0,55],a:[-55,0],ArrowLeft:[-55,0],d:[55,0],ArrowRight:[55,0]},v=dirs[e.key]||dirs[e.key.toLowerCase()];if(v){e.preventDefault();act('move',{x:v[0],y:v[1]});}}
 function down(e){const control=e.target.closest('[data-piece]');if(!control||control.disabled||e.button!==0)return;if(control.dataset.sourceTarget&&selected&&selected!==control.dataset.piece)return;selected=control.dataset.piece;const ghost=label('div','','core-drag-ghost');ghost.append(art(definition.pieces.find(p=>p.id===selected)));document.body.append(ghost);drag={piece:selected,from:control.dataset.sourceTarget,ghost,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY};move(e);e.preventDefault();}
 function move(e){if(drag&&drag.pointerId===e.pointerId){drag.ghost.style.left=`${e.clientX}px`;drag.ghost.style.top=`${e.clientY}px`;}}
 function up(e){if(!drag||drag.pointerId!==e.pointerId)return;const element=document.elementFromPoint(e.clientX,e.clientY),target=element?.closest('[data-target]'),piece=drag.piece,from=drag.from,moved=Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>6;drag.ghost.remove();drag=null;if(target&&!target.disabled&&(!from||moved)){selected=null;act('place',{piece,target:target.dataset.target});}else if(from&&moved&&element?.closest('.core-tray')){selected=null;act('remove',{target:from});}else render();}
 function cancel(){drag?.ghost.remove();drag=null;}
 const unsubscribe=gameStore.subscribe(render);render();window.addEventListener('keydown',keydown);shell.content.addEventListener('pointerdown',down);window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',cancel);
 const timer=setInterval(()=>{gameStore.tickCoreGame(event.id);updateClock();},250);
 return()=>{clearInterval(timer);unsubscribe();sceneObserver?.disconnect();cancel();window.removeEventListener('keydown',keydown);shell.content.removeEventListener('pointerdown',down);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',cancel);shell.destroy();};
}
