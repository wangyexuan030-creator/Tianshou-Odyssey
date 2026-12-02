import {changlingPieces,changlingTargets} from './changlingPuzzle.js';
export const coreGames={
 M12:{id:'changling',name:'长陵',title:'榫卯寻踪',seconds:150,scene:6,
  intro:'长陵为明成祖朱棣与徐皇后的合葬陵。此处用教学插画观察传统木构的组合。',
  instruction:'自由组装：构件可放入任意安装槽，拖动换位、替换或取下。点击“提交拼接”后统一判断，正确后展示完整效果。',
  pieces:changlingPieces,
  targets:changlingTargets.map(t=>({...t,x:t.x/1420*1000,y:t.y/805*600,w:t.w/1420*1000,h:t.h/805*600}))},
 M22:{id:'dingling',name:'定陵',title:'地宫寻珍',seconds:270,scene:1,
  intro:'定陵为明神宗朱翊钧与皇后的陵寝。这里观察文物、识别名称，并学习记录与保护。图像为教学插画。',
  instruction:'方向键 / WASD 或方向按钮移动灯光。照亮文物后点选，完成名称识别与保护选择。',
  relics:[{id:'crown',name:'金翼善冠',art:2,x:730,y:200},{id:'robe',name:'黄缂丝十二章福寿如意衮服',art:3,x:290,y:370},{id:'vase',name:'青花梅瓶',art:4,x:750,y:470}]},
 M23:{id:'zhaoling',name:'昭陵',title:'礼制排布',seconds:180,scene:5,
  intro:'昭陵为明穆宗朱载坖与皇后的陵寝。按入口、殿宇、明楼与宝城的关系认识中轴布局。此图是简化教学示意。',
  instruction:'把四座建筑拖入对应位置，或先选建筑再点目标。入口在下方，向上依次排列。',
  pieces:[{id:'gate',name:'祾恩门',art:7},{id:'hall',name:'祾恩殿',art:8},{id:'tower',name:'明楼',art:9},{id:'enclosure',name:'宝城',art:10}],
  targets:[{id:'gate',piece:'gate',x:380,y:440,w:240,h:135},{id:'hall',piece:'hall',x:380,y:300,w:240,h:135},{id:'tower',piece:'tower',x:405,y:175,w:190,h:120},{id:'enclosure',piece:'enclosure',x:400,y:40,w:200,h:125}]}
};
export function createCoreSession(node,event,players,now,practice=false){
 const definition=coreGames[node],ids=practice?[event.playerId]:players.map(p=>p.id);
 return {version:1,node,sessionId:event.id,hostId:event.playerId,startedAt:now,deadline:now+definition.seconds*1000,practice,
  players:Object.fromEntries(ids.map(id=>[id,{id,status:'playing',placements:{},relics:{},score:0,errors:0,hints:id===event.playerId?1:0,hintTarget:null,light:{x:500,y:300},observing:null,completedAt:null,finishedAt:null,assemblyVersion:2}]))};
}
export function migrateCoreAssembly(session){
 if(session.node!=='M12')return false;let changed=false;
 for(const p of Object.values(session.players))if(p.assemblyVersion!==2){
  if(p.status==='playing'){p.score-=Object.keys(p.placements).length*10+(p.completedAt!==null?20:0);p.completedAt=null;}
  p.assemblyVersion=2;changed=true;
 }
 return changed;
}
export function coreCount(session,player){return session.node==='M22'?Object.values(player.relics).filter(r=>r.identified&&r.protected).length:Object.keys(player.placements).length;}
export function tickCore(session,now){for(const p of Object.values(session.players))if(p.status==='playing'&&now>=session.deadline){p.status='failed';p.finishedAt=session.deadline;}return Object.values(session.players).every(p=>p.status!=='playing');}
export function coreAction(session,playerId,action,payload,now){
 tickCore(session,now);const p=session.players[playerId],definition=coreGames[session.node];
 if(!p||p.status!=='playing')return false;
 migrateCoreAssembly(session);
 const fail=points=>{p.errors++;p.score-=points;return false;};
 if(action==='abandon'){p.status='abandoned';p.finishedAt=now;return true;}
 if(action==='reset'){p.hintTarget=null;if(session.node==='M12'){p.placements={};p.invalidTargets=[];}return true;}
 if(action==='hint'){
  if(!p.hints)return false;
  const target=definition.targets?.find(t=>p.placements[t.id]!==t.piece)||definition.relics?.find(r=>!p.relics[r.id]?.protected);
  if(!target)return false;p.hints--;p.hintTarget=target.id;return true;
 }
 if(action==='place'&&definition.targets){
  const target=definition.targets.find(t=>t.id===payload.target);
  if(session.node==='M12'){
   if(!target||!definition.pieces.some(piece=>piece.id===payload.piece))return false;
   const from=Object.keys(p.placements).find(id=>p.placements[id]===payload.piece),displaced=p.placements[target.id];
   if(from===target.id)return true;
   if(from){if(displaced)p.placements[from]=displaced;else delete p.placements[from];}
   p.placements[target.id]=payload.piece;p.invalidTargets=[];p.hintTarget=null;return true;
  }
  if(!definition.pieces.some(piece=>piece.id===payload.piece)||Object.values(p.placements).includes(payload.piece))return false;
  if(!target||target.piece!==payload.piece||p.placements[target.id])return fail(2);
  p.placements[target.id]=payload.piece;p.score+=10;p.hintTarget=null;
  if(coreCount(session,p)===definition.targets.length&&p.completedAt===null){p.score+=20;p.completedAt=now;}
  return true;
 }
 if(action==='remove'&&session.node==='M12'){
  if(!definition.targets.some(t=>t.id===payload.target)||!p.placements[payload.target])return false;
  delete p.placements[payload.target];p.invalidTargets=[];return true;
 }
 if(action==='move'&&definition.relics){
  if(!Number.isFinite(payload.x)||!Number.isFinite(payload.y))return false;
  p.light={x:Math.max(0,Math.min(1000,p.light.x+Math.max(-55,Math.min(55,payload.x)))),y:Math.max(0,Math.min(600,p.light.y+Math.max(-55,Math.min(55,payload.y))))};return true;
 }
 if(action==='inspect'&&definition.relics){
  const relic=definition.relics.find(r=>r.id===payload.id),radius=playerId===session.hostId?225:180;
  if(!relic||Math.hypot(relic.x-p.light.x,relic.y-p.light.y)>radius)return false;
  p.observing=relic.id;return true;
 }
 if(action==='close'){p.observing=null;return true;}
 if(['identify','protect'].includes(action)&&definition.relics){
  const relic=definition.relics.find(r=>r.id===p.observing);if(!relic)return false;
  const record=p.relics[relic.id]??={identified:false,protectionDone:false,protected:false};
  if(action==='identify'){
   if(record.identified)return false;
   if(payload.answer!==relic.id)return fail(5);record.identified=true;p.score+=20;return true;
  }
  if(!record.identified||record.protectionDone||!['record','touch','take'].includes(payload.answer))return false;
  record.protectionDone=true;record.protected=payload.answer==='record';p.score+=record.protected?10:-5;
  if(!record.protected)p.errors++;
  if(coreCount(session,p)===3&&p.completedAt===null){p.score+=20;p.completedAt=now;}
  return true;
 }
 if(action==='submit'){
  if(session.node==='M12'){
   p.invalidTargets=definition.targets.filter(t=>p.placements[t.id]!==t.piece).map(t=>t.id);
   if(p.invalidTargets.length){
    const signature=JSON.stringify(definition.targets.map(t=>p.placements[t.id]||null));
    const wrong=definition.targets.filter(t=>p.placements[t.id]&&p.placements[t.id]!==t.piece).length;
    if(signature!==p.lastRejectedAssembly){p.errors+=wrong;p.score-=wrong*2;p.lastRejectedAssembly=signature;}
    return false;
   }
   if(!p.assemblyScored){p.score+=definition.targets.length*10+20;p.assemblyScored=true;}
   p.completedAt=now;p.status='success';p.finishedAt=now;return true;
  }
  const complete=coreCount(session,p)===(definition.targets?.length||3);
  const allAttempted=definition.relics?.every(r=>p.relics[r.id]?.protectionDone);
  if(!complete&&!allAttempted)return false;p.status=complete?'success':'failed';p.finishedAt=now;return true;
 }
 return false;
}
export function rankCore(session){
 const rows=Object.values(session.players).map(p=>({...structuredClone(p),elapsedMs:(p.completedAt??p.finishedAt??session.deadline)-session.startedAt}));
 rows.sort((a,b)=>b.score-a.score||a.elapsedMs-b.elapsedMs||Number(b.id===session.hostId)-Number(a.id===session.hostId));
 return rows.map((p,index)=>({...p,rank:index+1,rankReward:session.practice||p.status==='abandoned'||p.status!=='success'&&p.score<=0?0:[35,20,10,5][Math.min(index,3)],
  hostReward:!session.practice&&p.id===session.hostId&&p.status==='success'?15:0,exploreReward:p.id===session.hostId&&p.status==='success'?5:0}));
}
