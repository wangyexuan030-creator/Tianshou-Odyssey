import {changlingTargets as targets,changlingPieces as pieces} from './changlingPuzzle.js';
export function rankChanglingPlayers(state){
 return Object.values(state.players).map(p=>({...structuredClone(p),elapsedMs:p.completedAt===null?60000:Math.max(0,p.completedAt-state.startedAt)})).sort((a,b)=>b.score-a.score||a.elapsedMs-b.elapsedMs||Number(b.id===state.hostId)-Number(a.id===state.hostId)).map((p,i)=>({...p,rank:i+1,rankReward:i===0?10:5,hostReward:p.id===state.hostId&&p.status==='success'?15:0,exploreReward:p.id===state.hostId&&p.status==='success'?5:0}));
}
export function createChanglingSession({sessionId,hostId,playerIds,saved,now=()=>Date.now(),onChange=()=>{},onResult=()=>{},authorizeCard=()=>false}){
 const start=now();
 let state=saved?.version===2&&saved.sessionId===sessionId?structuredClone(saved):{version:2,sessionId,hostId,startedAt:start,deadline:start+60000,players:Object.fromEntries(playerIds.map(id=>[id,{id,placements:{},score:0,errors:0,hints:id===hostId?1:0,hintTarget:null,cardUses:[],status:'playing',completedAt:null,finishedAt:null}]))};
 const snapshot=()=>structuredClone(state);
 const publish=()=>{onChange(snapshot());if(Object.values(state.players).every(p=>p.status!=='playing'))onResult({game:'changling',sessionId,hostId,status:'completed',players:rankChanglingPlayers(state)});};
 const tick=()=>{let changed=false;if(now()>=state.deadline)for(const p of Object.values(state.players))if(p.status==='playing'){p.status='failed';p.finishedAt=state.deadline;changed=true;}if(changed)publish();return snapshot();};
 const active=id=>{tick();return state.players[id]?.status==='playing'?state.players[id]:null;};
 const api={
  getState:snapshot,tick,
  player(id){tick();const p=state.players[id];return {...structuredClone(p),remaining:Math.max(0,Math.ceil((state.deadline-now())/1000)),allDone:Object.values(state.players).every(p=>p.status!=='playing'),leaderboard:rankChanglingPlayers(state),progress:Object.values(state.players).map(p=>({id:p.id,score:p.score,count:Object.keys(p.placements).length,status:p.status})),hostId:state.hostId};},
  place(id,piece,targetId){const p=active(id);if(!p||!pieces.some(v=>v.id===piece)||Object.values(p.placements).includes(piece))return false;const t=targets.find(t=>t.id===targetId);if(!t||t.piece!==piece||p.placements[t.id]){p.errors++;p.score-=2;publish();return false;}p.placements[t.id]=piece;p.score+=10;if(p.hintTarget===t.id)p.hintTarget=null;if(Object.keys(p.placements).length===targets.length&&p.completedAt===null){p.score+=20;p.completedAt=now();}publish();return true;},
  reset(id){const p=active(id);if(!p)return false;p.hintTarget=null;publish();return true;},
  hint(id){const p=active(id);if(!p||!p.hints)return null;const t=targets.find(t=>!p.placements[t.id]);if(!t)return null;p.hints--;p.hintTarget=t.id;publish();return t;},
  grantCardHint(id,cardUseId){const p=active(id);if(!p||p.cardUses.length||!authorizeCard(id,cardUseId))return false;p.cardUses.push(cardUseId);p.hints++;publish();return true;},
  submit(id){const p=active(id);if(!p||!targets.every(t=>p.placements[t.id]===t.piece))return false;p.status='success';p.finishedAt=now();publish();return true;},
  abandon(id){const p=active(id);if(!p)return false;p.status='abandoned';p.finishedAt=now();publish();return true;},
 };
 publish();tick();return api;
}
