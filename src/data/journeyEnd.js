import {awardAchievement,taskProgress} from './tasks.js';

export function journeyTitle(progress){
 if(progress.tombs===13)return progress.sacred===5?'天寿探陵使':'十三陵寻踪者';
 if(progress.tombs>=8&&progress.sacred>=3)return '神道行旅家';
 return '半程行旅者';
}
function mainComplete(state,now){
 const player=state.players[0];
 if(taskProgress(state,player).tombs!==13)return;
 const legacyContinued=!!player.success&&!state.mainCompletion&&state.choice?.type!=='victory';
 player.success=true;awardAchievement(state,player,'tombs13');
 state.mainCompletion??={playerId:player.id,completedAt:now,decision:legacyContinued?'continue':null};
}
export function finishSingleJourney(state,reason,now){
 if(state.journeyResult)return state.journeyResult;
 const player=state.players[0];mainComplete(state,now);
 if(state.pendingMove){const roll=state.diceRollHistory.find(r=>r.id===state.pendingMove.rollId);if(roll){roll.status='completed';roll.cancelledSteps=state.pendingMove.remainingSteps;}state.pendingMove=null;}
 if(state.pendingNodeEvent){state.nodeEventHistory.push({...state.pendingNodeEvent,choice:'exhausted',completedAt:now});state.pendingNodeEvent=null;}
 state.choice=null;state.pendingRoute=null;state.pendingFeast=null;delete state.queuedMeal;
 const progress=taskProgress(state,player);
 const result={id:state.id,reason,endedAt:now,round:state.diceRollHistory.at(-1)?.round||state.round,
  mainCompleted:progress.tombs===13,title:journeyTitle(progress),player:structuredClone(player),progress,
  total:player.stats.culture+player.stats.folk,records:structuredClone(state.nodeEventHistory),feasts:structuredClone(state.feastHistory||[])};
 state.ended=true;state.journeyPhase='ended';state.journeyResult=result;
 state.journeyHistory=[...(state.journeyHistory||[]).filter(r=>r.id!==result.id),structuredClone(result)].slice(-10);
 return result;
}
export function updateJourneyLifecycle(state,now){
 if(!state||state.players.length!==1)return;
 const player=state.players[0],legacyVictory=state.choice?.type==='victory';
 mainComplete(state,now);
 if(legacyVictory)state.choice=null;
 if(state.ended){finishSingleJourney(state,state.exhaustionPending||player.stats.stamina<=0?'exhausted':'main-complete',now);return;}
 if(player.stats.stamina<=0)state.exhaustionPending??={playerId:player.id,at:now};
 if(state.exhaustionPending){
  if(state.pendingMove){const roll=state.diceRollHistory.find(r=>r.id===state.pendingMove.rollId);if(roll){roll.status='completed';roll.cancelledSteps=state.pendingMove.remainingSteps;}state.pendingMove=null;}
  state.pendingRoute=null;
  const event=state.pendingNodeEvent;
  const started=event&&(event.explorationStarted||event.sacred||event.tombQuiz);
  if(!state.choice&&!state.pendingFeast&&!started)finishSingleJourney(state,'exhausted',now);
  return;
 }
 const safe=!state.pendingMove&&!state.pendingNodeEvent&&!state.pendingFeast&&!state.pendingRoute&&!state.choice;
 state.journeyPhase=state.mainCompletion&&!state.mainCompletion.decision&&safe?'main-complete':'running';
}
