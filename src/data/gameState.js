import {active,beginDraw,delta,discard,initCards} from './cards.js';
import {fare,play,quiz,setSteps,settleChoice,tombs,villages} from './cardPlay.js';
import { nodeEvents } from './nodeEvents.js';
export const GAME_STORAGE_KEY='tianshou-game-v1';
import {rankChanglingPlayers} from './changlingSession.js';
import {getNodeFunction} from './nodeFunctions.js';
import {shuttleDestinations} from './shuttle.js';
import {createVillageRoute} from './routeChoices.js';
import {tombKnowledge,tombQuestion} from './tombKnowledge.js';
import {awardAchievement} from './tasks.js';
import {sacredNodes,createSacredVisit,sacredCorrect,sacredAnswer} from './sacredChallenges.js';
import {feastDefinitions} from './feasts.js';
import {coreGames,createCoreSession,coreAction,tickCore,rankCore,migrateCoreAssembly} from './coreGames.js';
import {updateJourneyLifecycle,finishSingleJourney} from './journeyEnd.js';
export function createGameStore({storage,random=Math.random,now=Date.now,id=()=>crypto.randomUUID()}={}) {
  let state=null;
  const listeners=new Set();
  let persistenceError='';
  const snapshot=()=>state?structuredClone(state):null;
  const commit=()=>{updateJourneyLifecycle(state,now());try{storage?.setItem(GAME_STORAGE_KEY,JSON.stringify(state));persistenceError='';}catch{persistenceError='本地保存失败，请勿刷新页面';}listeners.forEach(fn=>fn(snapshot()));};
  try { const saved=JSON.parse(storage?.getItem(GAME_STORAGE_KEY)||'null');
    if(saved?.version===1&&Array.isArray(saved.players)&&saved.players.length&&Array.isArray(saved.diceRollHistory)&&saved.players.some(p=>p.id===saved.currentPlayerId)&&saved.diceRollHistory.every(r=>Number.isInteger(r.value)&&r.value>=1&&r.value<=6&&['rolling','waiting_move','moving','completed'].includes(r.status))) {
      const pending=saved.pendingMove;
      const record=pending&&saved.diceRollHistory.find(r=>r.id===pending.rollId&&r.playerId===pending.playerId);
      if(!pending||(record&&record.status!=='completed'&&Number.isInteger(pending.remainingSteps)&&pending.remainingSteps>0&&pending.remainingSteps<=(record.finalSteps??record.value))) {
        state=saved; initCards(state,random);
        state.pendingNodeEvent ??= null;state.nodeEventHistory ??= [];
        state.feastHistory??=[];
        if(!state.pendingFeast&&['meal','mealReward'].includes(state.choice?.type)&&feastDefinitions[state.choice.village]){
          const definition=feastDefinitions[state.choice.village],player=active(state);
          state.pendingFeast={id:id(),playerId:player.id,village:definition.name,nodeId:player.position,rollId:state.pendingMove?.rollId||state.pendingNodeEvent?.rollId,
            stage:state.choice.type==='meal'?'entry':'result',option:definition.default};
          if(state.choice.type==='mealReward')state.pendingFeast.reward=structuredClone(state.choice);
        }
        state.players.forEach(p=>{p.stats ??= {stamina:80,culture:null,folk:null};p.stats.stamina ??= 80;});
        const event=state.pendingNodeEvent,owner=state.players.find(p=>p.id===event?.playerId);
        if(event&&sacredNodes[event.nodeId]&&!event.sacred&&!state.choice&&owner&&!owner.sacredIds.includes(event.nodeId)){
          event.sacred=createSacredVisit(event.nodeId,random,now());
          state.choice={type:'sacred',node:event.nodeId,eventId:event.id};
          if(owner.buffs.sacredHint){state.choice.hint='hint';delete owner.buffs.sacredHint;}
        }
        // A refresh skips only the presentation; never reroll or consume steps.
        if(record?.status==='rolling')record.status='waiting_move';
        commit();
      }
    }
  } catch { /* Invalid saves are not used. */ }
  const requireState=()=>{if(!state)throw new Error('尚未初始化对局');if(state.ended)throw Error('本局已结束，请新开一局');};
  const pendingRecord=rollId=>{requireState();const r=state.diceRollHistory.find(r=>r.id===rollId);if(!r||state.pendingMove?.rollId!==rollId)throw new Error('掷骰记录不是当前待移动记录');return r;};
  const sacredEvent=eventId=>{
    requireState();const event=state.pendingNodeEvent;
    if(!event||event.id!==eventId||!event.sacred||event.playerId!==state.currentPlayerId||active(state).position!==event.nodeId)throw Error('本次神道探索已失效');
    return event;
  };
  const settleCore=event=>{
    const session=event.coreSession;
    if(!session||event.minigameResult?.status==='completed'||Object.values(session.players).some(p=>p.status==='playing'))return;
    const results=rankCore(session);
    for(const result of results){result.cultureReward=result.rankReward+result.hostReward+result.exploreReward;delta(state.players.find(p=>p.id===result.id),'culture',result.cultureReward);}
    state.coreGamesPlayed??={};state.coreGamesPlayed[event.nodeId]=true;
    event.minigameResult={game:coreGames[event.nodeId].id,sessionId:event.id,status:'completed',practice:session.practice,players:results,settledAt:now()};
    event.after={...state.players.find(p=>p.id===event.playerId).stats};
  };
  const api={
    getState:snapshot,
    decideMainCompletion(decision){
      requireState();if(state.players.length!==1||state.journeyPhase!=='main-complete'||!['end','continue'].includes(decision))throw Error('当前没有待处理的主线完成选择');
      state.mainCompletion.decision=decision;state.mainCompletion.decidedAt=now();
      if(decision==='end')finishSingleJourney(state,'main-complete',now());
      else state.journeyPhase='running';
      commit();return snapshot();
    },
    startCoreGame(eventId){
      requireState();const event=state.pendingNodeEvent;
      if(!event||event.id!==eventId||!coreGames[event.nodeId]||!event.explorationStarted||event.playerId!==state.currentPlayerId||state.choice||state.pendingRoute)throw Error('当前没有合法的三陵探索');
      if(event.coreSession){if(migrateCoreAssembly(event.coreSession))commit();return snapshot();}
      const played=state.coreGamesPlayed?.[event.nodeId]||state.nodeEventHistory.some(e=>e.nodeId===event.nodeId&&e.minigameResult?.status==='completed');
      event.coreSession=createCoreSession(event.nodeId,event,state.players,now(),!!played);
      if(event.changlingSession){
        const old=event.changlingSession;event.coreSession.startedAt=old.startedAt;event.coreSession.deadline=old.deadline;
        for(const [playerId,progress]of Object.entries(old.players))if(event.coreSession.players[playerId])Object.assign(event.coreSession.players[playerId],structuredClone(progress),{assemblyVersion:0});
      }
      migrateCoreAssembly(event.coreSession);
      tickCore(event.coreSession,now());settleCore(event);commit();return snapshot();
    },
    actCoreGame(eventId,playerId,action,payload={}){
      requireState();const event=state.pendingNodeEvent;
      if(!event||event.id!==eventId||!event.coreSession||event.playerId!==state.currentPlayerId)throw Error('探索已失效');
      if(event.minigameResult?.status==='completed')return false;
      const result=coreAction(event.coreSession,playerId,action,payload,now());settleCore(event);commit();return result;
    },
    tickCoreGame(eventId){
      const event=state?.pendingNodeEvent;if(!event||event.id!==eventId||!event.coreSession||event.minigameResult?.status==='completed')return;
      const statuses=JSON.stringify(Object.values(event.coreSession.players).map(p=>p.status));
      tickCore(event.coreSession,now());if(statuses!==JSON.stringify(Object.values(event.coreSession.players).map(p=>p.status))){settleCore(event);commit();}
    },
    claimCoreStamp(eventId){
      const event=state?.pendingNodeEvent,player=state&&active(state);
      if(!event||event.id!==eventId||event.playerId!==player.id||event.minigameResult?.status!=='completed'||event.coreSession?.players[player.id]?.status!=='success')throw Error('尚未满足本陵收集条件');
      if(!player.tombs.includes(event.nodeId))player.tombs.push(event.nodeId);
      event.stampClaimed=true;commit();return snapshot();
    },
    selectFeastOption(feastId,option){
      requireState();const feast=state.pendingFeast,definition=feastDefinitions[feast?.village];
      if(!feast||feast.id!==feastId||feast.stage!=='entry'||feast.playerId!==state.currentPlayerId||state.choice?.type!=='meal')throw Error('本次入席选择已失效');
      if(!definition.options.some(o=>o.id===option))throw Error('请选择本村份量或套餐');
      feast.option=option;commit();
    },
    enterFeast(feastId,attempt=false){
      requireState();const feast=state.pendingFeast;
      if(!feast||feast.id!==feastId||feast.playerId!==state.currentPlayerId||active(state).position!==feast.nodeId)throw Error('本次入村已失效');
      if(feast.stage!=='entry')return snapshot();
      if(state.choice?.type!=='meal'||state.choice.village!==feast.village)throw Error('请先处理当前事件');
      settleChoice(state,attempt?'try':feast.option,random);
      if(state.choice?.type==='mealReward'){
        feast.stage='result';feast.reward=structuredClone(state.choice);
      }else{feast.stage='unavailable';feast.message='满席尝试已结束，体力 −5，本次未完成宴席。';}
      commit();return snapshot();
    },
    claimFeast(feastId){
      requireState();const feast=state.pendingFeast,player=active(state);
      if(!feast||feast.id!==feastId||feast.playerId!==player.id||player.position!==feast.nodeId)throw Error('本次宴席已失效');
      if(feast.stage==='claimed')return snapshot();
      if(feast.stage!=='result'||state.choice?.type!=='mealReward'||state.choice.village!==feast.village)throw Error('当前没有待领取的宴席奖励');
      const before={...player.stats},reward=structuredClone(state.choice);
      settleChoice(state,'settle',random);
      Object.assign(feast,{stage:'claimed',reward,before,after:{...player.stats},claimedAt:now(),
        actual:{stamina:player.stats.stamina-before.stamina,folk:player.stats.folk-before.folk,culture:player.stats.culture-before.culture}});
      state.feastHistory??=[];state.feastHistory.push(structuredClone(feast));
      commit();return snapshot();
    },
    leaveFeast(feastId){
      requireState();const feast=state.pendingFeast;
      if(!feast)return snapshot();
      if(feast.id!==feastId||feast.playerId!==state.currentPlayerId)throw Error('本次宴席已失效');
      if(feast.stage==='entry'&&state.choice?.type==='meal')state.choice=null;
      else if(!['claimed','unavailable'].includes(feast.stage)||state.choice)throw Error('请先领取奖励并处理抽卡');
      state.pendingFeast=null;commit();return snapshot();
    },
    selectSacredAnswer(eventId,answer){
      const event=sacredEvent(eventId),visit=event.sacred,node=sacredNodes[event.nodeId];
      if(visit.stage!=='question'||state.choice?.type!=='sacred')throw Error('本题已提交');
      if(now()>=visit.deadline)return api.submitSacred(eventId);
      if(!visit.options.includes(answer))throw Error('请选择本题选项');
      if(node.type==='single'||node.type==='find')visit.selected=[answer];
      else if(visit.selected.includes(answer))visit.selected=visit.selected.filter(id=>id!==answer);
      else visit.selected.push(answer);
      commit();return snapshot();
    },
    resetSacredAnswer(eventId){
      const event=sacredEvent(eventId);if(event.sacred.stage!=='question')throw Error('本题已提交');
      if(now()>=event.sacred.deadline)return api.submitSacred(eventId);
      event.sacred.selected=[];commit();
    },
    submitSacred(eventId,{skip=false}={}){
      const event=sacredEvent(eventId),visit=event.sacred,player=active(state);
      if(visit.stage==='result')return snapshot();
      const choice=state.choice;
      if(choice?.type!=='sacred'||choice.eventId!==event.id)throw Error('请先处理当前选择');
      const expired=now()>=visit.deadline;
      if(!skip&&!expired&&!visit.selected.length)throw Error('请先选择答案');
      visit.correct=!skip&&!expired&&sacredCorrect(event.nodeId,visit);
      visit.outcome=expired?'timeout':skip?'skipped':visit.correct?'correct':'wrong';
      visit.stage='result';visit.submittedAt=now();visit.reward=0;
      event.before={...player.stats};state.choice=null;
      if(visit.correct&&!player.sacredIds.includes(event.nodeId)){
        player.sacredIds.push(event.nodeId);visit.reward=3+(choice.bonus||0);
        player.sacredMilestones??={};
        const count=Object.keys(sacredNodes).filter(id=>player.sacredIds.includes(id)).length;
        if(count>=3&&!player.sacredMilestones.three){visit.reward+=3;visit.milestone=3;player.sacredMilestones.three=true;}
        if(count===5&&!player.sacredMilestones.five){visit.reward+=6;visit.milestone=(visit.milestone||0)+6;player.sacredMilestones.five=true;}
        delta(player,'culture',visit.reward);
        if(count===5)awardAchievement(state,player,'sacred5');
      }
      event.effects={stamina:0,culture:visit.reward,folk:0};event.effectsApplied=true;event.after={...player.stats};
      commit();return snapshot();
    },
    claimAchievement(achievementId){
      requireState();
      if(state.pendingFeast||state.choice||state.pendingRoute||state.ended)throw Error('请先处理当前事件');
      awardAchievement(state,active(state),achievementId);commit();return snapshot();
    },
    startTombVisit(eventId){
      requireState();
      const event=state.pendingNodeEvent;
      const knowledge=tombKnowledge[event?.nodeId];
      if(!event||event.id!==eventId||!knowledge||state.pendingRoute)throw Error('当前没有合法的普通陵墓探索');
      const player=active(state);
      if(event.playerId!==player.id)throw Error('当前行动玩家已变更');
      if(event.tombQuiz)return snapshot();
      if(state.choice&&!(state.choice.type==='quiz'&&state.choice.node===event.nodeId))throw Error('请先处理当前事件');
      if(player.tombs.includes(event.nodeId)){
        event.revisit=true;event.tombQuiz={stage:'read',claimed:true};state.choice=null;
      }else{
        if(!event.explorationStarted){
          if(player.stats.stamina<2)throw Error('探索需要 2 体力');
          event.before={...player.stats};delta(player,'stamina',-2);
          event.effects={stamina:-2,culture:0,folk:0};event.effectsApplied=true;event.explorationStarted=true;
        }
        const question=knowledge.questions[Math.floor(random()*knowledge.questions.length)];
        event.tombQuiz={questionId:question.id,stage:'question',selected:null};
        state.choice={type:'quiz',node:event.nodeId,questionId:question.id,correct:question.answer,options:question.options.map(option=>option.id)};
      }
      event.after={...player.stats};commit();return snapshot();
    },
    selectTombAnswer(eventId,answer){
      const event=state?.pendingNodeEvent,visit=event?.tombQuiz;
      const question=tombQuestion(event?.nodeId,visit?.questionId);
      if(!event||event.id!==eventId||visit?.stage!=='question'||!question?.options.some(option=>option.id===answer))throw Error('当前题目或选项已失效');
      visit.selected=answer;commit();
    },
    claimTombStamp(eventId){
      const event=state?.pendingNodeEvent,visit=event?.tombQuiz,player=state&&active(state);
      if(!event||event.id!==eventId||visit?.stage!=='result'||!visit.correct||state.choice||event.playerId!==player.id)throw Error('本次尚未达成收录条件');
      if(visit.claimed)return snapshot();
      if(!player.tombs.includes(event.nodeId)){
        player.tombs.push(event.nodeId);delta(player,'culture',5+(visit.bonus||0));
        event.effects.culture=5+(visit.bonus||0);
      }
      visit.claimed=true;event.after={...player.stats};commit();return snapshot();
    },
    requestGateRoute(){
      requireState();
      const player=active(state);
      if(state.pendingRoute) return false;
      if(player.position!=='M01'||player.gateChoice?.turn===player.turn||!api.canRoll()) return false;
      state.pendingRoute={id:`${state.id}:${player.id}:${player.turn}:gate`,type:'gate',playerId:player.id,nodeId:'M01',selected:null,dismissed:false};
      commit();return true;
    },
    selectRoute(routeId,option){
      requireState();
      const route=state.pendingRoute;
      if(!route||route.id!==routeId||state.choice)throw Error('路线选择已失效');
      const allowed=route.type==='gate'?['sacred','main']:['village','main'];
      if(!allowed.includes(option))throw Error('无效路线');
      if(option==='sacred'&&active(state).stats.stamina<5)throw Error('体力不足，无法进入神道');
      route.selected=option;commit();
    },
    dismissRoute(){
      if(!state?.pendingRoute||state.choice)return;
      state.pendingRoute.selected=null;state.pendingRoute.dismissed=true;commit();
    },
    reopenRoute(){
      if(!state?.pendingRoute||state.choice)return;
      state.pendingRoute.dismissed=false;commit();
    },
    confirmRoute(routeId){
      requireState();
      const route=state.pendingRoute;
      if(!route||route.id!==routeId||state.choice||!route.selected)throw Error('请先选择路线');
      const player=active(state);
      if(player.id!==route.playerId||player.position!==route.nodeId)throw Error('岔口位置已变更');
      if(route.type==='gate'){
        if(state.pendingMove||state.pendingNodeEvent)throw Error('请先结束当前行动');
        if(route.selected==='sacred'){
          if(player.stats.stamina<5)throw Error('体力不足，无法进入神道');
          delta(player,'stamina',-5);
        }
        player.gateChoice={turn:player.turn,route:route.selected};
      }else if(route.selected==='village'){
        state.choice={type:'meal',village:route.village};
        state.pendingFeast={id:id(),playerId:player.id,village:route.village,nodeId:route.nodeId,rollId:state.pendingMove?.rollId||state.pendingNodeEvent?.rollId,
          stage:'entry',option:feastDefinitions[route.village].default};
      }
      state.pendingRoute=null;commit();
    },
    useCard(card,arg='use'){
      requireState();
      if(state.pendingRoute)throw Error('请先选择路线');
      if(state.choice?.type==='sacred'&&now()>=state.pendingNodeEvent?.sacred?.deadline){api.submitSacred(state.pendingNodeEvent.id);throw Error('本次探索已超时');}
      // Apply the card and any paid transport together, or restore the original state.
      const previous=snapshot();
      try{
        const result=play(state,card,arg,random);
        if(state.choice?.type==='sacred'&&state.choice.hint==='remove'){
          const event=state.pendingNodeEvent,answer=sacredAnswer(event.nodeId,event.sacred);
          const removed=sacredNodes[event.nodeId].options.find(o=>!answer.includes(o.id))?.id;
          event.sacred.selected=event.sacred.selected.filter(id=>id!==removed);
        }
        if(result?.shuttle) return api.travelByShuttle(state.pendingNodeEvent.id,result.shuttle,true);
        commit();return snapshot();
      }catch(error){state=previous;throw error;}
    },
    discardCard(card){
      requireState();if(state.pendingRoute||state.choice||state.ended)throw Error('请先处理当前选择');
      discard(state,active(state),card);commit();
    },
    chooseCardAction(value){
      requireState();if(state.choice?.type==='sacred')throw Error('请在神道页面提交答案');
      if(state.choice?.type==='victory')return api.decideMainCompletion(value);
      if(state.pendingFeast&&state.choice?.type==='meal'){
        if(value==='skip')return api.leaveFeast(state.pendingFeast.id);
        if(value==='try')return api.enterFeast(state.pendingFeast.id,true);
        api.selectFeastOption(state.pendingFeast.id,value);return api.enterFeast(state.pendingFeast.id);
      }
      if(state.pendingFeast&&state.choice?.type==='mealReward'){
        if(value!=='settle')throw Error('请选择收下奖励');
        return api.claimFeast(state.pendingFeast.id);
      }
      settleChoice(state,value,random);
      if(!state.choice && state.queuedMeal){state.choice=state.queuedMeal;delete state.queuedMeal;}
      commit();
    },
    drawAtNode(eventId){
      if(state?.pendingRoute)throw Error('请先选择路线');
      const e=state?.pendingNodeEvent,kind=getNodeFunction(e?.nodeId)?.kind;
      if(!e||e.id!==eventId||e.drawn||state.choice||!['mingEvent','loudspeaker'].includes(kind))throw Error('本次无法抽卡');
      beginDraw(state,kind==='mingEvent'?'F':'Y',random);e.drawn=true;commit();
    },
    visitBroadcast(eventId){
      const event=state?.pendingNodeEvent;
      if(!event||event.id!==eventId||getNodeFunction(event.nodeId)?.kind!=='loudspeaker')throw Error('当前不是村口大喇叭落点');
      if(!event.broadcastVisited){event.broadcastVisited=true;commit();}
    },
    finishJourney(){
      if(!state||state.pendingFeast||state.pendingRoute||!active(state).success||state.players.length!==1||state.pendingMove||state.pendingNodeEvent||state.choice)throw Error('当前无法结束游历');
      finishSingleJourney(state,'main-complete',now());commit();
    },
    travelByShuttle(eventId,destination,voucher=false){requireState();const e=state.pendingNodeEvent;if(state.pendingRoute||state.choice||!e||e.id!==eventId||getNodeFunction(e.nodeId)?.kind!=='shuttle'||state.pendingMove||!shuttleDestinations.some(d=>d.id===destination))throw new Error('无效的摆渡目的地或当前事件');const player=state.players.find(p=>p.id===e.playerId);const price=voucher?1:fare(e.nodeId,destination);if(player.stats.stamina<price+(player.tombs.includes(destination)?0:2))throw Error('体力不足以支付车费与探索费');delta(player,'stamina',-price);state.nodeEventHistory.push({...e,choice:'travel',price,destination,completedAt:now()});player.position=destination;state.pendingNodeEvent={id:id(),rollId:e.rollId,playerId:e.playerId,nodeId:destination,arrivedAt:now(),step:e.step,arrival:'shuttle',fromNodeId:e.nodeId};commit();return snapshot();},
    saveChanglingSession(eventId,session){requireState();const e=state.pendingNodeEvent;if(!e||e.id!==eventId||e.nodeId!=='M12'||!e.explorationStarted)throw new Error('探索事件已失效');if(e.minigameResult?.status==='completed')return;e.changlingSession=structuredClone(session);commit();},
    settleChanglingSession(eventId){requireState();const e=state.pendingNodeEvent;if(!e||e.id!==eventId)throw new Error('探索事件已失效');if(e.minigameResult?.status==='completed')return structuredClone(e.minigameResult);const s=e.changlingSession;if(!s||s.hostId!==e.playerId||state.players.some(p=>!s.players[p.id]||s.players[p.id].status==='playing'))throw new Error('请等待所有玩家结束');const results=rankChanglingPlayers(s);for(const r of results){const p=state.players.find(p=>p.id===r.id);if(!p)throw new Error('玩家不存在');r.cultureReward=r.rankReward+r.hostReward+r.exploreReward;p.stats.culture=(p.stats.culture??0)+r.cultureReward;}e.minigameResult={game:'changling',sessionId:eventId,status:'completed',players:results,settledAt:now()};e.after={...state.players.find(p=>p.id===e.playerId).stats};commit();return structuredClone(e.minigameResult);},
    recordMinigameResult(eventId,result){requireState();const e=state.pendingNodeEvent;if(!e||e.id!==eventId||!e.explorationStarted||e.nodeId!=='M12')throw new Error('探索事件已失效');if(e.minigameResult)return structuredClone(e.minigameResult);if(result.sessionId!==eventId||result.game!=='changling'||!['success','failed'].includes(result.status))throw new Error('无效小游戏结算');e.minigameResult=structuredClone(result);commit();return structuredClone(e.minigameResult);},
    exploreNode(eventId){requireState();const e=state.pendingNodeEvent;if(state.pendingRoute||state.choice||!e||e.id!==eventId||!tombs.some(n=>n.id===e.nodeId))throw new Error('落点已失效');if(tombKnowledge[e.nodeId]){api.startTombVisit(eventId);return structuredClone(state.pendingNodeEvent);}if(e.explorationStarted)return structuredClone(e);const p=state.players.find(p=>p.id===e.playerId);if(p.tombs.includes(e.nodeId)){e.revisit=true;commit();return structuredClone(e);}if(p.stats.stamina<2)throw new Error('体力不足，无法探索');e.before={...p.stats};p.stats.stamina-=2;if(!coreGames[e.nodeId]){p.tombs.push(e.nodeId);if(e.nodeId!=='M12')delta(p,'culture',5);}if(nodeEvents[e.nodeId].variant==='unconfigured-tomb')quiz(state,e.nodeId);e.after={...p.stats};e.effects={stamina:-2,culture:0,folk:0};e.effectsApplied=true;e.explorationStarted=true;commit();return structuredClone(e);},
    getPersistenceError:()=>persistenceError,
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
    newGame(selection){state={version:1,id:id(),journeyHistory:structuredClone(state?.journeyHistory||[]),round:1,currentPlayerId:'P1',players:selection.characterIds.slice(0,selection.playerCount).map((characterId,i)=>({id:`P${i+1}`,characterId,position:'M01',stats:{stamina:80,culture:null,folk:null}})),diceRollHistory:[],pendingMove:null,pendingNodeEvent:null,nodeEventHistory:[]};if(!state.players.length)throw new Error('请选择玩家');initCards(state,random);commit();return snapshot();},
    canRoll(playerId=state?.currentPlayerId){return !!state&&state.journeyPhase!=='main-complete'&&!state.exhaustionPending&&!state.pendingFeast&&!state.pendingRoute&&!state.choice&&!state.ended&&playerId===state.currentPlayerId&&!state.pendingMove&&!state.pendingNodeEvent&&!state.diceRollHistory.some(r=>r.status!=='completed');},
    roll(playerId=state?.currentPlayerId){
      requireState();
      if(!api.canRoll(playerId))throw new Error('请先完成当前掷骰或剩余移动');
      const value=Math.floor(random()*6)+1;
      if(!Number.isInteger(value)||value<1||value>6)throw new Error('随机结果无效');
      const player=active(state);
      let route='main';
      if(player.position.startsWith('S'))route='sacred';
      else if(player.position==='M01'&&player.gateChoice?.turn===player.turn)route=player.gateChoice.route;
      const record={id:id(),round:state.round,playerId,value,rolledAt:now(),status:'rolling',movedSteps:0,route};
      state.diceRollHistory.push(record);
      state.pendingMove={rollId:record.id,playerId,remainingSteps:value};
      const buffs=player.buffs;
      record.stepModifier=(buffs.stepPlus||0)-(buffs.shortStep||0);
      delete buffs.stepPlus;delete buffs.shortStep;
      setSteps(state,value);commit();return structuredClone(record);
    },
    finishAnimation(rollId){const r=pendingRecord(rollId);if(r.status==='rolling'){r.status='waiting_move';commit();}return structuredClone(r);},
    startMovement(rollId){if(state.pendingFeast||state.pendingRoute||state.choice)throw Error('请先处理卡牌与村宴');const r=pendingRecord(rollId);if(!['waiting_move','moving'].includes(r.status))throw new Error('骰子仍在动画中');if(r.status!=='moving'){
        const b=active(state).buffs;
        r.discount=(b.discount||0)+(b.mealSteps?2:0)+Math.max(0,-(b.mealCost||0));
        r.surcharge=Math.max(0,b.mealCost||0);r.guide=!!b.guide;
        if(b.mealSteps)b.mealSteps--;
        delete b.discount;delete b.mealCost;delete b.guide;
      }
      r.status='moving';commit();return {rollId:r.id,playerId:r.playerId,value:r.value,remainingSteps:state.pendingMove.remainingSteps,position:state.players.find(p=>p.id===r.playerId).position};},
    reportMovementStep(rollId,nodeId,{openNodeEvent=false,visitVillage=false}={}){const r=pendingRecord(rollId);if(state.pendingFeast||state.pendingRoute||state.choice||state.pendingNodeEvent)throw new Error('请先处理当前落点');if(r.status!=='moving'||typeof nodeId!=='string'||!nodeId)throw new Error('移动状态或节点无效');const player=state.players.find(p=>p.id===r.playerId);if(player.position===nodeId)throw new Error('落点未改变，不能重复消耗步数');const before={...player.stats};
      const slope=getNodeFunction(nodeId)?.kind==='uphill';
      const weather=slope&&!r.guide&&player.hand.includes('Y08')&&(r.discount||0)<2+(r.surcharge||0);
      const cost=1+Number(slope&&!r.guide&&!weather)+(r.surcharge||0);
      const reduction=Math.min(cost,r.discount||0);
      r.discount=(r.discount||0)-reduction;r.surcharge=0;
      delta(player,'stamina',reduction-cost);
      if(weather)state.choice={type:'slope',player:player.id};
      if(nodeId==='M01'&&(player.returns||0)<2){player.returns=(player.returns||0)+1;delta(player,'stamina',15);}
      if(state.players.length===1&&player.stats.stamina<=0){
        player.position=nodeId;state.pendingMove.remainingSteps--;r.movedSteps++;state.choice=null;
        commit();return structuredClone(r);
      }
      if(visitVillage&&villages[nodeId]&&!player.meals.includes(villages[nodeId])){
        state.pendingRoute=createVillageRoute(state,nodeId,rollId);
      }
      player.position=nodeId;state.pendingMove.remainingSteps--;r.movedSteps++;
      const sacred=!!sacredNodes[nodeId]&&!player.sacredIds.includes(nodeId);
      if(openNodeEvent||sacred)state.pendingNodeEvent={id:id(),rollId,playerId:r.playerId,nodeId,arrivedAt:now(),step:r.movedSteps};
      if(sacred){
        const event=state.pendingNodeEvent;event.sacred=createSacredVisit(nodeId,random,now());
        state.choice={type:'sacred',node:nodeId,eventId:event.id};
        if(player.buffs.sacredHint){state.choice.hint='hint';delete player.buffs.sacredHint;}
      }
      if(state.pendingNodeEvent&&nodeEvents[nodeId]?.automatic){const event=state.pendingNodeEvent;event.before=before;event.effects={stamina:player.stats.stamina-before.stamina,culture:0,folk:0};event.after={...player.stats};event.effectsApplied=true;}if(state.pendingMove.remainingSteps===0){r.status='completed';state.pendingMove=null;}commit();return structuredClone(r);},
    setPlayerStats(playerId,values){requireState();const p=state.players.find(p=>p.id===playerId);if(!p)throw new Error('玩家不存在');const next={...p.stats};for(const key of ['stamina','culture','folk'])if(key in values){if(!Number.isFinite(values[key]))throw new Error('属性必须为数字');next[key]=values[key];}p.stats=next;commit();},
    resolveNodeEvent(eventId,{choice='skip',effects={}}={}){
      requireState();const event=state.pendingNodeEvent;if(state.pendingFeast||state.pendingRoute||state.choice||!event||event.id!==eventId)throw new Error('落点事件已处理或不存在');
      if(event.sacred?.stage==='question')throw Error('请先完成或跳过本次神道探索');
      if(event.coreSession&&event.minigameResult?.status!=='completed')throw Error('请先完成或放弃挑战，等待所有参与者结束');
      if(event.coreSession?.players[event.playerId]?.status==='success'&&!state.players.find(p=>p.id===event.playerId).tombs.includes(event.nodeId))throw Error('请先确认收录本陵印章');
      if(event.changlingSession&&event.minigameResult?.status!=='completed')throw new Error('请等待小游戏所有玩家结束');
      if(!['complete','skip'].includes(choice))throw new Error('无效选择');
      const p=state.players.find(p=>p.id===event.playerId),before={...p.stats},after={...p.stats},applied={};
      if(event.effectsApplied){choice='complete';Object.assign(applied,event.effects);}if(choice==='complete'&&!event.effectsApplied)for(const key of ['stamina','culture','folk']){const delta=effects[key]??0;if(!Number.isFinite(delta))throw new Error('属性变化必须为数字');if(delta!==0&&p.stats[key]===null)throw new Error('请先配置玩家初始属性');if(delta!==0)after[key]+=delta;applied[key]=delta;}
      p.stats=after;state.nodeEventHistory.push({...event,choice,effects:applied,before:event.before||before,after:event.after||after,completedAt:now()});state.pendingNodeEvent=null;
      // Pass the turn only after the final landing has been resolved.
      const roll=state.diceRollHistory.find(r=>r.id===event.rollId);
      if(!state.pendingMove&&roll?.status==='completed'){
        p.usedCard=false;if(p.buffs.reservation<=p.turn)delete p.buffs.reservation;p.turn++;
        const index=state.players.findIndex(player=>player.id===event.playerId);
        state.currentPlayerId=state.players[(index+1)%state.players.length].id;
        if(index===state.players.length-1)state.round++;
      }
      commit();return snapshot();
    },
    setTurn(playerId,round){requireState();if(state.pendingFeast||state.pendingRoute||state.choice||state.pendingMove||state.pendingNodeEvent)throw new Error('移动或落点事件未完成，不能切换回合');if(!state.players.some(p=>p.id===playerId)||!Number.isInteger(round)||round<1)throw new Error('玩家或回合无效');state.currentPlayerId=playerId;state.round=round;commit();},
  };
  return api;
}
let local;
try{local=globalThis.localStorage;}catch{/* In-memory fallback. */}
export const gameStore=createGameStore({storage:local});
export const startMovement=rollId=>gameStore.startMovement(rollId);
export const reportMovementStep=(rollId,nodeId)=>gameStore.reportMovementStep(rollId,nodeId);

